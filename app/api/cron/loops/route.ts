import { syncCityUpdate } from "@/lib/waitlist/loops";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  if (process.env.LOOPS_ENABLED !== "true")
    return new Response(null, { status: 204 });
  const deadline = Date.now() + 40000;
  let processed = 0;
  try {
    while (processed < 50 && Date.now() < deadline) {
      const result = await syncCityUpdate();
      if (result === "empty") break;
      processed++;
      if (result === "retry")
        return Response.json({ processed }, { status: 503 });
    }
    return Response.json({ processed });
  } catch {
    return Response.json({ processed }, { status: 503 });
  }
}
