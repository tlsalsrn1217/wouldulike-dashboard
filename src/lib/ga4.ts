import "server-only";
import { BetaAnalyticsDataClient } from "@google-analytics/data";

/**
 * GA4 Data API client. Reuses the same service-account credentials as
 * firebase-admin (GOOGLE_APPLICATION_CREDENTIALS / FIREBASE_SERVICE_ACCOUNT).
 *
 * The service account must be added as a Viewer on the GA4 property
 * (GA4 Admin → Property Access Management).
 */
let client: BetaAnalyticsDataClient | undefined;

function getClient(): BetaAnalyticsDataClient {
  if (client) return client;
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (inlineJson) {
    const creds = JSON.parse(inlineJson);
    client = new BetaAnalyticsDataClient({
      credentials: {
        client_email: creds.client_email,
        private_key: creds.private_key,
      },
      projectId: creds.project_id,
    });
  } else {
    // Falls back to GOOGLE_APPLICATION_CREDENTIALS / ADC.
    client = new BetaAnalyticsDataClient();
  }
  return client;
}

export function ga4Enabled(): boolean {
  return Boolean(process.env.GA4_PROPERTY_ID);
}

function property(): string {
  const id = process.env.GA4_PROPERTY_ID;
  if (!id) throw new Error("GA4_PROPERTY_ID is not configured");
  return `properties/${id}`;
}

export type TimeSeriesPoint = { date: string; value: number };

/** Daily active users for the last `days` days (GA4 `activeUsers`). */
export async function dailyActiveUsers(days = 30): Promise<TimeSeriesPoint[]> {
  const [resp] = await getClient().runReport({
    property: property(),
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    dimensions: [{ name: "date" }],
    metrics: [{ name: "activeUsers" }],
    orderBys: [{ dimension: { dimensionName: "date" }, desc: false }],
  });
  return (resp.rows ?? []).map((r) => ({
    date: formatGaDate(r.dimensionValues?.[0]?.value ?? ""),
    value: Number(r.metricValues?.[0]?.value ?? 0),
  }));
}

/** Rolling DAU / WAU / MAU snapshot for "today". */
export async function activeUsersSnapshot(): Promise<{
  dau: number;
  wau: number;
  mau: number;
}> {
  const [resp] = await getClient().runReport({
    property: property(),
    dateRanges: [{ startDate: "today", endDate: "today" }],
    metrics: [
      { name: "active1DayUsers" },
      { name: "active7DayUsers" },
      { name: "active28DayUsers" },
    ],
  });
  const row = resp.rows?.[0];
  return {
    dau: Number(row?.metricValues?.[0]?.value ?? 0),
    wau: Number(row?.metricValues?.[1]?.value ?? 0),
    mau: Number(row?.metricValues?.[2]?.value ?? 0),
  };
}

/** Period totals over the last `days` days (totalUsers, newUsers, events, sessions). */
export async function periodTotals(days = 30): Promise<{
  totalUsers: number;
  newUsers: number;
  eventCount: number;
  sessions: number;
  avgSessionDuration: number;
}> {
  const [resp] = await getClient().runReport({
    property: property(),
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    metrics: [
      { name: "totalUsers" },
      { name: "newUsers" },
      { name: "eventCount" },
      { name: "sessions" },
      { name: "averageSessionDuration" },
    ],
  });
  const v = resp.rows?.[0]?.metricValues ?? [];
  return {
    totalUsers: Number(v[0]?.value ?? 0),
    newUsers: Number(v[1]?.value ?? 0),
    eventCount: Number(v[2]?.value ?? 0),
    sessions: Number(v[3]?.value ?? 0),
    avgSessionDuration: Number(v[4]?.value ?? 0),
  };
}

export type EventCount = { name: string; count: number; users: number };

/** Top events by event count over the last `days` days. */
export async function topEvents(days = 30, limit = 15): Promise<EventCount[]> {
  const [resp] = await getClient().runReport({
    property: property(),
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    dimensions: [{ name: "eventName" }],
    metrics: [{ name: "eventCount" }, { name: "totalUsers" }],
    orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
    limit,
  });
  return (resp.rows ?? []).map((r) => ({
    name: r.dimensionValues?.[0]?.value ?? "(unknown)",
    count: Number(r.metricValues?.[0]?.value ?? 0),
    users: Number(r.metricValues?.[1]?.value ?? 0),
  }));
}

/** New vs returning users over the last `days` days. */
export async function newVsReturning(days = 30): Promise<TimeSeriesPoint[]> {
  const [resp] = await getClient().runReport({
    property: property(),
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    dimensions: [{ name: "date" }],
    metrics: [{ name: "newUsers" }],
    orderBys: [{ dimension: { dimensionName: "date" }, desc: false }],
  });
  return (resp.rows ?? []).map((r) => ({
    date: formatGaDate(r.dimensionValues?.[0]?.value ?? ""),
    value: Number(r.metricValues?.[0]?.value ?? 0),
  }));
}

/** GA4 returns dates as YYYYMMDD; convert to YYYY-MM-DD. */
function formatGaDate(raw: string): string {
  if (raw.length !== 8) return raw;
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}
