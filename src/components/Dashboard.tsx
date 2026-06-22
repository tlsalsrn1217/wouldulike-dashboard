"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  Sun,
  CalendarDays,
  CalendarRange,
  Users,
  UserPlus,
  Clock,
  Activity,
  Zap,
  RefreshCw,
  LineChart as LineChartIcon,
  MousePointerClick,
  Ticket,
  TicketCheck,
  Percent,
  Eye,
  Store,
} from "lucide-react";
import type { Overview, Business, EventCount, RestaurantRow, CouponType } from "@/lib/types";
import MetricCard from "./MetricCard";
import TrendChart from "./TrendChart";
import EventsBar from "./EventsBar";
import HelpTip from "./HelpTip";

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const RANGES = [7, 30, 90] as const;
type Tab = "analytics" | "events" | "business";

export default function Dashboard() {
  const [days, setDays] = useState<number>(30);
  const [tab, setTab] = useState<Tab>("analytics");
  const { data, error, isLoading, mutate } = useSWR<Overview>(
    `/api/metrics/overview?days=${days}`,
    fetcher,
    { refreshInterval: 60_000, revalidateOnFocus: false }
  );
  // BigQuery queries are heavier, so only fetch once the 식당·쿠폰 tab is opened.
  const { data: biz, isLoading: bizLoading } = useSWR<Business>(
    tab === "business" ? `/api/metrics/business?days=${days}` : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  const gaOff = data && !data.meta.ga4Configured;
  const errors = data
    ? [...(data.analytics?.errors ?? []), ...(data.events?.errors ?? [])]
    : [];
  const a = data?.analytics;
  const t = a?.totals;
  const loading = isLoading;

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      {/* Header */}
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-grey-900">
            우주라이크 지표 대시보드
          </h1>
          <p className="text-[13px] text-grey-500">
            GA4 애널리틱스
            {data && (
              <span className="ml-1.5 text-grey-400">
                · {new Date(data.meta.generatedAt).toLocaleTimeString("ko-KR")} 기준
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-grey-100 p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  days === r
                    ? "bg-white text-toss shadow-card"
                    : "text-grey-500 hover:text-grey-700"
                }`}
              >
                {r}일
              </button>
            ))}
          </div>
          <button
            onClick={() => mutate()}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-grey-100 text-grey-600 transition hover:bg-grey-200"
            title="새로고침"
          >
            <RefreshCw className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="mb-6 flex gap-1">
        <TabButton active={tab === "analytics"} onClick={() => setTab("analytics")} icon={LineChartIcon}>
          애널리틱스
        </TabButton>
        <TabButton active={tab === "events"} onClick={() => setTab("events")} icon={MousePointerClick}>
          이벤트
        </TabButton>
        <TabButton active={tab === "business"} onClick={() => setTab("business")} icon={Store}>
          식당·쿠폰
        </TabButton>
      </nav>

      {/* Warnings */}
      {gaOff && (
        <Banner>
          GA4 속성이 설정되지 않았습니다. 서비스 계정을 GA4 속성에 뷰어로 추가하고
          .env.local에 속성 ID를 넣어주세요.
        </Banner>
      )}
      {errors.map((e, i) => (
        <Banner key={i} tone="error">
          {e}
        </Banner>
      ))}
      {error && <Banner tone="error">API 호출 실패: {String(error)}</Banner>}

      {/* ── Analytics tab ── */}
      {tab === "analytics" && (
        <>
          <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="DAU"
              value={a?.snapshot?.dau ?? null}
              sub="오늘 활성 사용자"
              icon={Sun}
              loading={loading}
              help={{
                title: "DAU (일간 활성 사용자)",
                body: "오늘 하루 동안 앱을 사용한 순 사용자 수예요. 같은 사람이 여러 번 들어와도 1명으로 셉니다. 오늘 막 시작된 시간이면 숫자가 작을 수 있어요.",
              }}
            />
            <MetricCard
              label="WAU"
              value={a?.snapshot?.wau ?? null}
              sub="최근 7일 활성 사용자"
              icon={CalendarDays}
              loading={loading}
              help={{
                title: "WAU (주간 활성 사용자)",
                body: "최근 7일 동안 앱을 사용한 순 사용자 수예요. 한 주간 우리 서비스를 실제로 쓴 사람의 규모를 보여줍니다.",
              }}
            />
            <MetricCard
              label="MAU"
              value={a?.snapshot?.mau ?? null}
              sub="최근 28일 활성 사용자"
              icon={CalendarRange}
              loading={loading}
              help={{
                title: "MAU (월간 활성 사용자)",
                body: "최근 28일 동안 앱을 사용한 순 사용자 수예요. 서비스의 전체 규모를 가늠하는 가장 대표적인 지표입니다.",
              }}
            />
            <MetricCard
              label={`총 사용자`}
              value={t?.totalUsers ?? null}
              sub={`최근 ${days}일 기준`}
              icon={Users}
              loading={loading}
              help={{
                title: "총 사용자",
                body: `선택한 기간(최근 ${days}일) 동안 앱을 사용한 전체 순 사용자 수예요. 신규 + 기존 사용자를 모두 포함합니다.`,
              }}
            />
          </section>

          <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="신규 사용자"
              value={t?.newUsers ?? null}
              sub={`최근 ${days}일`}
              icon={UserPlus}
              loading={loading}
              help={{
                title: "신규 사용자",
                body: "선택한 기간에 처음으로 앱을 사용한 사용자 수예요. 이 숫자가 늘면 새로운 사람들이 유입되고 있다는 뜻입니다.",
              }}
            />
            <MetricCard
              label="세션 수"
              value={t?.sessions ?? null}
              sub={`최근 ${days}일`}
              icon={Activity}
              loading={loading}
              help={{
                title: "세션 수",
                body: "사용자가 앱을 열어 사용한 '방문 횟수'예요. 한 사람이 하루에 여러 번 들어오면 여러 세션으로 셉니다. (30분 이상 멈추면 새 세션)",
              }}
            />
            <MetricCard
              label="평균 세션 시간"
              value={t ? fmtDuration(t.avgSessionDuration) : null}
              sub="한 번 방문당"
              icon={Clock}
              loading={loading}
              help={{
                title: "평균 세션 시간",
                body: "한 번 방문할 때 평균적으로 얼마나 오래 머무는지예요. 길수록 사용자가 앱을 더 깊게 사용한다는 신호입니다.",
              }}
            />
            <MetricCard
              label="총 이벤트"
              value={t?.eventCount ?? null}
              sub={`최근 ${days}일`}
              icon={Zap}
              loading={loading}
              help={{
                title: "총 이벤트",
                body: "사용자가 앱에서 일으킨 모든 행동(화면 보기, 버튼 클릭 등)의 합이에요. 구체적으로 어떤 행동이 많았는지는 '이벤트' 탭에서 볼 수 있습니다.",
              }}
            />
          </section>

          <section className="grid gap-3 lg:grid-cols-2">
            <TrendChart
              title="일별 활성 사용자"
              data={a?.dailyActive ?? []}
              color="#3182F6"
              empty="활성 사용자 데이터 없음"
              help={{
                title: "일별 활성 사용자",
                body: "날짜별로 앱을 사용한 사용자 수의 변화예요. 주말·평일이나 이벤트 시점에 따라 오르내리는 흐름을 볼 수 있습니다.",
              }}
            />
            <TrendChart
              title="일별 신규 사용자"
              data={a?.newUsersDaily ?? []}
              color="#8B5CF6"
              empty="신규 사용자 데이터 없음"
              help={{
                title: "일별 신규 사용자",
                body: "날짜별로 처음 앱을 사용한 사람의 수예요. 광고·홍보를 한 날 이 수치가 뛰는지 확인하면 효과를 가늠할 수 있습니다.",
              }}
            />
          </section>
        </>
      )}

      {/* ── Events tab ── */}
      {tab === "events" && (
        <>
          <section className="mb-3">
            <EventsBar
              data={data?.events.top ?? []}
              help={{
                title: "이벤트란?",
                body: "사용자가 앱에서 한 행동 하나하나를 '이벤트'라고 불러요. 예를 들어 화면을 보거나(screen_view), 쿠폰을 받는(coupon_issued) 것 모두 이벤트입니다. 어떤 행동이 많이 일어나는지 보면 사용자가 무엇에 관심 있는지 알 수 있어요.",
              }}
            />
          </section>
          <section className="mb-10">
            <EventsTable data={data?.events.top ?? []} />
          </section>
        </>
      )}

      {/* ── 식당·쿠폰 tab (BigQuery) ── */}
      {tab === "business" && (
        <>
          {biz?.errors?.map((e, i) => (
            <Banner key={i} tone="error">
              {e}
            </Banner>
          ))}
          <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="쿠폰 발급"
              value={biz?.coupons?.issued ?? null}
              sub={`최근 ${days}일`}
              icon={Ticket}
              loading={bizLoading}
              help={{
                title: "쿠폰 발급 수",
                body: "기간 동안 사용자에게 발급된 쿠폰의 총 횟수예요. (이벤트: coupon_issued)",
              }}
            />
            <MetricCard
              label="쿠폰 사용"
              value={biz?.coupons?.redeemed ?? null}
              sub={`최근 ${days}일`}
              icon={TicketCheck}
              loading={bizLoading}
              help={{
                title: "쿠폰 사용(사용 완료) 수",
                body: "발급된 쿠폰 중 실제로 매장에서 사용된 횟수예요. (이벤트: coupon_redeemed)",
              }}
            />
            <MetricCard
              label="쿠폰 사용률"
              value={biz?.coupons ? `${(biz.coupons.redeemRate * 100).toFixed(1)}%` : null}
              sub="사용 ÷ 발급"
              icon={Percent}
              loading={bizLoading}
              help={{
                title: "쿠폰 사용률",
                body: "발급된 쿠폰 중 실제로 사용된 비율이에요. 낮다면 쿠폰을 받았지만 매장 방문으로 이어지지 않았다는 뜻이라, 사용 유도(알림 등)를 고민해볼 수 있어요.",
              }}
            />
            <MetricCard
              label="식당 상세 조회"
              value={biz?.restaurantViews ?? null}
              sub={`최근 ${days}일`}
              icon={Eye}
              loading={bizLoading}
              help={{
                title: "식당 상세 조회 수",
                body: "사용자가 식당 상세 페이지를 연 총 횟수예요. (이벤트: restaurant_detail_open)",
              }}
            />
          </section>

          <section className="mb-3 grid gap-3 lg:grid-cols-2">
            <TrendChart
              title="일별 쿠폰 발급"
              data={biz?.dailyCoupons ?? []}
              color="#3182F6"
              empty="쿠폰 발급 데이터 없음"
              help={{
                title: "일별 쿠폰 발급",
                body: "날짜별 쿠폰 발급량이에요. 특정일에 급증했다면 그날 이벤트·프로모션이 있었는지 확인해보세요.",
              }}
            />
            <CouponTypeBars data={biz?.couponTypes ?? []} />
          </section>

          <section className="mb-10">
            <RestaurantTable data={biz?.restaurants ?? []} loading={bizLoading} />
          </section>
        </>
      )}

      <footer className="border-t border-grey-200 pt-4 text-center text-xs text-grey-400">
        wouldulike-efe19 · GA4 494806625 + BigQuery · 자동 갱신
      </footer>
    </main>
  );
}

// 초보자를 위한 이벤트 이름 한글 설명
const EVENT_LABELS: Record<string, string> = {
  coupon_issued: "쿠폰 발급",
  notification_receive: "알림 수신",
  notification_dismiss: "알림 닫기",
  notification_open: "알림 열기",
  user_engagement: "앱 사용(참여)",
  screen_view: "화면 조회",
  tab_view: "탭 이동",
  back_button_click: "뒤로가기 클릭",
  restaurant_detail_scroll: "식당 상세 스크롤",
  restaurant_view: "식당 조회",
  session_start: "세션 시작",
  first_open: "앱 첫 실행",
  app_remove: "앱 삭제",
  app_update: "앱 업데이트",
  page_view: "페이지 조회",
  scroll: "스크롤",
  click: "클릭",
  search: "검색",
  login: "로그인",
  sign_up: "회원가입",
};

function EventsTable({ data }: { data: EventCount[] }) {
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="text-[15px] font-bold text-grey-900">이벤트 상세</h3>
        <HelpTip title="이 표 보는 법">
          <b>이벤트 수</b>는 그 행동이 일어난 총 횟수, <b>사용자 수</b>는 그 행동을 한
          순 사용자 수예요. 사용자 수 대비 이벤트 수가 많으면, 소수의 사용자가 그 행동을
          반복하고 있다는 뜻입니다.
        </HelpTip>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-y border-grey-100 text-left text-xs font-medium text-grey-500">
            <th className="px-5 py-2.5">이벤트</th>
            <th className="px-5 py-2.5 text-right">이벤트 수</th>
            <th className="px-5 py-2.5 text-right">사용자 수</th>
            <th className="w-1/3 px-5 py-2.5">비중</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.name} className="border-b border-grey-100 last:border-0">
              <td className="px-5 py-3">
                <div className="font-semibold text-grey-800">
                  {EVENT_LABELS[d.name] ?? d.name}
                </div>
                {EVENT_LABELS[d.name] && (
                  <div className="font-mono text-xs text-grey-400">{d.name}</div>
                )}
              </td>
              <td className="tabular px-5 py-3 text-right font-semibold text-grey-900">
                {d.count.toLocaleString("ko-KR")}
              </td>
              <td className="tabular px-5 py-3 text-right text-grey-500">
                {d.users.toLocaleString("ko-KR")}
              </td>
              <td className="px-5 py-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-grey-100">
                  <div
                    className="h-2 rounded-full bg-toss"
                    style={{ width: `${(d.count / max) * 100}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CouponTypeBars({ data }: { data: CouponType[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-grey-900">쿠폰 종류별 발급</h3>
        <HelpTip title="쿠폰 종류별 발급">
          어떤 종류의 쿠폰이 많이 발급됐는지예요. 이벤트성 쿠폰(예: SUMMER_EVENT)과
          상시 쿠폰의 비중을 비교해 어떤 프로모션이 효과적이었는지 볼 수 있어요.
        </HelpTip>
      </div>
      {data.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-sm text-grey-400">
          데이터 없음
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.map((c) => (
            <div key={c.code} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate text-[13px] font-medium text-grey-700">
                {c.code}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-grey-100">
                <div
                  className="h-2.5 rounded-full bg-toss"
                  style={{ width: `${(c.count / max) * 100}%` }}
                />
              </div>
              <span className="tabular w-14 shrink-0 text-right text-[13px] font-semibold text-grey-900">
                {c.count.toLocaleString("ko-KR")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RestaurantTable({
  data,
  loading,
}: {
  data: RestaurantRow[];
  loading?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="text-[15px] font-bold text-grey-900">식당별 지표 (조회수 순)</h3>
        <HelpTip title="식당별 지표 보는 법">
          식당마다 상세 페이지 <b>조회수</b>, <b>쿠폰 발급</b>, <b>쿠폰 사용</b> 수예요.
          조회는 많은데 쿠폰 발급이 적다면 쿠폰 매력이 부족한 것일 수 있고, 발급은
          많은데 사용이 적다면 실제 방문으로 이어지지 않은 거예요. (사장님용 사이트의 기반
          데이터가 됩니다.)
        </HelpTip>
      </div>
      {loading ? (
        <div className="px-5 py-10 text-center text-sm text-grey-400">불러오는 중…</div>
      ) : data.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-grey-400">데이터 없음</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-grey-100 text-left text-xs font-medium text-grey-500">
              <th className="px-5 py-2.5">식당</th>
              <th className="px-5 py-2.5 text-right">상세 조회</th>
              <th className="px-5 py-2.5 text-right">쿠폰 발급</th>
              <th className="px-5 py-2.5 text-right">쿠폰 사용</th>
              <th className="px-5 py-2.5 text-right">사용률</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-b border-grey-100 last:border-0">
                <td className="px-5 py-3">
                  <div className="font-semibold text-grey-800">{r.name}</div>
                  <div className="font-mono text-xs text-grey-400">#{r.id}</div>
                </td>
                <td className="tabular px-5 py-3 text-right text-grey-700">
                  {r.views.toLocaleString("ko-KR")}
                </td>
                <td className="tabular px-5 py-3 text-right text-grey-700">
                  {r.coupons.toLocaleString("ko-KR")}
                </td>
                <td className="tabular px-5 py-3 text-right text-grey-700">
                  {r.redeemed.toLocaleString("ko-KR")}
                </td>
                <td className="tabular px-5 py-3 text-right font-semibold text-grey-900">
                  {r.coupons > 0 ? `${((r.redeemed / r.coupons) * 100).toFixed(0)}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LineChartIcon;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-toss text-white shadow-card"
          : "bg-white text-grey-500 shadow-card hover:text-grey-700"
      }`}
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
      {children}
    </button>
  );
}

function fmtDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}분 ${s}초` : `${s}초`;
}

function Banner({
  children,
  tone = "warn",
}: {
  children: React.ReactNode;
  tone?: "warn" | "error";
}) {
  const cls =
    tone === "error"
      ? "bg-red-50 text-negative"
      : "bg-toss-light text-toss-dark";
  return (
    <div className={`mb-3 rounded-xl px-4 py-3 text-sm font-medium ${cls}`}>
      {children}
    </div>
  );
}
