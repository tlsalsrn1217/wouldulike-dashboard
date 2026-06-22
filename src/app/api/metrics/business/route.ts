import { NextResponse } from "next/server";
import {
  bigQueryEnabled,
  couponFunnel,
  restaurantViews,
  dailyCoupons,
  couponsByType,
  topRestaurants,
  dailyFirstOpens,
} from "@/lib/bigquery";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Source<T> = { ok: true; data: T } | { ok: false; error: string };

async function attempt<T>(fn: () => Promise<T>): Promise<Source<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const days = clampInt(searchParams.get("days"), 30, 1, 365);

  if (!bigQueryEnabled()) {
    return NextResponse.json(
      {
        meta: { days, bigQueryConfigured: false, generatedAt: new Date().toISOString() },
        coupons: null,
        restaurants: [],
        couponTypes: [],
        dailyCoupons: [],
        dailyFirstOpens: [],
        errors: [],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [funnel, views, daily, byType, restaurants, firstOpens] = await Promise.all([
    attempt(() => couponFunnel(days)),
    attempt(() => restaurantViews(days)),
    attempt(() => dailyCoupons(days)),
    attempt(() => couponsByType(days)),
    attempt(() => topRestaurants(days)),
    attempt(() => dailyFirstOpens(days)),
  ]);

  return NextResponse.json(
    {
      meta: { days, bigQueryConfigured: true, generatedAt: new Date().toISOString() },
      coupons: funnel.ok ? funnel.data : null,
      restaurantViews: views.ok ? views.data : null,
      dailyCoupons: daily.ok ? daily.data : [],
      couponTypes: byType.ok ? byType.data : [],
      restaurants: restaurants.ok ? restaurants.data : [],
      dailyFirstOpens: firstOpens.ok ? firstOpens.data : [],
      errors: collectErrors({ funnel, views, daily, byType, restaurants, firstOpens }),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

function collectErrors(map: Record<string, Source<unknown>>): string[] {
  return Object.entries(map)
    .filter(([, v]) => !v.ok)
    .map(([k, v]) => `${k}: ${(v as { error: string }).error}`);
}

function clampInt(raw: string | null, def: number, min: number, max: number): number {
  const n = raw ? parseInt(raw, 10) : def;
  if (Number.isNaN(n)) return def;
  return Math.min(max, Math.max(min, n));
}
