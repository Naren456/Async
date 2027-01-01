import * as assignmentService from "../services/assignment.service.js";

export const createAssignment = async (req, res) => {
  try {
    const { title, cohortNo, subjectCode, link } = req.body;
    
    if (!title || !cohortNo || !subjectCode || !link) {
      return res.status(400).json({ 
        success: false, 
        message: "Title, cohortNo, subjectCode, and link are required" 
      });
    }

    const assignment = await assignmentService.createAssignment(req.body);

    res.status(201).json({ success: true, assignment });
  } catch (err) {
    console.error("❌ Error creating assignment:", err);
    const status = err.status || 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

export const updateAssignment = async (req, res) => {
  try {
    const assignment = await assignmentService.updateAssignment(req.params.id, req.body || {});
    res.json({ success: true, assignment });
  } catch (err) {
    console.error("Error updating assignment:", err);
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const getAssignmentsByCohortGrouped = async (req, res) => {
  try {
    const { cohortNo } = req.params;
    const { filter } = req.query;
    const userId = req.user;
    // Validate cohort and filter
    const allowedFilters = ['all','upcoming','due', undefined];
    if (filter && !allowedFilters.includes(filter)) {
      return res.status(400).json({ success: false, message: "Invalid filter" });
    }
    // Enforce user can only see own cohort unless admin (IDOR)
    const prisma = (await import("../config/db.js")).default;
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { cohortNo: true, role: true } });
    if (!me) return res.status(401).json({ success: false, message: "User not found" });
    if (me.role !== 'TEACHER' && me.cohortNo !== Number(cohortNo)) {
      return res.status(403).json({ success: false, message: "Forbidden: cohort mismatch" });
    }
    const result = await assignmentService.getAssignmentsByCohort(cohortNo, userId, filter);
    return res.json({ success: true, ...result });
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.error("Error fetching assignments:", err);
    const status = err.status || 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

export const deleteAssignment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ success: false, message: "Assignment ID is required" });
    }

    await assignmentService.deleteAssignment(id);

    return res.json({ success: true, message: "Assignment deleted successfully" });
  } catch (err) {
    console.error("Error deleting assignment:", err);
    const status = err.status || 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

export const toggleCompletion = async (req,res) => {
  try {
    const {assignmentId, completed} = req.body;
    const userId = req.user;
    if(!assignmentId){
      return res.status(400).json({success : false , message : "Assignment ID is required"});
    }
    const result = await assignmentService.toggleAssignmentCompletion(userId,assignmentId,completed);
    res.status(200).json({success:true,completed: result.completed});
  }
  catch(err){
    console.error("Toggle Error Details:", err);
    res.status(err.status || 500).json({success:false, message : err.message});
  }
}
