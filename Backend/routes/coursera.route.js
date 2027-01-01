import express from "express";

import { getCourseraAssignments, syncCourseraAssignments } from "../controllers/coursera.controller.js";
import { authenticate, requireCronSecret } from "../middleware/auth.js";

const CourseraRouter = express.Router();

// Require auth - was unauthenticated before (H2)
CourseraRouter.get("/assignments", authenticate, getCourseraAssignments);

// GET because Vercel Cron only sends GET requests
CourseraRouter.get("/sync", requireCronSecret, syncCourseraAssignments);

export default CourseraRouter;
