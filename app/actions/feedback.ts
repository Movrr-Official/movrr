"use server";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { feedbackSchema } from "@/lib/feedback";

export async function submitFeedback(
  input: unknown,
): Promise<"ok" | "invalid" | "limited" | "error"> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { locale, category, rating, message, email } = parsed.data;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) return "error";
  try {
    const h = await headers();
    // Vercel sets this header at the edge. Never use a caller-supplied forwarding chain.
    const ip = process.env.VERCEL ? h.get("x-vercel-forwarded-for") : "local";
    if (!ip) return "error";
    const bucket = createHmac("sha256", key)
      .update("feedback:" + ip)
      .digest("hex");
    const response = await fetch(url + "/rest/v1/rpc/submit_website_feedback", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_bucket: bucket,
        p_locale: locale,
        p_category: category,
        p_rating: rating,
        p_message: message,
        p_email: email || null,
      }),
    });
    if (!response.ok) return "error";
    const status: unknown = await response.json();
    return status === "ok" || status === "limited" ? status : "error";
  } catch {
    return "error";
  }
}
