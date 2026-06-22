import { NextResponse } from "next/server";
import {
  ga4Enabled,
  dailyActiveUsers,
  activeUsersSnapshot,
  periodTotals,
  topEvents,
  newVsReturning,
} from "@/lib/ga4";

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
  const gaReady = ga4Enabled();

  if (!gaReady) {
    return NextResponse.json(
      {
        meta: { days, ga4Configured: false, generatedAt: new Date().toISOString() },
        analytics: emptyAnalytics(),
        events: emptyEvents(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // GA4 queries run concurrently; each degrades independently.
  const [snap, totals, dau, newUsers, events] = await Promise.all([
    attempt(activeUsersSnapshot),
    attempt(() => periodTotals(days)),
    attempt(() => dailyActiveUsers(days)),
    attempt(() => newVsReturning(days)),
    attempt(() => topEvents(days, 20)),
  ]);

  return NextResponse.json(
    {
      meta: { days, ga4Configured: true, generatedAt: new Date().toISOString() },
      analytics: {
        snapshot: snap.ok ? snap.data : null,
        totals: totals.ok ? totals.data : null,
        dailyActive: dau.ok ? dau.data : [],
        newUsersDaily: newUsers.ok ? newUsers.data : [],
        errors: collectErrors({ snap, totals, dau, newUsers }),
      },
      events: {
        top: events.ok ? events.data : [],
        errors: collectErrors({ events }),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

function emptyAnalytics() {
  return {
    snapshot: null,
    totals: null,
    dailyActive: [],
    newUsersDaily: [],
    errors: [],
  };
}
function emptyEvents() {
  return { top: [], errors: [] };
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
