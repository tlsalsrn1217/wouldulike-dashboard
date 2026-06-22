# WouldULike 사용자 지표 대시보드

`wouldulike-5f5e9` Firebase 프로젝트의 사용자 지표를 한 화면에서 보는 Next.js 웹 대시보드입니다.

- **총 사용자 / 신규 가입 추이 / 누적 성장** — Cloud Firestore (+ Authentication 폴백)
- **DAU · WAU · MAU / 일별 활성 사용자** — Google Analytics 4 (GA4 Data API)
- **상위 이벤트 / 일별 신규 사용자** — GA4

모든 데이터 접근은 **서버 사이드 서비스 계정 키**로만 이루어집니다. 자격 증명이 브라우저에 노출되지 않습니다.

---

## 1. 의존성 설치

```bash
npm install
```

## 2. 서비스 계정 키 발급 (coggiri629 계정)

1. [Firebase 콘솔](https://console.firebase.google.com/project/wouldulike-5f5e9/settings/serviceaccounts/adminsdk) 접속 (coggiri629@gmail.com 로그인)
2. **프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성**
3. 내려받은 JSON 파일을 프로젝트 루트에 **`service-account.json`** 이름으로 저장
   (`.gitignore`에 이미 포함되어 커밋되지 않습니다)

## 3. GA4 접근 권한 부여

DAU/MAU·이벤트 지표를 보려면 GA4 속성에 위 서비스 계정을 추가해야 합니다.

1. [GA4 관리](https://analytics.google.com/) → 해당 속성 → **속성 액세스 관리**
2. `service-account.json` 안의 `client_email` 값(`...@wouldulike-5f5e9.iam.gserviceaccount.com`)을 **뷰어(Viewer)** 로 추가
3. **속성 설정**에서 `PROPERTY ID`(숫자) 확인

> GA4가 Firebase에 연결돼 있지 않다면 Firebase 콘솔 → Analytics에서 먼저 연결하세요.

## 4. 환경 변수 설정

```bash
cp .env.local.example .env.local
```

`.env.local`을 열어 채웁니다:

```env
FIREBASE_PROJECT_ID=wouldulike-5f5e9
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
GA4_PROPERTY_ID=123456789        # 3단계에서 확인한 숫자
```

## 5. Firestore 스키마 확인

실제 컬렉션·필드 이름을 자동 탐색합니다:

```bash
npm run discover
```

출력에서 사용자 컬렉션과 가입 시각 필드를 찾아 `.env.local`에 반영하세요:

```env
FIRESTORE_USERS_COLLECTION=users          # 사용자 문서 컬렉션
FIRESTORE_USER_CREATED_FIELD=createdAt    # 가입 시각 (Timestamp)
FIRESTORE_USER_LASTACTIVE_FIELD=lastActiveAt   # (선택) 마지막 활동 시각
```

> 사용자 컬렉션이 없거나 비어 있으면 자동으로 Firebase **Authentication** 사용자 수로 폴백합니다.

## 6. 실행

```bash
npm run dev      # http://localhost:3000
```

빌드/프로덕션:

```bash
npm run build && npm start
```

---

## 동작 방식

- `GET /api/metrics/overview?days=30` — 모든 지표를 한 번에 집계해 반환하는 단일 엔드포인트.
  각 데이터 소스는 **독립적으로 실패를 견딥니다** — GA4 미설정 시 Firestore 지표만, 그 반대도 가능.
- 대시보드는 60초마다 자동 갱신(SWR), 기간 토글(7/30/90일) 지원.
- 자격 증명이 빠졌거나 쿼리가 실패하면 화면 상단 배너로 안내합니다.

## 배포

Firebase Hosting + Cloud Functions, Vercel, Cloud Run 등 어디든 가능합니다.
호스팅 환경에서는 파일 대신 인라인 JSON 환경 변수를 쓰는 것이 편합니다:

```env
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"wouldulike-5f5e9",...}
```

(`GOOGLE_APPLICATION_CREDENTIALS`보다 우선 적용됩니다.)

## 접근 제한 (선택)

`.env.local`에 `DASHBOARD_PASSWORD`를 설정하면 향후 미들웨어로 접근 보호를 추가할 수 있습니다.
현재는 자격 증명이 서버에만 있으므로 데이터 자체는 안전하지만, 대시보드를 공개 URL에
올릴 경우 보호 계층 추가를 권장합니다.

## 디렉터리 구조

```
src/
  app/
    api/metrics/overview/route.ts   # 통합 지표 API
    layout.tsx  page.tsx  globals.css
  components/
    Dashboard.tsx      # 메인 클라이언트 컴포넌트 (SWR)
    StatCard.tsx  TrendChart.tsx  EventsBar.tsx
  lib/
    firebaseAdmin.ts     # firebase-admin 초기화
    firestoreMetrics.ts  # 사용자/가입/활성 집계
    ga4.ts               # GA4 Data API 쿼리
    types.ts
scripts/
  discover-schema.mjs    # Firestore 스키마 탐색
```
