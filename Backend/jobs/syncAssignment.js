import cron from "node-cron";
import { main as syncAssignments } from "../utils/SyncCoursera.js";

// Runs every hour at minute 0 on long-running servers.
// On Vercel the process doesn't stay alive, so GET /api/coursera/sync is called instead.
export default function scheduleAssignmentSync() {
  cron.schedule("0 * * * *", async () => {
    console.log("⏰ Running hourly Coursera sync...");
    await syncAssignments({ exitAfterSync: false });
  }, { noOverlap: true });
}
