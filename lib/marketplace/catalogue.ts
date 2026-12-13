import "server-only";
import { z } from "zod";

const row = z.object({
  id: z.string().uuid(),
  sku: z.string().nullish(),
  title: z.string().trim().min(1),
  description: z.string().nullish(),
  category: z.string().min(1),
  points_price: z.number().int().nonnegative(),
  partner: z.object({ name: z.string().nullish() }).nullish(),
  thumbnail_url: z.string().nullish(),
  gallery_urls: z.array(z.string()).nullish(),
  status: z.literal("active"),
  is_featured: z.boolean().nullish(),
  available: z.boolean(),
  redemption_enabled: z.boolean(),
  operating_state: z.string().nullish(),
  inventory_type: z.string().nullish(),
  inventory_count: z.number().nullish(),
});

function photo(src: string) {
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || url.username || url.password || url.port)
      return false;
    return (
      url.hostname === "images.unsplash.com" ||
      (url.hostname === "images.pexels.com" &&
        url.pathname.startsWith("/photos/")) ||
      (url.origin === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin &&
        url.pathname.startsWith(
          "/storage/v1/object/public/reward-catalog/rewards/",
        ))
    );
  } catch {
    return false;
  }
}

// Match only the original stock photo for each SKU. A partner's new photo wins.
const editorial = {
  "MOVRR-VOUCHER-COFFEE-007": ["coffee", "1495474472287-4d71bcdd2085"],
  "MOVRR-VOUCHER-LUNCH-012": ["lunch", "1540189549336-e6e99c3679fe"],
  "MOVRR-FOOD-SMOOTHIE-003": ["smoothie", "1610970881699-44a5587cabec"],
  "MOVRR-EXP-MUSEUM-028": ["museum", "1564399579883-451a5d44ec08"],
  "MOVRR-EXP-CINEMA-027": ["cinema", "1489599849927-2ee91cede3ba"],
} as const;

function toReward(item: z.infer<typeof row>) {
  const feature =
    item.sku && Object.hasOwn(editorial, item.sku)
      ? editorial[item.sku as keyof typeof editorial]
      : null;
  const image = [item.thumbnail_url, ...(item.gallery_urls ?? [])].find(
    (src) => src && photo(src),
  );
  const stock =
    feature &&
    image?.split("?")[0] === `https://images.unsplash.com/photo-${feature[1]}`;
  const soldOut =
    item.inventory_type === "limited" && (item.inventory_count ?? 0) <= 0;
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    partner: item.partner?.name || "",
    description: item.description || "",
    points: item.points_price,
    story: feature?.[0] ?? null,
    image: stock ? `/images/marketplace/${feature[0]}.webp` : (image ?? null),
    available:
      !soldOut &&
      item.available &&
      item.redemption_enabled &&
      item.operating_state === "enabled",
  };
}

export type Reward = ReturnType<typeof toReward>;

async function read(path: string, key: string, body?: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !key) throw new Error("Missing catalogue configuration");
  const response = await fetch(new URL("/rest/v1/" + path, base), {
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body,
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Catalogue unavailable");
  return response.json();
}

// Read visibility and availability on every request, including after a withdrawal.
async function load(preview: boolean) {
  let visible: Set<string> | undefined;
  if (!preview) {
    const ids = await read(
      "reward_catalog?select=id&status=eq.active",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    );
    visible = new Set(
      z
        .array(z.object({ id: z.string().uuid() }))
        .parse(ids)
        .map((r) => r.id),
    );
    if (!visible.size) return [];
  }
  const data = await read(
    "rpc/shop_catalog",
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    JSON.stringify({ p_actor: null }),
  );
  return z
    .array(z.unknown())
    .parse(data)
    .flatMap((raw) => {
      const item = row.safeParse(raw);
      if (!item.success || (visible && !visible.has(item.data.id))) return [];
      return [item.data];
    })
    .sort((a, b) => Number(!!b.is_featured) - Number(!!a.is_featured))
    .map(toReward);
}

export async function catalogue() {
  const preview =
    process.env.NODE_ENV === "development" &&
    process.env.MOVRR_MARKETPLACE_PREVIEW === "1";
  try {
    return { items: await load(preview), preview, failed: false };
  } catch {
    return { items: [], preview, failed: true };
  }
}
