import "server-only";
import { cache } from "react";
import { schema, type CityEvent } from "./model";

export async function eventRpc(
  name: "list_city_events" | "join_city_event",
  args: Record<string, string | null>,
) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !base) throw Error("Events unavailable");
  const result = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST",
    redirect: "error",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!result.ok) throw Error("Events unavailable");
  return result.json() as Promise<unknown>;
}
export const readEvents = cache(
  async (
    slug?: string,
  ): Promise<{ items: CityEvent[]; failed: boolean; started?: boolean }> => {
    if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
      return { items: [], failed: false };
    try {
      const items = schema
        .array()
        .parse(await eventRpc("list_city_events", { p_slug: slug ?? null }));
      const now = Date.now();
      return {
        started:
          !!slug &&
          items.some((e) => e.slug === slug && Date.parse(e.starts_at) <= now),
        items: items.filter((e) =>
          slug
            ? e.slug === slug
            : e.status === "published" && Date.parse(e.starts_at) > now,
        ),
        failed: false,
      };
    } catch {
      return { items: [], failed: true };
    }
  },
);
