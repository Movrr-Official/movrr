import { syncCityUpdate, syncRiderConversion } from "@/lib/waitlist/loops";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  if (process.env.LOOPS_ENABLED !== "true")
    return new Response(null, { status: 204 });
  // Reserve four 5s requests for the last conversion and 5s for transport
  // before the database caller's 55s timeout (the function limit is 60s).
  const deadline = Date.now() + 30_000;
  let processed = 0;
  try {
    const queue = [syncCityUpdate, syncRiderConversion];
    let failed = false;
    while (queue.length && processed < 50 && Date.now() < deadline) {
      const work = queue.shift()!;
      try {
        const result = await work();
        if (result === "empty") continue;
        processed++;
        if (result === "retry" || result === "review") failed = true;
        if (result !== "retry") queue.push(work);
      } catch {
        failed = true;
      }
    }
    return Response.json({ processed }, { status: failed ? 503 : 200 });
  } catch {
    return Response.json({ processed }, { status: 503 });
  }
}
