# 소셜 식물 키우기 웹 (싹키워) — 백엔드 API & 관리자 콘솔

사용자가 스마트팜 작물을 온라인으로 분양받아 **실시간 카메라 영상·센서**를 확인하고 성장 기록과 **Y-Farm 정량 급수**를 요청할 수 있도록 지원하는 Express · MongoDB 백엔드 서버입니다. 수경재배(RDK X5)와 Y-Farm(Raspberry Pi 4 `Office Node`) 두 사이트를 하나의 API와 단일 HTML 관리자 콘솔(`/admin`)로 통합 운영합니다.

- **프론트엔드 저장소**: [wave_root_client](https://github.com/hyunsung213/wave_root_client)
- **배포 웹 서비스**: [https://wave-root-client.vercel.app](https://wave-root-client.vercel.app)

---

## 한눈에 보기

| 항목 | 내용 |
|---|---|
| **역할** | 사용자 인증·분양 주문·쿠폰·식물/성장 기록·서명 티켓 영상 프록시·센서 중계·Y-Farm 정량 급수 명령 큐·관리자 콘솔 |
| **연동 사이트** | `HYDROPONIC` (RDK X5 + Tapo C110 4대 × 18칸) · `Y_FARM` (Raspberry Pi 4 `Office Node`) |
| **핵심 스택** | Node.js ≥ 20.18, Express 4, MongoDB(Mongoose 8), JWT, Multer, undici `ProxyAgent`, `node:test` |
| **상세 명세** | [docs/API_REFERENCE.md](./docs/API_REFERENCE.md) |

---

## 아키텍처 & 디렉터리 구조

```text
Render Express 백엔드 (이 저장소)
  ├── /api/web/*            ← Next.js PWA (wave_root_client)
  ├── /admin                ← 단일 HTML 관리자 콘솔 (public/admin/index.html)
  ├── Tailscale HTTP 프록시 → RDK X5 (:5001) 영상·카메라 배정 / Pi (:8765·:8767) 센서·서보·영상
  ├── /api/rdk/*            ← RDK X5 아웃바운드 HTTPS 센서 송신 (X-RDK-API-Key)
  └── /api/pi/irrigation/*  ← Raspberry Pi 아웃바운드 HTTPS 급수 명령 claim (X-Pi-Irrigation-Key)
```

```text
├── src/
│   ├── app.js                 # Express 앱, CORS, Rate Limit, 보안 헤더, 정적 경로, 라우터 마운트
│   ├── server.js              # MongoDB 연결, 부분 유니크 인덱스 초기화, 카메라 워치독 시작
│   ├── config/                # env.js, db.js, catalog.js(14작물), farmSites.js, physicalFarmLayout.js
│   ├── models/                # Mongoose 모델 15종 (User, Order, Coupon, Plant, Event, Command, Water 등)
│   ├── middlewares/           # auth, rdkAuth, piIrrigationAuth, eventUpload, requestId, errorHandler
│   ├── routes/                # web/*, rdk.js, pi/irrigation.js (14개 라우터)
│   ├── controllers/           # 사용자·분양·식물·기록·스트림·급수·관리자 컨트롤러 (17개)
│   ├── services/              # piControlService, cameraWatchdog, discordAlerts, plantAssignmentReconciliation 등
│   ├── repositories/          # 사이트별 상품 판매 상태 저장소
│   └── utils/                 # crypto(SHA-256 safeEqual), eventFiles, jwt, plant, rdkFetch, piFetch, validation
├── public/admin/index.html    # Chart.js 통계 · 주문 확정 · 144영역 캘리브레이션 · Y-Farm 점검 콘솔
├── scripts/                   # 데모/배치 시드, 식물 할당 재매칭(dry-run/apply), 마이그레이션 검증
├── docs/                      # API_REFERENCE.md, PHYSICAL_CAMERA_LAYOUT.md, TWO_SITE_SERVICE_PLAN.md
└── test/                      # node:test 20개 스위트 + Python 단위 테스트 1개
```

---

## 주요 기능

### 분양 주문 · 쿠폰 · 사용자 앱 API
- **분양 마켓·주문·쿠폰**: 사이트별 작물 카탈로그(`/api/web/catalog`, `/api/web/sites`)를 제공하고, 서버 카탈로그 가격과 1회성 쿠폰 검증으로 계좌이체 주문을 생성합니다. 직접 식물 생성(`POST /api/web/plants`)은 차단(`403`)하며 관리자 입금 확정 시 `orderId` 기준 멱등 upsert로 식물을 생성합니다.
- **식물·성장 기록·알림**: bcrypt + JWT 인증(비밀번호 변경 시 기존 토큰 무효화), 식물 애칭/삭제, 성장 기록 사진 업로드(`EVENT_UPLOAD_DIR` 지원), 알림 읽음 처리를 제공합니다.

### 서명 티켓 영상 프록시 & 센서 연동
- **비노출 스트림 프록시**: 소유자 검증 후 짧은 수명의 HS256 서명 티켓을 발급해 `/api/web/plants/stream/:ticket` 및 `/api/web/plants/preview/:ticket`으로 MJPEG·JPEG를 중계합니다. 운영 로그에서는 티켓 경로를 `[redacted]`로 가립니다.
- **센서 수신·조회**: 수경재배는 RDK가 `X-RDK-API-Key`로 송신한 60초 스냅샷(`POST /api/rdk/current`)과 10분 평균(`POST /api/rdk/logs`)을 조회(3분 초과 시 `503`), Y-Farm은 Pi 상태 API를 온디맨드로 변환합니다.
- **카메라 워치독 & Discord 알림**: 30초 주기로 카메라 상태를 확인해 2회 연속 실패 시 끊김·복구와 가입·신규 주문을 Discord 웹훅으로 알립니다.

### Y-Farm 정량 급수 명령 큐
- **이중 안전 스위치 & 멱등성**: `PI_IRRIGATION_ENABLED`와 `PI_IRRIGATION_ARMED`가 모두 활성일 때만 Y-Farm 식물 급수(1~100mL)를 허용하며(수경재배는 `409`), `Idempotency-Key`와 부분 유니크 인덱스로 장치당 활성 명령을 1건으로 제한합니다.
- **Pi 아웃바운드 claim**: 구형 `/api/rdk/*` 급수 경로는 `410 Gone`으로 은퇴했으며, Raspberry Pi가 `X-Irrigation-Device-Id`·`X-Pi-Irrigation-Key`로 `/api/pi/irrigation/commands/claim`을 호출합니다. 실행 불확실 실패는 `NEEDS_REVIEW`로 잠겨 관리자 현장 확인 후에만 해제됩니다.

### 관리자 콘솔 (`/admin`)
- 가입자·작물 통계(Chart.js), 주문 확정 및 동일 작물 빈 영역 추천, 상품·쿠폰 관리, RDK 4점 원근 보정·144영역 캘리브레이션, 4×18 재배 배치(`BedLayout`) 관리, Y-Farm Pi 센서·서보(1·3~9번 사출구) 점검을 지원합니다.

---

## 주요 API 요약

| 구분 | 대표 엔드포인트 | 인증 |
|---|---|---|
| **헬스체크** | `GET /health`, `GET /health/ready` | 공개 |
| **인증·프로필** | `POST /api/web/users/{signup,login}`, `GET/PATCH /api/web/users/me`, `PATCH /api/web/users/me/password` | Bearer JWT |
| **카탈로그·주문·쿠폰** | `GET /api/web/{sites,catalog}`, `POST /api/web/coupons/validate`, `GET/POST /api/web/orders`, `POST /api/web/orders/:orderId/cancel` | Bearer JWT (카탈로그 공개) |
| **식물·영상·센서** | `GET /api/web/plants`, `GET/PATCH/DELETE /api/web/plants/:plantId`, `GET /api/web/plants/{stream,preview}/:ticket`, `GET /api/web/plants/:plantId/current` | Bearer JWT / 서명 티켓 |
| **성장 기록·급수** | `GET/POST /api/web/events`, `DELETE /api/web/events/:eventId`, `POST /api/web/control/water`, `GET /api/web/control/water/:commandId` | Bearer JWT |
| **관리자** | `POST /api/web/admin/login`, `/api/web/admin/{users,plants,catalog,orders,coupons,bed-layout,cameras,pi,alerts,irrigation}/*` | Admin JWT |
| **RDK X5 장치** | `POST /api/rdk/current`, `POST /api/rdk/logs` *(구형 급수 경로는 `410 Gone`)* | `X-RDK-API-Key` |
| **Y-Farm Pi 급수** | `GET /api/pi/irrigation/commands/{claim,active}`, `POST /api/pi/irrigation/command/:commandId/fail`, `POST /api/pi/irrigation/water` | `X-Pi-Irrigation-Key` + Device ID |

전체 요청/응답 스키마는 [docs/API_REFERENCE.md](./docs/API_REFERENCE.md)를 참고하세요.

---

## 환경변수 및 실행 방법

```bash
cp .env.example .env
# .env에 MONGODB_URI, JWT_SECRET, ADMIN_ID/ADMIN_PWD, RDK/Pi 관련 키 입력
npm install
npm run dev       # 개발 서버 (기본 http://localhost:5000)
npm start         # 운영 서버
npm test          # node --test 전체 단위·계약 테스트 (20개 스위트)
```

주요 환경변수 그룹은 [.env.example](./.env.example)에 모두 정리되어 있습니다(MongoDB·JWT·관리자 계정·CORS 출처·RDK 프록시/키·Y-Farm Pi 제어/스트림/급수 플래그·입금 계좌·Discord 웹훅).
