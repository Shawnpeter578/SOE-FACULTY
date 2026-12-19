import { getDeanRecentActivity } from "../recent-activity";
import { activityVersion } from "../activity-key";

export async function GET() {
  const activity = await getDeanRecentActivity();
  return Response.json({ version: activityVersion(activity) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
