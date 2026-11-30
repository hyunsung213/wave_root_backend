# Smart Farm Backend

<!-- portfolio:features:start -->
## Wave-Lab rootWeb (싹키워) — 식물 분양·실시간 영상 스마트팜 앱

> 스마트팜 작물을 분양받아 카메라 영상으로 지켜보고 성장 기록·급수 요청을 하는 모바일 웹 서비스임

사용자가 스마트팜의 작물을 온라인으로 분양받고, 자기 식물이 심긴 카메라 영역의 영상과 센서 값을 모바일 웹앱(싹키워)에서 보는 서비스다. 수경재배 사이트는 RDK X5가 Tapo C110 4대의 RTSP 영상을 6×3 영역으로 잘라 사용자별 스트림으로 내보내고 ESP32-C3 센서 값을 백엔드로 보낸다. 백엔드는 분양 주문·쿠폰·카메라 배정·관리자 콘솔을 맡고, 2026-11에는 라즈베리파이 기반 Y-Farm 사이트를 추가해 영상과 정량 급수 명령을 같은 API로 다룬다. Y-Farm 장치 쪽 코드는 별도 항목 'RasberryPI 스마트팜'에 정리돼 있다.

- **기간:** 2026.07.18 – 2026.11.13
- **형태:** 개인 프로젝트 · 대외활동
- **내 역할:** 백엔드·프론트엔드·RDK X5 장치 서비스 전체 담당, 커밋 83/83
- **진행 상태:** 동작하는 프로토타입
- **저장소:** [wave_root_backend](https://github.com/hyunsung213/wave_root_backend) (백엔드) · [wave_root_client](https://github.com/hyunsung213/wave_root_client) (프론트엔드)
- **배포:** https://wave-root-client.vercel.app
- **이 저장소:** 백엔드

### 주요 기능

#### 사용자 앱 (싹키워)

- **홈 정원 요약** — 내 식물 수, 평균 성장률, 성장 기록·수확 횟수와 최근 성장 소식을 보여주고 전체·수경재배·Y-Farm으로 걸러 본다.
- **분양 마켓** — 사이트(수경재배·Y-Farm)별 작물 카탈로그를 분양 가능·예정·중단 상태와 가격, 생장 형태·첫 수확 예상·적정 온도 같은 재배 정보와 함께 보여준다.
- **분양 주문·쿠폰** — 작물과 애칭·입금자명을 입력해 계좌이체 주문을 만들고, 정률·정액 쿠폰을 검증해 적용한다. 가격은 서버 카탈로그 값만 쓰고 쿠폰은 사용자당 한 번만 예약되며 주문 취소 시 반환된다.
- **실시간 영상·성장 기록** — 식물 영역 MJPEG 영상을 축소 시 영역 crop, 확대 시 전체 화면으로 보며 확대·이동할 수 있다. 현재 프레임을 캡처해 사진과 글로 성장 기록을 남기고, 수경재배 식물은 30초마다 센서 값을 갱신한다.
- **내 식물·기록 관리** — 식물별 성장률·입양일·예상 수확일·남은 일수를 보고 애칭 변경·삭제를 하며, 기록 탭에서 식물별 성장 기록을 시간순으로 모아 본다.
- **계정·알림·PWA** — 이메일 가입·로그인(bcrypt, JWT, 비밀번호 변경 시 이전 토큰 무효), 프로필·비밀번호 변경, 알림 목록·읽음 처리를 제공하고 오프라인 안내 페이지를 갖춘 설치형 웹앱(PWA)으로 동작한다.

#### Y-Farm 정량 급수

- **급수 요청·상태 확인** — Y-Farm 식물에만 급수 시트를 열어 1\~100mL를 요청하고, Idempotency-Key로 재전송해도 명령이 하나만 생기게 한다. 접수→급수 중→완료(추정량)·실패·확인 필요 상태를 폴링해 보여준다.
- **장치 명령 큐** — Pi 전용 키·장치 ID로 인증한 장치가 가장 오래된 명령을 claim하며, 고유 인덱스로 장치당 활성 명령을 한 건으로 묶는다. 완료 보고는 commandId로 멱등 처리해 추정 급수 기록을 남긴다.
- **안전 스위치·검토 잠금** — 명령 생성·claim은 PI_IRRIGATION_ENABLED와 ARMED가 모두 켜져야 하고 수경재배 식물은 409로 거부한다. 실행 여부가 불확실한 실패는 NEEDS_REVIEW로 잠그고 관리자가 현장 확인 후에만 해제한다.

#### 영상·센서 연동

- **서명 티켓 영상 프록시** — 식물 상세 조회 때 소유자를 확인하고 짧은 수명의 서명 티켓(RDK용, Pi용 HS256)을 담은 스트림 URL을 발급한다. Render 백엔드가 Tailscale HTTP 프록시로 장치에 붙어 MJPEG를 중계하므로 브라우저는 장치 주소를 모른다.
- **미리보기·프레임 캡처** — 티켓으로 단일 JPEG 미리보기를 받고, Next.js API 라우트가 같은 출처의 스트림에서 첫 JPEG 프레임만 잘라(최대 5MB) 성장 기록 이미지로 넘긴다.
- **센서 현재값·이력** — RDK가 60초마다 보낸 식물별 스냅샷(온도·습도·토양 ADC·조도)을 3분 넘으면 503으로 막아 반환하고 10분 평균 로그를 쌓는다. Y-Farm 식물은 Pi 상태 API를 읽어 같은 형식으로 변환한다.
- **카메라 감시·Discord 알림** — 서버 시작 시 카메라 프레임 수신을 주기적으로 확인해 두 번 연속 실패하면 끊김·복구를 Discord로 알리고, 가입·새 주문 알림도 관리자가 켜고 끌 수 있다.

#### 관리자 콘솔 (/admin)

- **대시보드·사용자** — 단일 HTML 관리자 화면에서 월별 가입자·누적 추이·스트리밍 비율·작물 분포를 Chart.js로 보고, 사용자를 이름·이메일·식물 수로 검색·정렬한다.
- **주문 확정·식물 생성** — 입금 확인 후 주문을 확정하면 주문 ID 기준 upsert로 식물을 한 번만 만들고 사용자에게 '분양 확정' 알림을 보낸다. 확정 화면은 같은 작물이 심긴 빈 카메라 영역을 먼저 추천한다.
- **상품·쿠폰 관리** — 사이트별 상품의 분양 상태·가격·재배 기간을 바꾸고, 쿠폰을 만들어 특정 사용자에게 발급하거나 비활성화한다.
- **카메라 영역 설정** — 카메라별 원본·보정·번호 그리드 영상을 비교하고, 원본에 네 점을 끌어 베드 평면화를, 보정 영상에 두 점을 끌어 식물 영역(카메라당 최대 144개)을 지정해 RDK에 저장한다.
- **배정·재배 배치 관리** — 식물을 카메라 영역(RDK) 또는 Pi 스트림, Pi 사출구·펌프에 배정하고, 4대×18칸 실제 재배 배치를 기록한다. 배치와 실제 배정을 대조해 계획 해시를 확인한 뒤에만 적용하는 재매칭 스크립트가 있다.
- **Y-Farm Pi 점검** — 관리자 화면에서 Pi의 서보·펌프·센서 상태를 읽고, 확인 창을 거쳐 서보를 지정 사출구(1·3\~9번)로 옮긴다.

#### RDK X5 장치 서비스

- **식물 영역별 영상** — C110 4대의 RTSP를 카메라당 한 리더로 받아 렌즈·원근 보정과 베드 자동 정렬 후 6×3(1\~18번) 또는 지정 영역을 잘라 1280×720·15fps MJPEG로, 전체 화면은 1920×1080·10fps로 내보낸다. 시청자가 없으면 30초 뒤 연결을 닫는다.
- **사용자 배정·토큰** — 빈 영역 조회, 영역 배정·이동·해제를 SQLite로 관리하고 배정마다 토큰 nonce를 둬 해제 후 옛 토큰을 막는다. 전체 배정을 기대 상태와 비교해 한 트랜잭션으로 바꾸는 재매칭 API가 있다.
- **센서 수집·전송** — ESP32-C3 펌웨어가 SENSORS 명령에 DHT11 온습도·토양·조도 ADC를 JSON으로 답하고, RDK는 이를 폴링해 활성 식물마다 60초 스냅샷과 10분 평균을 백엔드로 아웃바운드 HTTPS 전송한다.
- **카메라 프라이버시·복구** — pytapo로 C110 프라이버시 모드를 첫 시청 직전에 끄고 마지막 시청 30초 뒤 켜며, 화면이 갑자기 분홍색으로 바뀌는 이상을 감지하면 주간/야간 전환·RTSP 재연결로 복구한다.
- **이전 로터리 급수 구성** — ESP32-C3 서보가 'MOVE:&lt;포트>' 명령으로 1\~9번 포트를 20° 간격으로 고르고, RDK가 백엔드 급수 명령을 폴링해 40핀 GPIO로 펌프를 켜는 이전 구성이 보존돼 있다(현재 서비스와 미통합).

### 구조

- 프론트엔드: Next.js 16(App Router) + React 19 + TypeScript + Tailwind CSS 4 + Zustand — 모바일 웹앱(PWA), MJPEG 프레임 캡처용 API 라우트
- 백엔드: Express 4 + Mongoose — 사용자·분양·쿠폰·식물·기록·알림·급수 API, 단일 HTML 관리자 콘솔, rate limit·보안 헤더
- DB: MongoDB(Atlas) — User·Order·Coupon·Plant·Event·SensorSnapshot·Log·Command·Water·BedLayout 등
- 장치(수경재배): RDK X5 + Python Flask·OpenCV·SQLite — C110 RTSP 영역 스트림, 사용자 배정, ESP32-C3 센서 폴링·백엔드 전송
- 장치(Y-Farm): Raspberry Pi 4 게이트웨이 — 서명 티켓 스트림, 급수 명령 claim(별도 항목)
- 연결: Render 백엔드 → Tailscale HTTP 프록시 → 장치, 장치 → 백엔드 아웃바운드 HTTPS
- 배포: 프론트 Vercel, 백엔드 Render(설정 파일의 주소 기준)

### 기술 스택

`Next.js` · `React` · `TypeScript` · `Tailwind CSS` · `Zustand` · `Express` · `MongoDB` · `Mongoose` · `JWT` · `Flask` · `OpenCV` · `SQLite` · `ESP32-C3` · `RDK X5`

<!-- portfolio:features:end -->


Express and MongoDB Atlas API server for a Next.js dashboard and an RDK X5 device.

## Start

1. Copy `.env.example` to `.env` and provide the MongoDB Atlas URI, JWT secret, and RDK gateway URL.
2. Run `npm install`.
3. Run `npm run dev` for development, or `npm start` for production.

The server exposes `GET /health` without authentication.
## Demo data

Run `npm run seed:demo` to create a repeatable front-end test account, four plants (lettuce, tomato, strawberry, and basil), seven days of 10-minute sensor logs, completed water-command history, activity counters, and notifications. The command refreshes data only for `demo@smartfarm.local` and its demo plants. It leaves camera and zone assignments unset because these sample crops do not prove a physical planting.

- Email: `demo@smartfarm.local`
- Password: `demo1234!`

## Authentication

Web endpoints require `Authorization: Bearer <accessToken>`, received from login or signup. RDK endpoints are intended for a private network and do not use an application-level API key.

Local account signup accepts `{ "email", "phone", "pwd" }`; `pwd` must be at least eight characters. Social authentication needs provider-token verification and is deliberately not exposed through the local-password endpoints.

## API

| Method | Endpoint | Auth | Request body |
| --- | --- | --- | --- |
| POST | `/api/web/users/signup` | - | `name?`, `email`, `phone?`, `pwd` |
| POST | `/api/web/users/login` | - | `email`, `pwd` |
| GET | `/api/web/users/me` | Bearer | - |
| PATCH | `/api/web/users/password` | Bearer | `currentPwd`, `newPwd` |
| POST | `/api/web/plants` | Bearer | `name`, `type`, `rdkCameraId?`, `rdkZone?`, `growthTargetDays?` |
| GET | `/api/web/plants` | Bearer | - |
| GET | `/api/web/plants/with-records` | Bearer | - |
| GET | `/api/web/plants/:plantId` | Bearer | - |
| PATCH | `/api/web/plants/:plantId` | Bearer | `name?`, `type?`, `rdkCameraId?`, `rdkZone?`, `growthTargetDays?` |
| GET | `/api/web/plants/:plantId/current` | Bearer | - |
| POST | `/api/rdk/current` | RDK API Key | `plantId`, current sensor fields, `sampledAt` |
| GET | `/api/web/logs/:plantId?page=1&limit=30` | Bearer | - |
| POST | `/api/web/events` | Bearer | multipart: `plantId`, `title`, `content`, `eventDate?`, `image?` |
| GET | `/api/web/events/:plantId?page=1&limit=30&order=desc` | Bearer | - |
| GET | `/api/web/water/:plantId?page=1&limit=30` | Bearer | - |
| POST | `/api/web/control/water` | Bearer | `plantId`, `volume` |
| GET | `/api/web/activity` | Bearer | - |
| POST | `/api/web/activity/harvest` | Bearer | `plantId` |
| POST | `/api/web/notifications` | Bearer | `title`, `type`, `content`, `notifyAt?` |
| GET | `/api/web/notifications?page=1&limit=30&unreadOnly=false&includeSensor=false` | Bearer | SENSOR 알림 기본 제외, `includeSensor=true`로 포함 |
| PATCH | `/api/web/notifications/:notificationId/read` | Bearer | - |
| GET | `/api/web/admin/cameras` | Admin Bearer | RDK 카메라 목록 |
| GET | `/api/web/admin/cameras/:cameraId/raw` | Admin Bearer | 보정 전 원본 JPEG 1프레임 |
| GET | `/api/web/admin/cameras/:cameraId/frame/:mode` | Admin Bearer | 원본·보정·6×3 그리드 JPEG. `mode=raw/corrected/grid` |
| GET | `/api/web/admin/cameras/:cameraId/status` | Admin Bearer | 프라이버시 상태와 카메라 원본/출력 해상도 |
| GET | `/api/web/admin/cameras/status` | Admin Bearer | 전체 카메라 프레임 수신 상태 |
| GET/PATCH | `/api/web/admin/alerts` | Admin Bearer | Discord 알림 설정 조회/수정 |
| POST | `/api/web/admin/alerts/test` | Admin Bearer | Discord 테스트 알림 전송 |
| GET | `/api/web/admin/cameras/:cameraId/profile` | Admin Bearer | 카메라 송출 FPS 조회 |
| PUT | `/api/web/admin/cameras/:cameraId/profile` | Admin Bearer | 고정 송출 규격 15 FPS 확인(다른 값은 400) |
| GET | `/api/web/admin/cameras/:cameraId/calibration` | Admin Bearer | 현재 18개 셀 좌표 |
| PUT | `/api/web/admin/cameras/:cameraId/calibration` | Admin Bearer | `zones` 전체 18개 셀 좌표 저장 |
| GET | `/api/web/admin/cameras/:cameraId/grid-layouts` | Admin Bearer | 식물별 사용자 지정 영역의 두 앵커와 영역 번호 조회 |
| PUT | `/api/web/admin/cameras/:cameraId/grid-layouts` | Admin Bearer | 최대 144개 영역 배치 저장; 영역 하나가 식물 영상 하나 |
| PATCH | `/api/web/admin/plants/:plantId/camera` | Admin Bearer | 식물을 카메라/영역에 배정 또는 해제 |
| PATCH | `/api/web/admin/plants/:plantId/irrigation` | Admin Bearer | 식물을 Pi/사출구/펌프에 배정 또는 해제 |
| POST | `/api/web/admin/irrigation/commands/:commandId/acknowledge` | Admin Bearer | 현장 확인 후 불확실한 급수 명령 잠금 해제 |
| GET | `/api/web/control/water/:commandId` | User Bearer | 급수 명령 상태 조회 |
| GET | `/api/web/admin/cameras/:cameraId/perspective` | Admin Bearer | 베드 평면화 4점 조회 |
| PUT | `/api/web/admin/cameras/:cameraId/perspective` | Admin Bearer | 원본 기준 네 모서리 저장·즉시 적용 |
| DELETE | `/api/web/admin/cameras/:cameraId/perspective` | Admin Bearer | 사용자 보정 초기화, 기존 자동 보정 복귀 |
| POST | `/api/rdk/logs` | RDK API key | `plantId`, `degree`, `moisture_soil`, `moisture_air`, `rux` |
| GET | `/api/rdk/command/:plantId` | RDK API key | Pi: `X-Irrigation-Device-Id` |
| GET | `/api/rdk/commands/active` | RDK API key | Pi: `X-Irrigation-Device-Id` |
| POST | `/api/rdk/command/:commandId/fail` | RDK API key | `reason`, `uncertain`, `estimatedVolume?` |
| POST | `/api/rdk/water` | RDK API key | `plantId`, `commandId`, `volume` |

All persistent models use `timestamps: true`, so MongoDB stores `createdAt` and `updatedAt` automatically.

## RDK sensor flow

The RDK gateway collects ESP32 readings every two seconds. For active camera-zone assignments it pushes a plant-specific latest snapshot every 60 seconds to `POST /api/rdk/current`, while ten-minute averages remain in `POST /api/rdk/logs`. `rux` is `null` when no light sensor is connected.

For an on-demand reading, the web client calls `GET /api/web/plants/:plantId/current` with its Bearer token. After ownership validation, the backend returns the latest snapshot from MongoDB; snapshots older than three minutes return `503`. No request from Render back to the RDK sensor port is needed.

For the current RDK X5 deployment, configure `RDK_STREAM_BASE_URL` as `http://<RDK_X5_TAILSCALE_IP>:5001`, `RDK_STREAM_ADMIN_KEY`, and Render's internal Tailscale HTTP proxy as `RDK_HTTP_PROXY_HOSTPORT`. Set each plant's `rdkCameraId` and `rdkZone`; the backend requests a per-plant assignment and returns a short-lived signed `streamingUrl` from `GET /api/web/plants/:plantId`. Render proxies MJPEG so the browser never needs Tailnet access.
The ready-to-run RDK sample is at [`rdk/rdk_gateway.py`](rdk/rdk_gateway.py). Install its packages with `pip install -r rdk/requirements.txt`, then configure its environment variables before starting it.

The administrator page at `/admin/` has a `카메라 설정` screen for source, bed-plane flattening, corrected, and numbered region views. Drag four circles from the tray below the raw video to set perspective corners. Drag two triangles from the tray below the corrected video to place each plant region. One rectangle creates one plant crop; up to 144 regions can be saved per camera, with stable region IDs matching zone numbers. The `스트리밍` admin screen assigns each plant to an available camera region. Existing assigned zones cannot be removed until the plants are moved. The earlier individual cell editor remains available for the original eighteen-cell layout. User-facing output is fixed at 1280×720 and 15 FPS. These endpoints are protected by the administrator JWT and backend-to-RDK `RDK_STREAM_ADMIN_KEY`.

The same camera settings screen also has a **실제 재배 배치** map. It stores operator-entered crop hints independently from subscribed `Plant` records in one MongoDB `BedLayout` document. Every camera has exactly 18 row-major cells matching its RDK zone number; the admin displays them as 6 columns by 3 rows. The bulk editor accepts three rows of six values per camera. The camera number and API/DB ID now match: 캠1=`c110-1` (top-right), 캠2=`c110-2` (top-left), 캠3=`c110-3` (bottom-left), 캠4=`c110-4` (bottom-right); the physical map is `2 1 / 3 4`. The RDK `/api/availability` response includes every configured image `zone_id` alongside its existing free `zones`, so the admin can warn when the crop map references a missing video region. This crop map is reference data only: it does not create subscriptions or modify RDK assignment.

To load a reviewed, complete 72-cell layout from JSON, run `npm run seed:bed-layout -- --file <layout.json>` to validate it without connecting to MongoDB. Add `--apply` to save only when no `main-farm` layout exists; `--apply --force` explicitly replaces the existing four-camera layout. The JSON must be `{ "cameras": [...] }`, with all four existing camera IDs, 18 ordered cells per camera, and each `productId` set to a catalog ID or `null`. This seed command only updates `BedLayout`; it does not modify plants or camera assignments.

### Strict plant-assignment reconciliation

`GET /api/assignments` on the RDK is an admin-key-protected, read-only assignment snapshot. `PUT /api/assignments/reconcile` atomically replaces the SQLite assignment set only when `expected_assignments` still matches the full current set. Existing plant IDs whose camera/zone do not change keep their stream-token nonce; moved or unassigned plants receive no valid old stream token. The RDK service was updated from `RDKx5/main_service.py` and `RDKx5/features/streaming/assignments.py` on 2026-10-27. `smartfarm-main.service` is active, `/api/availability` returns HTTP 200, and unauthenticated `GET /api/assignments` returns HTTP 401 as expected. Production plant assignments were not changed. Before running reconciliation, confirm the backend's `RDK_STREAM_BASE_URL` points to this service version.

Run `node scripts/reconcilePlantAssignments.js` from `rootBackend` for a read-only MongoDB/RDK dry-run. The command prints each plant, exact match method, target or unassignment reason, summary and a SHA-256 `planHash`; it requires live MongoDB/RDK connectivity and stops if their existing assignments differ. Existing unassigned plants are reported as unassigned and are not added to the move set. Order-linked plants match only the linked `Order.productId`; demo plants match only when `Plant.name` or `Plant.type` is an exact catalog product name. Crop families, substrings, and aliases are never inferred. A target must be an exact BedLayout product cell and a zone present in the RDK camera image `zoneIds`; otherwise the plant is unassigned. Multiple plants for one product consume distinct eligible cells in stable creation-time/ID order.

After manually reviewing every row and preserving the dry-run output, apply only that unchanged plan with `node scripts/reconcilePlantAssignments.js --apply --confirm-plan <planHash>`. The script saves a mode-0600 JSON backup before writing, updates MongoDB and RDK, verifies the RDK response, and attempts to restore both systems on failure. A stale plan hash or a changed RDK snapshot refuses application. This operation changes existing plant camera/zone assignments and invalidates old stream tokens for moved plants; do not deploy or run `--apply` without reviewing and explicitly authorizing the production plan.

The order confirmation modal sorts exact `productId` crop matches first, marks the match, and warns if the administrator selects a different crop or no exact crop cell exists. It never substitutes a related crop automatically.

Set `DISCORD_WEBHOOK_URL` in the backend environment to enable Discord signup, new-order, and camera frame interruption/recovery alerts. Event delivery toggles and a test-message action are available at `/admin/`; the webhook URL is never returned to the browser. Camera health checks ignore idle readers and require two consecutive failed frame checks before an alert.

## RDK water-command polling flow

Pi 4 irrigation integration: an administrator assigns a plant using
`PATCH /api/web/admin/plants/:plantId/irrigation` with
`{ "deviceId": "pi4-1", "outletIndex": 0, "pumpId": 1, "enabled": true }`.
Camera `rdkZone` is independent of irrigation `outletIndex` (0-9).
The existing user `POST /api/web/control/water` still accepts `plantId` and
`volume` (mL, greater than 0 and at most 100). Its response command ID can be
checked with `GET /api/web/control/water/:commandId`. At most one pending or
dispatched water command is accepted per plant.
The Pi polls the existing plant command endpoint with `X-Irrigation-Device-Id`
and `X-Rdk-Api-Key`. Its reported `Water.volume` is an estimated amount, not a
flowmeter measurement. `GET /api/rdk/commands/active` lets a restarted Pi find
stranded dispatched commands; `POST /api/rdk/command/:commandId/fail` records
an error without replaying a physically uncertain dose. The Pi service must
remain disabled until servo positions, pump flow and relay operation are
calibrated and verified.
An unassigned plant returns `command: null` even if a legacy pending command
exists. `X-Irrigation-Device-Id` is a routing identifier, not a separate
device credential; keep the shared `X-Rdk-Api-Key` confidential.
An uncertain failure enters `NEEDS_REVIEW` and blocks further watering for
that plant. After confirming the pump is off and inspecting the plant, an
administrator may acknowledge it; this changes the command to `FAILED` while
retaining the uncertainty flag and does not create a measured water record.

1. The web client posts a water request. The server creates a `Command` with `PENDING` status.
2. The RDK polls `GET /api/rdk/command/:plantId`. The oldest command becomes `DISPATCHED` and is returned.
3. After pumping, the RDK posts `/api/rdk/water` with the returned `commandId`. A `Water` record is written and the command becomes `COMPLETED`.

`commandId` makes the completion report safe to retry. The device should persist the received command ID until it has received a successful completion response.
