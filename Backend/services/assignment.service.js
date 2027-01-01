import prisma from "../config/db.js";

const formatDateKey = (date) => {
  if (!date) return "No Due Date";

  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  const year = d.getFullYear();

  return `${day}-${month}-${year}`;
};

const parseDate = (value, field) => {
  if (!value) return null;
  const date = new Date(value);
  if (isNaN(date)) throw { status: 400, message: `Invalid ${field}` };
  return date;
};

// Shared by create and update, so both accept exactly the same input
const validateAssignment = async ({ title, dueDate, cohortNo, subjectCode, link, openingDate }) => {
  if (!title || typeof title !== 'string' || !title.trim()) throw { status: 400, message: "Title is required" };
  const cohortNum = Number(cohortNo);
  if (!Number.isInteger(cohortNum)) throw { status: 400, message: "Invalid cohortNo" };
  const cohortExists = await prisma.cohort.findUnique({ where: { cohortNo: cohortNum } });
  if (!cohortExists) throw { status: 400, message: "Cohort does not exist" };
  const subjectExists = await prisma.subject.findUnique({ where: { code: String(subjectCode) } });
  if (!subjectExists) throw { status: 400, message: "Subject code does not exist" };
  if (link && !/^https?:\/\/.+/i.test(link)) throw { status: 400, message: "Invalid link URL" };

  return {
    title: title.trim(),
    dueDate: parseDate(dueDate, "dueDate"),
    openingDate: parseDate(openingDate, "openingDate"),
    cohortNo: cohortNum,
    subjectCode: String(subjectCode),
    link: link || "",
  };
};

const rethrowDuplicate = (e) => {
  if (e.code === 'P2002') throw { status: 409, message: "Assignment with same title/cohort/subject already exists" };
  throw e;
};

export const createAssignment = async (input) => {
  const data = await validateAssignment(input);
  return prisma.assignment.create({ data }).catch(rethrowDuplicate);
};

export const updateAssignment = async (id, updates) => {
  const existing = await prisma.assignment.findUnique({ where: { id } });
  if (!existing) throw { status: 404, message: "Assignment not found" };

  const data = await validateAssignment({ ...existing, ...updates });
  // A new deadline needs new reminders
  if (data.dueDate?.getTime() !== existing.dueDate?.getTime()) data.notificationSentAt = null;
  return prisma.assignment.update({ where: { id }, data }).catch(rethrowDuplicate);
};

export const getAssignmentsByCohort = async (cohortNo, userId, filter = "all") => {
  const cohort = Number(cohortNo);
  if (Number.isNaN(cohort)) {
    throw { status: 400, message: "Invalid cohort number" };
  }

  const now = new Date();
  const whereClause = { cohortNo: cohort };

  if (filter === "upcoming") {
    whereClause.dueDate = { gte: now };
  } else if (filter === "due") {
    whereClause.dueDate = { lt: now };
  }

  if (process.env.NODE_ENV !== "production") console.log("Fetching assignments with filter:", filter, "whereClause:", whereClause);

  const assignments = await prisma.assignment.findMany({
    where: whereClause,
    include: { 
      subject: true, 
      users: { 
        where: { userId: userId } 
      }
    },
    orderBy: [{ dueDate: "asc" }],
  });

  // If fetching specifically "due", filter out completed assignments
  // TODO: move to DB level for performance when cohort size grows: where NOT users.some completed
  let filteredAssignments = assignments;
  if (filter === "due") {
    filteredAssignments = assignments.filter((a) => {
      const isCompleted = a.users.length > 0 ? a.users[0].completed : false;
      return !isCompleted;
    });
  }

  const grouped = filteredAssignments.reduce((acc, a) => {
    const key = formatDateKey(a.dueDate);

    if (!acc[key]) acc[key] = [];

    acc[key].push({
      id: a.id,
      title: a.title,
      subject: a.subject,
      dueDate: a.dueDate,
      openingDate: a.openingDate,
      link: a.link,
      Completed: a.users.length > 0 ? a.users[0].completed : false,
      displayDate: a.dueDate
        ? new Date(a.dueDate).toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "No due date",
      isoDate: a.dueDate ? new Date(a.dueDate).toISOString() : "",
    });

    return acc;
  }, {});

  return { cohortNo: cohort, grouped, count: filteredAssignments.length };
};

export const deleteAssignment = async (id) => {
  const existing = await prisma.assignment.findUnique({
    where: { id },
  });

  if (!existing) {
    throw { status: 404, message: "Assignment not found" };
  }

  // Delete dependent UserAssignments first (no cascade in schema)
  await prisma.userAssignment.deleteMany({ where: { assignmentId: id } });
  await prisma.assignment.delete({
    where: { id },
  });
};


/**
 * Sets completion to `completed`. Older app versions don't send it, so then the stored value is flipped;
 * that can go the wrong way when the app's copy is out of date.
 */
export const toggleAssignmentCompletion = async (userId, assignmentId, completed) => {
  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId }, select: { id: true } });
  if (!assignment) throw { status: 404, message: "Assignment not found" };

  const where = { userId_assignmentId: { userId, assignmentId } };
  let value = completed;
  if (typeof value !== 'boolean') {
    const existing = await prisma.userAssignment.findUnique({ where });
    value = !existing?.completed;
  }
  return prisma.userAssignment.upsert({
    where,
    update: { completed: value },
    create: { userId, assignmentId, completed: value },
  });
};
