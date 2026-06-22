import "server-only";
import { BigQuery } from "@google-cloud/bigquery";

/**
 * BigQuery client over the GA4 export dataset (analytics_<propertyId>).
 * Reuses the same service-account credentials as the rest of the app.
 *
 * Cost control: every query filters on _TABLE_SUFFIX so BigQuery only scans
 * the day-partitioned tables inside the requested window (and the live
 * `events_intraday_*` table for "today").
 */
let client: BigQuery | undefined;

function getClient(): BigQuery {
  if (client) return client;
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (inline) {
    const creds = JSON.parse(inline);
    client = new BigQuery({
      projectId: creds.project_id,
      credentials: { client_email: creds.client_email, private_key: creds.private_key },
    });
  } else {
    // GOOGLE_APPLICATION_CREDENTIALS / ADC
    client = new BigQuery({ projectId: process.env.FIREBASE_PROJECT_ID });
  }
  return client;
}

const DATASET = process.env.BIGQUERY_DATASET || "analytics_494806625";
const LOCATION = process.env.BIGQUERY_LOCATION || "asia-northeast3";

export function bigQueryEnabled(): boolean {
  return Boolean(process.env.BIGQUERY_DATASET);
}

/** `events_*` reference; suffix filter handled per-query. */
function eventsTable(): string {
  return `\`${DATASET}.events_*\``;
}

/** _TABLE_SUFFIX lower bound that also includes the live intraday table. */
const SUFFIX_FILTER =
  "_TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL @days DAY))";

async function run<T = Record<string, unknown>>(
  query: string,
  days: number,
  extraParams: Record<string, unknown> = {}
): Promise<T[]> {
  const [rows] = await getClient().query({
    query,
    location: LOCATION,
    params: { days, ...extraParams },
  });
  return rows as T[];
}

export type TimeSeriesPoint = { date: string; value: number };

/** Coupon issue → redeem funnel over the window. */
export async function couponFunnel(days = 30): Promise<{
  issued: number;
  redeemed: number;
  redeemRate: number;
}> {
  const rows = await run<{ issued: number; redeemed: number }>(
    `SELECT
       COUNTIF(event_name = 'coupon_issued')   AS issued,
       COUNTIF(event_name = 'coupon_redeemed') AS redeemed
     FROM ${eventsTable()}
     WHERE ${SUFFIX_FILTER}
       AND event_name IN ('coupon_issued', 'coupon_redeemed')`,
    days
  );
  const issued = Number(rows[0]?.issued ?? 0);
  const redeemed = Number(rows[0]?.redeemed ?? 0);
  return {
    issued,
    redeemed,
    redeemRate: issued > 0 ? redeemed / issued : 0,
  };
}

/** Count of restaurant detail opens (views) over the window. */
export async function restaurantViews(days = 30): Promise<number> {
  const rows = await run<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ${eventsTable()}
     WHERE ${SUFFIX_FILTER} AND event_name = 'restaurant_detail_open'`,
    days
  );
  return Number(rows[0]?.c ?? 0);
}

/** Daily coupons issued over the window. */
export async function dailyCoupons(days = 30): Promise<TimeSeriesPoint[]> {
  const rows = await run<{ d: string; c: number }>(
    `SELECT event_date AS d, COUNT(*) AS c
     FROM ${eventsTable()}
     WHERE ${SUFFIX_FILTER} AND event_name = 'coupon_issued'
     GROUP BY d ORDER BY d`,
    days
  );
  return rows.map((r) => ({ date: isoDate(r.d), value: Number(r.c) }));
}

export type CouponType = { code: string; count: number };

/** Coupons issued grouped by coupon_type_code. */
export async function couponsByType(days = 30, limit = 15): Promise<CouponType[]> {
  const rows = await run<{ code: string | null; c: number }>(
    `SELECT
       (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'coupon_type_code') AS code,
       COUNT(*) AS c
     FROM ${eventsTable()}
     WHERE ${SUFFIX_FILTER} AND event_name = 'coupon_issued'
     GROUP BY code ORDER BY c DESC LIMIT @limit`,
    days,
    { limit }
  );
  return rows.map((r) => ({ code: r.code ?? "(미지정)", count: Number(r.c) }));
}

export type RestaurantRow = {
  id: string;
  name: string;
  views: number;
  coupons: number;
  redeemed: number;
};

/** Top restaurants by detail views, with coupon issue/redeem counts. */
export async function topRestaurants(days = 30, limit = 20): Promise<RestaurantRow[]> {
  const rows = await run<{
    rid: string;
    name: string | null;
    views: number;
    coupons: number;
    redeemed: number;
  }>(
    `WITH ev AS (
       SELECT
         event_name,
         (SELECT COALESCE(value.string_value, CAST(value.int_value AS STRING))
            FROM UNNEST(event_params) WHERE key = 'restaurant_id') AS rid,
         (SELECT value.string_value
            FROM UNNEST(event_params) WHERE key = 'restaurant_name') AS rname
       FROM ${eventsTable()}
       WHERE ${SUFFIX_FILTER}
         AND event_name IN ('restaurant_detail_open', 'coupon_issued', 'coupon_redeemed')
     )
     SELECT
       rid,
       MAX(rname) AS name,
       COUNTIF(event_name = 'restaurant_detail_open') AS views,
       COUNTIF(event_name = 'coupon_issued')          AS coupons,
       COUNTIF(event_name = 'coupon_redeemed')        AS redeemed
     FROM ev
     WHERE rid IS NOT NULL
     GROUP BY rid
     ORDER BY views DESC, coupons DESC
     LIMIT @limit`,
    days,
    { limit }
  );
  return rows.map((r) => ({
    id: r.rid,
    name: r.name ?? `식당 #${r.rid}`,
    views: Number(r.views),
    coupons: Number(r.coupons),
    redeemed: Number(r.redeemed),
  }));
}

/** Daily new installs (first_open) — a proxy for signups. */
export async function dailyFirstOpens(days = 30): Promise<TimeSeriesPoint[]> {
  const rows = await run<{ d: string; c: number }>(
    `SELECT event_date AS d, COUNT(*) AS c
     FROM ${eventsTable()}
     WHERE ${SUFFIX_FILTER} AND event_name = 'first_open'
     GROUP BY d ORDER BY d`,
    days
  );
  return rows.map((r) => ({ date: isoDate(r.d), value: Number(r.c) }));
}

function isoDate(yyyymmdd: string): string {
  if (!yyyymmdd || yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}
