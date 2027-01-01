import prisma from "../config/db.js";
import { fetchUpcomingAssignmentsGrouped } from "../utils/icsParser.js";

/**
 * Sync Coursera assignments for a given cohort
 * Adds new assignments and updates existing ones if dueDate or link changes
 * Returns a summary; never throws, so one failing cohort doesn't block the others
 */
export async function syncCohortAssignments(cohortNo) {
  console.log(`🔄 Syncing assignments for cohort ${cohortNo}...`);
  const result = { cohortNo, ok: true, added: 0, updated: 0, unchanged: 0, skipped: 0 };

  try {
    const groupedAssignments = await fetchUpcomingAssignmentsGrouped(cohortNo);
    const assignmentsList = Object.values(groupedAssignments).flat();

    const today = new Date();
    today.setHours(0, 0, 0, 0); // start of today

    // Prefetch subjects to avoid N+1
    const allSubjects = await prisma.subject.findMany({ select: { code: true, name: true } });
    const subjectMap = new Map(allSubjects.map(s => [s.name.toLowerCase().trim(), s]));
    // Aliases for Coursera ICS naming mismatches
    const alias = {
      "computing systems and performance": "computer systems and performance",
      "network programming & client-server programming": "network programming and client-server programming",
      "software development practices": "software development practices",
    };

    for (const assignment of assignmentsList) {
      // Coursera gradebook entries, not real work
      if (/^marks placeholder$/i.test(assignment.title.trim())) {
        result.skipped++;
        continue;
      }

      const dueDate = new Date(assignment.isoDate);

      // Skip past assignments
      if (dueDate < today) {
        if (process.env.NODE_ENV !== "production") console.log(`⏭ Skipping past assignment '${assignment.title}' with dueDate ${dueDate}`);
        result.skipped++;
        continue;
      }

      // --- Find subject code from Subject table (case-insensitive + alias) ---
      const rawName = (assignment.subject || "").toLowerCase().trim();
      const key = alias[rawName] || rawName;
      const subject = subjectMap.get(key);

      if (!subject) {
        console.warn(`⚠️ Subject not found for assignment "${assignment.title}" → skipping`);
        result.skipped++;
        continue;
      }

      const subjectCode = subject.code;

      // --- Check existing assignment ---
      const existing = await prisma.assignment.findUnique({
        where: {
          title_cohortNo_subjectCode: {
            title: assignment.title,
            cohortNo,
            subjectCode,
          },
        },
      });

      if (existing) {
        // Check if dueDate or link has changed
        const dueDateChanged = existing.dueDate?.toISOString() !== dueDate.toISOString();
        const linkChanged = (existing.link || "") !== (assignment.link || "");

        if (dueDateChanged || linkChanged) {
          console.log(`📝 Updating assignment '${assignment.title}'`);
          await prisma.assignment.update({
            where: { id: existing.id },
            data: {
              dueDate,
              link: assignment.link || "",
              // A new deadline needs new reminders
              ...(dueDateChanged && { notificationSentAt: null }),
            },
          });
          result.updated++;
        } else {
          console.log(`ℹ️ Assignment "${assignment.title}" already up-to-date → skipping`);
          result.unchanged++;
        }
      } else {
        // --- Add new assignment ---
        console.log(`➕ Adding new assignment '${assignment.title}'`);
        await prisma.assignment.create({
          data: {
            title: assignment.title,
            dueDate,
            cohortNo,
            link: assignment.link || "",
            subjectCode,
          },
        });
        result.added++;
      }
    }

    console.log(`✅ Finished syncing cohort ${cohortNo}`);
  } catch (err) {
    console.error(`❌ Error syncing cohort ${cohortNo}:`, err);
    result.ok = false;
  }
  return result;
}

/** --- Main sync for all cohorts --- */
export async function main({ exitAfterSync = true } = {}) {
  const cohortsToSync = [4, 6]; // Add more cohorts if needed
  const results = [];
  for (const cohort of cohortsToSync) {
    results.push(await syncCohortAssignments(cohort));
  }
  const ok = results.every((r) => r.ok);
  console.log(ok ? "🌟 All cohorts synced!" : "⚠️ Sync finished with errors");
  if (exitAfterSync) process.exit(ok ? 0 : 1);
  return results;
}


