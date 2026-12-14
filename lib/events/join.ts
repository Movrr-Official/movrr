"use server";
import { headers } from "next/headers";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { eventRpc } from "./server";

export async function reserve(_: string, form: FormData): Promise<string> {
  const data = z
    .object({
      id: z.string().uuid(),
      name: z.string().trim().min(1).max(100),
      email: z.string().trim().email().max(254),
      website: z.literal(""),
    })
    .safeParse(Object.fromEntries(form));
  if (!data.success) return "invalid";
  const h = await headers();
  const ip =
    h.get("x-vercel-forwarded-for") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0] ??
    "local";
  try {
    const hash = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
      .update("event-rsvp:" + ip)
      .digest("hex");
    return z.enum(["joined", "full", "closed", "limited"]).parse(
      await eventRpc("join_city_event", {
        p_id: data.data.id,
        p_email: data.data.email,
        p_name: data.data.name,
        p_hash: hash,
      }),
    );
  } catch {
    return "failed";
  }
}
