import { deliverSignupAlert } from "@/lib/waitlist/signup-alerts";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  const deadline = Date.now() + 30000;
  let processed = 0;
  try {
    while (processed < 50 && Date.now() < deadline) {
      const result = await deliverSignupAlert();
      if (result === "empty") break;
      processed++;
      // Leave headroom for visitor confirmations on the same Resend account.
      await new Promise(resolve => setTimeout(resolve, 600));
    }
    return Response.json({ processed });
  } catch {
    return Response.json({ processed }, { status: 503 });
  }
}
