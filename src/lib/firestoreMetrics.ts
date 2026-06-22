import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db, auth } from "./firebaseAdmin";

const USERS = process.env.FIRESTORE_USERS_COLLECTION || "users";
const CREATED = process.env.FIRESTORE_USER_CREATED_FIELD || "createdAt";
const LAST_ACTIVE = process.env.FIRESTORE_USER_LASTACTIVE_FIELD || "lastActiveAt";

export type TimeSeriesPoint = { date: string; value: number };

/** Total user count via Firestore aggregation (cheap — server-side count). */
export async function totalUsers(): Promise<number> {
  const snap = await db().collection(USERS).count().get();
  return snap.data().count;
}

/**
 * Daily new signups for the last `days` days, derived from the users
 * collection's created-at field. Buckets client-side after a ranged query.
 */
export async function dailySignups(days = 30): Promise<TimeSeriesPoint[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const snap = await db()
    .collection(USERS)
    .where(CREATED, ">=", Timestamp.fromDate(since))
    .get();

  const buckets = emptyBuckets(since, days);
  for (const doc of snap.docs) {
    const d = toDate(doc.get(CREATED));
    if (!d) continue;
    const key = isoDay(d);
    if (key in buckets) buckets[key] += 1;
  }
  return toSeries(buckets);
}

/** Cumulative user growth (running total) over the window. */
export async function cumulativeGrowth(days = 30): Promise<TimeSeriesPoint[]> {
  const signups = await dailySignups(days);
  const total = await totalUsers();
  const sumWindow = signups.reduce((a, p) => a + p.value, 0);
  let running = Math.max(0, total - sumWindow);
  return signups.map((p) => {
    running += p.value;
    return { date: p.date, value: running };
  });
}

/** Firestore-based active users today, using the last-active field if present. */
export async function firestoreActiveToday(): Promise<number | null> {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  try {
    const snap = await db()
      .collection(USERS)
      .where(LAST_ACTIVE, ">=", Timestamp.fromDate(since))
      .count()
      .get();
    return snap.data().count;
  } catch {
    // Field/index missing — caller falls back to GA4.
    return null;
  }
}

/** Count of Firebase Auth users (paginated). Fallback when no users collection. */
export async function authUserCount(): Promise<number> {
  let count = 0;
  let pageToken: string | undefined;
  do {
    const res = await auth().listUsers(1000, pageToken);
    count += res.users.length;
    pageToken = res.pageToken;
  } while (pageToken);
  return count;
}

// ── helpers ──────────────────────────────────────────────────
function toDate(v: unknown): Date | null {
  if (!v) return null;
  if (v instanceof Timestamp) return v.toDate();
  if (typeof v === "string") {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof v === "number") return new Date(v);
  // Firestore Timestamp-like { _seconds }
  if (typeof v === "object" && v !== null && "_seconds" in v) {
    return new Date((v as { _seconds: number })._seconds * 1000);
  }
  return null;
}

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function emptyBuckets(start: Date, days: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0; i <= days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out[isoDay(d)] = 0;
  }
  return out;
}

function toSeries(buckets: Record<string, number>): TimeSeriesPoint[] {
  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }));
}
