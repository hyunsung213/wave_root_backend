# 스마트팜 백엔드 API 레퍼런스

프론트엔드(Next.js), 수경재배 RDK X5, Y-Farm Raspberry Pi가 호출하는 API를 현재 백엔드 구현 기준으로 정리한 문서입니다.

## 1. 기본 정보

| 항목 | 값 |
| --- | --- |
| 개발 서버 기본 주소 | `http://localhost:5000` |
| 실제 서버 주소 | `https://<render-backend-host>` |
| 응답 형식 | JSON |
| 웹 API 접두사 | `/api/web` |
| RDK 기기 API 접두사 | `/api/rdk` |

프론트의 Axios 인스턴스는 **서버 주소까지만** `baseURL`로 설정합니다. 아래 문서의 모든 경로를 그대로 전달하면 됩니다.

```ts
import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000",
  headers: { "Content-Type": "application/json" },
});
```

## 2. 인증 규칙

### 웹 API

로그인·회원가입·공개 상품 목록(`GET /api/web/catalog`)을 제외한 `/api/web/*` API에는 JWT가 필요합니다.

```ts
const headers = {
  Authorization: `Bearer ${accessToken}`,
};

const response = await api.get("/api/web/plants", { headers });
```

`accessToken`은 회원가입 또는 로그인 성공 응답의 `accessToken` 필드입니다.

### RDK API

운영 환경의 `/api/rdk/*`에는 `X-RDK-API-Key: <RDK_API_KEY>` 또는 `Authorization: Bearer <RDK_API_KEY>`가 필요합니다. 개발 환경에서 키가 미설정이면 기존 하드웨어 테스트 호환을 위해 인증을 생략할 수 있습니다. RDK 전용 API는 프론트에서 직접 호출하지 않습니다.

### 2.1 API 빠른 목록

| 구분 | 메서드 | 경로 | 인증 | 용도 |
| --- | --- | --- | --- | --- |
| 공통 | GET | `/health` | 없음 | 서버 상태 확인 |
| 공통 | GET | `/health/ready` | 없음 | MongoDB readiness 확인 |
| 인증 | POST | `/api/web/users/signup` | 없음 | 회원가입 및 JWT 발급 |
| 인증 | POST | `/api/web/users/login` | 없음 | 로그인 및 JWT 발급 |
| 재배 공간 | GET | `/api/web/sites` | Bearer JWT | HYDROPONIC/Y_FARM 및 기능 목록 |
| 분양 상품 | GET | `/api/web/catalog?siteCode=HYDROPONIC\|Y_FARM` | 없음 | 재배 공간별 분양 가능·예정 목록 (`blocked` 제외) |
| 관리자 분양 상품 | GET | `/api/web/admin/catalog?siteCode=HYDROPONIC\|Y_FARM` | 관리자 Bearer JWT | 재배 공간별 상품·상태·가격 조회 |
| 관리자 분양 상품 | PATCH | `/api/web/admin/catalog/:productId?siteCode=HYDROPONIC\|Y_FARM` | 관리자 Bearer JWT | 해당 공간의 상태·가격·수확 목표일 변경 |
| 사용자 | GET | `/api/web/users/me` | Bearer JWT | 내 사용자 정보 조회 |
| 사용자 | PATCH | `/api/web/users/me` | Bearer JWT | 이름·전화번호 수정 |
| 사용자 | PATCH | `/api/web/users/password` | Bearer JWT | 현재 비밀번호 확인 후 변경 |
| 식물 | POST | `/api/web/plants` | Bearer JWT | 사용 차단 (`403`); 입양 주문 관리자 확인으로 생성 |
| 식물 | GET | `/api/web/plants` | Bearer JWT | 내 식물 목록 |
| 식물 | GET | `/api/web/plants/with-records` | Bearer JWT | 식물·급수·성장 기록 통합 조회 |
| 식물 | GET | `/api/web/plants/:plantId` | Bearer JWT | 단일 식물·스트리밍 URL 및 배정/발급 상태 조회 |
| 식물 | PATCH | `/api/web/plants/:plantId` | Bearer JWT | 식물 이름·품종·목표 생장일 수정 |
| 식물 | DELETE | `/api/web/plants/:plantId` | Bearer JWT | 식물 및 연결 기록 삭제; 활성 Y-Farm 급수 명령이 있으면 `409` |
| 스트림 | GET | `/api/web/plants/stream/:ticket` | 짧은 만료 서명 티켓 | 재배 공간별 게이트웨이 영상 프록시 (RDK/Pi 주소 비공개) |
| 스트림 미리보기 | GET | `/api/web/plants/preview/:ticket` | 짧은 만료 서명 티켓 | 할당된 한 프레임 JPEG; 관리자 화면용 |
| 센서 | GET | `/api/web/plants/:plantId/current` | Bearer JWT | RDK/Hydroponic 또는 Pi/Y-Farm 최신 센서값 조회 |
| 센서 | GET | `/api/web/logs/:plantId` | Bearer JWT | 10분 평균 센서 로그 조회 |
| 성장 | POST | `/api/web/events` | Bearer JWT | 성장 이벤트·이미지 등록 |
| 성장 | GET | `/api/web/events/:plantId` | Bearer JWT | 성장 타임라인 조회 |
| 성장 | DELETE | `/api/web/events/:eventId` | Bearer JWT | 이벤트 및 이미지 파일 삭제 |
| 급수 | POST | `/api/web/control/water` | Bearer JWT | 급수 명령 생성 |
| 급수 | GET | `/api/web/control/water/:commandId` | Bearer JWT | 내 급수 명령 상태 조회 |
| 급수 | GET | `/api/web/water/:plantId` | Bearer JWT | 완료된 급수 이력 조회 |
| 활동 | GET | `/api/web/activity` | Bearer JWT | 사용자 활동 카운터 조회 |
| 활동 | POST | `/api/web/activity/harvest` | Bearer JWT | 수확 카운터 증가 |
| 알림 | POST | `/api/web/notifications` | Bearer JWT | 알림 생성 |
| 알림 | GET | `/api/web/notifications` | Bearer JWT | 알림 목록·미읽음 수 조회 |
| 알림 | PATCH | `/api/web/notifications/:notificationId/read` | Bearer JWT | 알림 읽음 처리 |
| 이미지 | GET | `/uploads/events/:filename` | 없음 | 업로드된 이벤트 이미지 표시 |
| 관리자 주문 | GET | `/api/web/admin/orders` | 관리자 Bearer JWT | 최근 주문과 연결 식물의 노드 정보 조회 |
| 관리자 주문 | POST | `/api/web/admin/orders/:orderId/confirm` | 관리자 Bearer JWT | 입금 확인 및 식물 생성 |
| 관리자 쿠폰 | POST | `/api/web/admin/coupons` | 관리자 Bearer JWT | 쿠폰 생성; `{ name?, code, discountType, discountValue, expiresAt?, userIds? }` |
| 관리자 노드 | GET | `/api/web/admin/cameras` | 관리자 Bearer JWT | RDK 미배정 카메라 영역 목록 |
| 관리자 노드 | GET | `/api/web/admin/plants` | 관리자 Bearer JWT | 점유 중인 식물별 카메라 영역 확인 |
| 관리자 노드 | PATCH | `/api/web/admin/plants/:plantId/camera` | 관리자 Bearer JWT | 카메라·영역을 식물에 연결 |
| 관리자 식물 | PATCH | `/api/web/admin/plants/:plantId/site` | 관리자 Bearer JWT | 식물을 수경재배/Y-Farm에 배정 |
| 관리자 식물 | PATCH | `/api/web/admin/plants/:plantId/stream` | 관리자 Bearer JWT | Y-Farm Pi 카메라·영역 연결 |
| 관리자 식물 | PATCH | `/api/web/admin/plants/:plantId/irrigation` | 관리자 Bearer JWT | Y-Farm Pi·물리 노즐·펌프 연결/해제 |
| 관리자 Pi | GET | `/api/web/admin/pi/status` | 관리자 Bearer JWT | Y-Farm Raspberry Pi 서보·펌프·센서 상태 조회 |
| 관리자 Pi | POST | `/api/web/admin/pi/nozzle` | 관리자 Bearer JWT | 기능 스위치 활성화 시 서보를 지정 노즐로 이동 |
| 관리자 급수 | POST | `/api/web/admin/irrigation/commands/:commandId/acknowledge` | 관리자 Bearer JWT | `NEEDS_REVIEW` 명령 확인 후 잠금 해제 |
| 관리자 카메라 | GET | `/api/web/admin/cameras/status` | 관리자 Bearer JWT | 전체 카메라 프레임 연결 상태 조회 |
| 관리자 알림 | GET | `/api/web/admin/alerts` | 관리자 Bearer JWT | Discord 웹훅 구성 여부 및 이벤트 알림 설정 조회 |
| 관리자 알림 | PATCH | `/api/web/admin/alerts` | 관리자 Bearer JWT | 가입·주문·카메라 이벤트 알림 켜기/끄기 |
| 관리자 알림 | POST | `/api/web/admin/alerts/test` | 관리자 Bearer JWT | Discord 테스트 메시지 보내기 |
| RDK | POST | `/api/rdk/current` | RDK API Key | 식물별 최신 센서 스냅샷 업서트 |
| RDK | POST | `/api/rdk/logs` | RDK API Key | 센서 평균 로그 저장 |
| RDK | GET | `/api/rdk/command/:plantId` | RDK API Key | 사용 중단 (`410`); 수경재배 센서·카메라 전용 |
| RDK | POST | `/api/rdk/water` | RDK API Key | 사용 중단 (`410`); Y-Farm 급수는 Pi API만 사용 |
| Raspberry Pi | GET | `/api/pi/irrigation/commands/claim` | `X-Irrigation-Device-Id`, `X-Pi-Irrigation-Key` | 장치에 배정된 가장 오래된 명령을 원자적으로 하나씩 claim |
| Raspberry Pi | GET | `/api/pi/irrigation/commands/active` | Pi 장치 헤더 | 실행 중/미확정 명령 복구 조회; 자동 재실행 금지 |
| Raspberry Pi | POST | `/api/pi/irrigation/command/:commandId/fail` | Pi 장치 헤더 | 실패 보고; 불확실 시 `{reason, uncertain:true}`로 잠금 유지 |
| Raspberry Pi | POST | `/api/pi/irrigation/water` | Pi 장치 헤더 | `{plantId, commandId, volume}` 추정 완료량 보고 (실측 유량 아님) |
## 3. 공통 응답과 오류

성공 응답은 항상 `success: true`를 포함합니다.

```json
{
  "success": true
}
```

오류 응답은 아래 형식입니다.

```json
{
  "success": false,
  "message": "오류 내용"
}
```

| 상태 코드 | 의미 |
| --- | --- |
| `200` | 조회 또는 처리 성공 |
| `201` | 생성 성공 |
| `400` | 요청 본문 또는 `plantId` 형식 오류 |
| `401` | JWT가 없거나 만료됨 |
| `404` | 대상 식물·명령을 찾을 수 없음 |
| `409` | 이메일 중복 또는 처리할 수 없는 명령 상태 |
| `429` | API rate limit 초과 |
| `503` | RDK 실시간 게이트웨이를 사용할 수 없음 |

## 4. 프론트엔드용 API

### 4.1 서버 상태 확인

```http
GET /health
```

인증 없이 사용할 수 있습니다.

```json
{
  "success": true,
  "status": "ok"
}
```

### 4.2 회원가입

```http
POST /api/web/users/signup
Content-Type: application/json
```

```json
{
  "name": "홍길동",
  "email": "user@example.com",
  "phone": "010-1234-5678",
  "pwd": "password1234"
}
```

- `phone`은 선택값입니다.
- `pwd`는 최소 8자입니다.
- 일반 회원가입은 `isSocial: false`로 생성됩니다.

성공 응답: `201 Created`

```json
{
  "success": true,
  "user": {
    "_id": "사용자 ObjectId",
    "email": "user@example.com",
    "name": "홍길동",
    "phone": "010-1234-5678",
    "isSocial": false,
    "createdAt": "2026-07-25T00:00:00.000Z",
    "updatedAt": "2026-07-25T00:00:00.000Z"
  },
  "accessToken": "JWT"
}
```

### 4.3 로그인

```http
POST /api/web/users/login
Content-Type: application/json
```

```json
{
  "email": "user@example.com",
  "pwd": "password1234"
}
```

성공 응답: `200 OK`

```json
{
  "success": true,
  "user": {
    "_id": "사용자 ObjectId",
    "email": "user@example.com"
  },
  "accessToken": "JWT"
}
```

로그인 후 `accessToken`을 보관하고 이후 웹 API의 `Authorization: Bearer <token>` 헤더에 사용합니다.

### 4.3.1 내 사용자 정보 조회

```http
GET /api/web/users/me
Authorization: Bearer <accessToken>
```

현재 JWT의 사용자 정보를 반환합니다. 비밀번호와 `passwordChangedAt`은 절대 반환하지 않습니다.

```json
{
  "success": true,
  "user": {
    "_id": "사용자 ObjectId",
    "email": "user@example.com",
    "name": "홍길동",
    "phone": "010-1234-5678",
    "isSocial": false,
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

### 4.3.2 비밀번호 변경

```http
PATCH /api/web/users/password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "currentPwd": "현재비밀번호",
  "newPwd": "새비밀번호1234"
}
```

- 일반 계정만 사용할 수 있습니다. 소셜 로그인 계정은 비밀번호를 변경할 수 없습니다.
- `newPwd`는 8자 이상이어야 하며 현재 비밀번호와 달라야 합니다.
- 현재 비밀번호가 일치해야 변경됩니다.
- 성공하면 새 `accessToken`이 반환됩니다. 프론트는 저장된 토큰을 이 값으로 즉시 교체해야 하며, 기존 토큰은 비밀번호 변경 시점 이전에 발급된 경우 사용할 수 없습니다.

성공 응답: `200 OK`

```json
{
  "success": true,
  "message": "Password updated.",
  "accessToken": "새 JWT"
}
```
### 4.3.3 프로필 수정

```http
PATCH /api/web/users/me
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "새 이름",
  "phone": "010-1234-5678"
}
```

`name`, `phone` 중 하나 이상을 보내야 합니다. `null`을 보내면 해당 값을 비울 수 있으며 성공 응답에는 수정된 `user`가 포함됩니다.

### 4.4 식물 생성 방식

```http
POST /api/web/plants
Authorization: Bearer <accessToken>
```

일반 사용자의 직접 식물 생성은 현재 `403`으로 차단됩니다. 식물은 분양 주문을 관리자가 확인할 때 생성되며 주문의 `siteCode`를 그대로 물려받습니다. 운영 도구에서 호출하지 않는 한 이 API를 프론트에서 사용하지 마세요.

### 4.4.1 단일 식물 조회·재배 공간별 스트리밍

```http
GET /api/web/plants/:plantId
Authorization: Bearer <accessToken>
```

프론트는 장치에 직접 접근하지 않고 이 API로 식물 정보와 사용자별 `streamingUrl`을 받습니다. `HYDROPONIC`은 RDK X5 카메라/Zone, `Y_FARM`은 Pi gateway/camera/zone 할당을 사용합니다. 스트림 주소는 백엔드 프록시이며 장치 IP/인증 정보는 브라우저에 노출되지 않습니다.

```json
{
  "success": true,
  "plant": {
    "_id": "plantId",
    "name": "루꼴라",
    "type": "루꼴라",
    "siteCode": "HYDROPONIC",
    "rdkCameraId": "c110-1",
    "rdkZone": 1,
    "streamingUrl": "https://<backend-host>/api/web/plants/stream/<short-lived-ticket>"
  }
}
```

`streamingUrl`은 `<img src={streamingUrl}>`로 표시하는 식물별 MJPEG 주소입니다. RDK 티켓은 1시간, Pi 티켓은 30분 유효합니다. 브라우저는 RDK/Pi의 Tailnet 주소를 직접 호출하지 않습니다. RDK는 `rdkCameraId`·`rdkZone`, Pi는 `streamGatewayId`·`streamCameraId`·`streamZone`을 사용합니다.

정지 미리보기는 같은 서명 티켓으로 `GET /api/web/plants/preview/:ticket`을 호출합니다. 응답은 첫 프레임만 담은 `image/jpeg`이며 별도 Bearer 헤더는 없고 티켓의 사용자·식물·사이트·게이트웨이 배정을 검증합니다. 관리자 목록은 보이는 미리보기만 순차 조회하고, 라이브 스트림은 선택한 식물에 대해서만 열어 탭 이동·닫기 시 연결을 종료합니다.

사용자는 이름·품종·목표 생장일만 수정할 수 있습니다. 카메라/영역 배정은 관리자 전용 API(`/api/web/admin/plants/:plantId/camera` 또는 `/stream`)에서 수행합니다. 사용자 PATCH 예시:

```http
PATCH /api/web/plants/:plantId
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "name": "새 애칭", "growthTargetDays": 60 }
```

`name`, `type`, `growthTargetDays` 중 하나 이상을 전달해야 합니다. Y-Farm 카메라 연결은 `PATCH /api/web/admin/plants/:plantId/stream`, 급수 경로는 별도로 `PATCH /api/web/admin/plants/:plantId/irrigation`을 사용합니다.

### 4.5 내 식물 목록

```http
GET /api/web/plants
Authorization: Bearer <accessToken>
```

성공 응답: `200 OK`

```json
{
  "success": true,
  "plants": [
    {
      "_id": "plantId",
      "name": "루꼴라",
      "type": "루꼴라",
      "rdkCameraId": "c110-1",
      "rdkZone": 1,
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

### 4.5.1 식물별 급수·성장 기록 통합 조회

```http
GET /api/web/plants/with-records?recordLimit=30
Authorization: Bearer <accessToken>
```

로그인 사용자의 모든 식물을 기준으로 식물 정보, 최근 급수 이력(`waterRecords`), 성장 이벤트(`eventRecords`)를 한 번에 반환합니다. 각 기록 배열은 최신순이며 기본 30개로 제한됩니다. `recordLimit=1~100`으로 제한을 조정할 수 있습니다.

```json
{
  "success": true,
  "plants": [
    {
      "_id": "plantId",
      "name": "루꼴라",
      "type": "루꼴라",
      "rdkCameraId": "c110-1",
      "rdkZone": 1,
      "growthTargetDays": 60,
      "growthDays": 12,
      "growthPercent": 20,
      "createdAt": "...",
      "updatedAt": "...",
      "waterRecords": [
        { "_id": "waterId", "volume": 150, "createdAt": "..." }
      ],
      "eventRecords": [
        {
          "_id": "eventId",
          "title": "싹이 났어요 🌱",
          "content": "작고 귀여운 싹이 흙 위로 올라왔어요.",
          "imageUrl": null,
          "eventDate": "..."
        }
      ]
    }
  ]
}
```

### 4.6 최신 센서값 즉시 조회

```http
GET /api/web/plants/:plantId/current
Authorization: Bearer <accessToken>
```

프론트는 장치가 아니라 백엔드에 Bearer JWT로 요청합니다. 수경재배 식물은 RDK가 60초마다 `POST /api/rdk/current`로 전송한 plant별 스냅샷을 MongoDB에서 읽습니다. Y-Farm 식물은 Pi `GET /api/status`의 ESP32 최신 측정값을 요청 시 프록시합니다. Pi 센서는 베드 공용이므로 Y-Farm 응답에 `sensorScope: "shared"`가 포함되고, `moisture_soil`은 보정 백분율이 아닌 0~4095 ADC 원시값입니다. Y-Farm 센서값은 이 API에서 실시간 조회하지만 `SensorSnapshot`이나 센서 로그 컬렉션에 저장하지 않습니다. 현재 값의 실패는 Pi 미설정·접속 실패·센서 미준비·7초 초과 stale 모두 `503`으로 반환됩니다.

```ts
const { data } = await api.get(
  `/api/web/plants/${plantId}/current`,
  { headers: { Authorization: `Bearer ${accessToken}` } }
);

if (data.success) {
  const sensor = data.sensor;
  setSensors({
    temp: sensor.degree,
    humidity: sensor.moisture_air,
    moisture: sensor.moisture_soil,
    light: sensor.rux,
  });
  setLastUpdate(new Date(sensor.timestamp * 1000));
}
```

성공 응답:

```json
{
  "success": true,
  "sensor": {
    "degree": 24.5,
    "moisture_air": 45.2,
    "moisture_soil": 2900,
    "rux": 1200,
    "timestamp": 1791504000,
    "sampledAt": "2026-10-09T00:00:00.000Z"
  }
}
```

RDK 스냅샷이 아직 도착하지 않았거나 측정 시각이 180초보다 오래되면 `503`입니다. Pi 측정값이 없거나 기본 7초보다 오래되었거나 DHT 센서가 준비되지 않은 경우도 `503`입니다. `rux`는 조도 센서가 없을 때 `null`일 수 있습니다. Y-Farm 응답은 추가로 `source`, `sensorId`, `sensorScope`, `soilUnit`, `soilMillivolts`, `ageSeconds`를 포함합니다.

| 백엔드 센서 필드 | 프론트 표시 필드 예시 |
| --- | --- |
| `degree` | `temp` |
| `moisture_air` | `humidity` |
| `moisture_soil` | `moisture` |
| `rux` | `light` |

RDK는 ESP32의 `rux` 값을 우선 사용하고, ESP32가 `lux`로 보내는 경우 이를 `rux`로 변환합니다. RDK가 꺼져 있거나 백엔드가 RDK에 접근할 수 없으면 `503`입니다. Pi는 약 2초마다 ESP32 시리얼을 갱신하고, 백엔드는 요청 시 Pi `:8765`에서 최신 상태를 읽습니다. Render에서 Pi에 접근할 때는 Tailscale HTTP 프록시가 필요합니다. `timestamp`는 Unix 초 단위입니다.

관리자 센서 화면의 Y-Farm 카드도 같은 Pi 상태 API를 사용하며, 서보 최근 명령각·선택 노즐·펌프 OFF 확인 상태를 함께 표시합니다. 토양 값은 원시 ADC임을 화면에서 구분합니다. 서보를 실제로 움직이는 관리자 호출은 `PI_CONTROL_ENABLED=true` 및 `PI_SERVO_CONTROL_ENABLED=true`가 모두 필요하며, 기본값은 둘 다 비활성입니다.

```http
GET /api/web/admin/pi/status
Authorization: Bearer <adminAccessToken>

POST /api/web/admin/pi/nozzle
Authorization: Bearer <adminAccessToken>
Content-Type: application/json
{ "nozzleNo": 3 }
```

사용 가능한 사출구는 `1, 3, 4, 5, 6, 7, 8, 9`입니다. API는 Pi `/api/nozzle`에 `{ "nozzle": 3 }`을 보내며 Pi가 펌프 OFF interlock, 저장된 1번 영점 및 실제 GPIO 상태를 확인한 뒤 이동합니다. 요청이 성공해도 사용자는 관리자 화면에서 현재 `zero_saved`, `pump_ready`, 두 펌프 OFF를 확인해야 합니다. 브라우저는 Pi 주소를 직접 호출하지 않습니다. `PI_CONTROL_BASE_URL`은 제어 서버 `:8765`; 스트리밍 게이트웨이는 별도 `:8767`이며, Pi 내부 ESP32 브리지는 `127.0.0.1:8766` 전용입니다.
### 4.7 센서 평균 로그 조회

```http
GET /api/web/logs/:plantId?page=1&limit=30
Authorization: Bearer <accessToken>
```

| 쿼리 | 기본값 | 범위 |
| --- | --- | --- |
| `page` | `1` | 1 이상 |
| `limit` | `30` | 1~100 |

예시:

```ts
const { data } = await api.get(
  `/api/web/logs/${plantId}?page=1&limit=100`,
  { headers: { Authorization: `Bearer ${accessToken}` } }
);
```

응답은 `createdAt` 기준 최신순입니다.

```json
{
  "success": true,
  "logs": [
    {
      "_id": "logId",
      "plantId": "plantId",
      "degree": 25.4,
      "moisture_soil": 38.1,
      "moisture_air": 55.2,
      "rux": 480,
      "createdAt": "2026-07-25T00:00:00.000Z",
      "updatedAt": "2026-07-25T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 30,
    "total": 1008,
    "totalPages": 34
  }
}
```

`rux`는 조도 센서가 없는 RDK에서 `null`일 수 있습니다. `page`, `limit`, `recordLimit`은 양의 정수 문자열만 허용하며 0·음수·소수·문자열·최대치 초과는 `400`입니다.

### 4.8 물 주기 요청

```http
POST /api/web/control/water
Authorization: Bearer <accessToken>
Content-Type: application/json
```

```json
{
  "plantId": "plantId",
  "volume": 50
}
```

급수 요청은 Y-Farm 식물만 허용합니다. `volume`은 1~100mL의 양의 숫자이며, `Idempotency-Key` 헤더(또는 `idempotencyKey` 본문)는 필수입니다. `PI_IRRIGATION_ENABLED=true`와 `PI_IRRIGATION_ARMED=true`가 모두 아니면 `503`으로 거부합니다. 수경재배 식물은 항상 `409`로 거부합니다.

같은 사용자와 키·식물·용량으로 다시 요청하면 기존 command를 `200`으로 반환합니다. 키를 다른 요청 내용에 재사용하면 `409`입니다.

성공 응답: `201 Created`

```json
{
  "success": true,
  "command": {
    "_id": "commandId",
    "plantId": "plantId",
    "requestedBy": "사용자 ObjectId",
    "siteCode": "Y_FARM",
    "type": "WATER",
    "volume": 50,
    "status": "PENDING",
    "dispatchedAt": null,
    "completedAt": null,
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

이 요청은 펌프를 즉시 제어하지 않고 `PENDING` 명령을 생성합니다. Raspberry Pi 장치만 별도 API 키로 명령을 claim할 수 있고, 완료 보고 시 `Water` 이력이 생성됩니다. 실제 유량계가 없어 이력은 요청·추정량이며 실측값이 아닙니다.

Y-Farm 장치 요청에는 RDK 키가 아니라 `X-Irrigation-Device-Id`와 별도 `X-Pi-Irrigation-Key`를 사용합니다.

```http
GET /api/pi/irrigation/commands/claim
X-Irrigation-Device-Id: y-farm-pi-1
X-Pi-Irrigation-Key: <PI_IRRIGATION_API_KEY>
```

Claim은 가장 오래된 `PENDING` 한 건만 `DISPATCHED`로 변경합니다. DB 고유 잠금은 한 장치에서 여러 식물 명령이 동시에 실행되지 않도록 합니다. 실행 중/결과 불명 상태를 자동 재실행하지 않습니다. 재시작 시 `GET /api/pi/irrigation/commands/active`를 조회해 미해결 작업을 먼저 복구 판정해야 합니다. 불확실한 실패는 `POST /api/pi/irrigation/command/:commandId/fail`에 `{ "reason": "...", "uncertain": true }`를 보내며, 관리자 확인 전 장치 잠금을 유지합니다.

완료 보고는 아래처럼 요청량과 같은 추정량을 보내며 실측 토출량을 뜻하지 않습니다.

```http
POST /api/pi/irrigation/water
X-Irrigation-Device-Id: y-farm-pi-1
X-Pi-Irrigation-Key: <PI_IRRIGATION_API_KEY>
Content-Type: application/json

{ "plantId": "plantId", "commandId": "commandId", "volume": 50 }
```

### 4.9 성장 이벤트 타임라인

```http
POST /api/web/events
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data
```

| multipart 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `plantId` | String | 예 | 식물 ObjectId |
| `title` | String | 예 | 최대 120자 |
| `content` | String | 예 | 최대 2,000자 |
| `eventDate` | ISO 8601 String | 아니오 | 생략 시 현재 시각 |
| `image` | JPEG/PNG/WebP 파일 | 아니오 | 최대 5 MB, `EVENT_UPLOAD_DIR` 영속 디렉터리에 저장 |

프론트 요청 예시:

```ts
const formData = new FormData();
formData.append("plantId", plantId);
formData.append("title", "싹이 났어요 🌱");
formData.append("content", "작고 귀여운 싹이 흙 위로 올라왔어요.");
formData.append("eventDate", new Date().toISOString());
if (imageFile) formData.append("image", imageFile);

await api.post("/api/web/events", formData, {
  headers: { Authorization: `Bearer ${accessToken}` }
});
```

이미지를 포함한 `FormData` 요청에서는 `Content-Type`을 직접 지정하지 않습니다. 브라우저가 multipart boundary를 포함한 헤더를 자동으로 추가합니다.

성공 응답: `201 Created`

```json
{
  "success": true,
  "event": {
    "_id": "eventId",
    "plantId": "plantId",
    "userId": "사용자 ObjectId",
    "title": "싹이 났어요 🌱",
    "content": "작고 귀여운 싹이 흙 위로 올라왔어요.",
    "imageUrl": "http://localhost:5000/uploads/events/uuid.jpg",
    "eventDate": "2026-07-27T00:30:00.000Z",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

타임라인 조회:

```http
GET /api/web/events/:plantId?page=1&limit=30&order=desc
Authorization: Bearer <accessToken>
```

- `order=desc`(기본값)는 최신 이벤트부터, `order=asc`는 오래된 이벤트부터 반환합니다.
- 응답 형식은 `{ "success": true, "events": [...], "pagination": {...} }`입니다.

이벤트 삭제:

```http
DELETE /api/web/events/:eventId
Authorization: Bearer <accessToken>
```

이벤트 소유권을 확인한 뒤 DB 레코드와 이미지 파일을 함께 삭제합니다.

### 4.10 급수 이력 조회

```http
GET /api/web/water/:plantId?page=1&limit=30
Authorization: Bearer <accessToken>
```

응답은 Y-Farm Pi 또는 과거 기록의 급수 이력이며 최신순입니다. Y-Farm은 `siteCode: "Y_FARM"`, `source: "RASPBERRY_PI"`, `requestedVolume`, `measuredVolume: null`, `estimated: true`, `deviceId`를 반환합니다.

```json
{
  "success": true,
  "water": [
    {
      "_id": "waterId",
      "plantId": "plantId",
      "volume": 150,
      "commandId": "commandId",
      "createdAt": "2026-07-25T00:00:00.000Z",
      "updatedAt": "2026-07-25T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 30,
    "total": 5,
    "totalPages": 1
  }
}
```

`GET /api/web/control/water/:commandId`는 로그인 사용자 본인의 요청만 상태를 조회합니다. 상태값은 `PENDING`, `DISPATCHED`, `COMPLETED`, `FAILED`, `NEEDS_REVIEW`, `CANCELLED`입니다.

### 4.11 내 활동 카운터 조회

```http
GET /api/web/activity
Authorization: Bearer <accessToken>
```

성장 기록 작성, 실시간 센서 조회, 물 주기 요청, 수확 기록 횟수를 사용자별로 반환합니다. 최초 조회 시에도 0으로 초기화된 활동 문서가 자동으로 생성됩니다.

```json
{
  "success": true,
  "activity": {
    "growthRecordCount": 8,
    "liveStreamViewCount": 18,
    "waterCount": 10,
    "harvestCount": 2,
    "lastGrowthRecordAt": "2026-07-27T10:00:00.000Z",
    "lastLiveStreamViewAt": "2026-07-28T01:00:00.000Z",
    "lastWaterAt": "2026-07-28T00:30:00.000Z",
    "lastHarvestAt": "2026-07-27T12:00:00.000Z"
  }
}
```

카운트 반영 기준은 다음과 같습니다.

- `POST /api/web/events`: `growthRecordCount` 증가
- `GET /api/web/plants/:plantId/current`: `liveStreamViewCount` 증가
- `POST /api/web/control/water`: `waterCount` 증가
- 아래 수확 API: `harvestCount` 증가

### 4.12 수확 기록 카운트

```http
POST /api/web/activity/harvest
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "plantId": "plantId"
}
```

해당 식물이 로그인 사용자 소유일 때만 수확 카운트를 1 증가시킵니다. 성공 시 `201 Created`와 갱신된 `activity`를 반환합니다.

### 4.13 알림 생성·조회·읽음 처리

알림 생성:

```http
POST /api/web/notifications
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "급수가 완료되었어요",
  "type": "WATER",
  "content": "상추 화분의 급수 명령이 완료되었어요.",
  "notifyAt": "2026-07-28T09:00:00.000Z"
}
```

`notifyAt`을 생략하면 생성 시각이 저장됩니다. `type`은 대문자로 정규화되며, 예를 들어 `GROWTH`, `WATER`, `HARVEST`, `SENSOR`, `INFO`를 사용할 수 있습니다. 성공 시 `201 Created`와 `notification`을 반환합니다.

목록 조회:

```http
GET /api/web/notifications?page=1&limit=30&unreadOnly=true&includeSensor=false
Authorization: Bearer <accessToken>
```

`unreadOnly=true`이면 읽지 않은 알림만 반환합니다. SENSOR 알림은 기본적으로 목록과 `unreadCount`에서 제외되며, `includeSensor=true`로 요청하면 SENSOR 알림을 포함합니다. `includeSensor`와 `unreadOnly`는 각각 `true` 또는 `false`만 허용합니다. `unreadCount`는 `includeSensor` 설정에 맞춰 계산됩니다.

```json
{
  "success": true,
  "notifications": [
    {
      "_id": "notificationId",
      "notifyAt": "2026-07-28T09:00:00.000Z",
      "title": "급수가 완료되었어요",
      "type": "WATER",
      "content": "상추 화분의 급수 명령이 완료되었어요.",
      "isRead": false,
      "readAt": null,
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "unreadCount": 3,
  "pagination": { "page": 1, "limit": 30, "total": 3, "totalPages": 1 }
}
```

읽음 처리:

```http
PATCH /api/web/notifications/:notificationId/read
Authorization: Bearer <accessToken>
```

성공 시 해당 알림의 `isRead`가 `true`, `readAt`이 현재 시각으로 갱신됩니다. 다른 사용자의 알림에는 접근할 수 없습니다.

## 5. RDK X5 전용 API

아래 API는 RDK가 호출하는 경로입니다. 프론트에서 직접 호출하지 않습니다.

### 5.1 최신 센서 스냅샷 업로드

RDK는 활성 식물 할당별 최신 센서값을 60초마다 전송합니다. 같은 `plantId`는 unique 인덱스로 upsert되어 최신값 한 건만 유지합니다.

```http
POST /api/rdk/current
X-RDK-API-Key: <RDK_API_KEY>
Content-Type: application/json
```

```json
{
  "plantId": "<Plant ObjectId>",
  "degree": 24.5,
  "moisture_air": 45.2,
  "moisture_soil": 2900,
  "rux": 1200,
  "sampledAt": "2026-10-09T00:00:00.000Z"
}
```

`rux`는 조도 센서가 없으면 `null`일 수 있습니다. 과거 `sampledAt` 재전송은 최신 스냅샷을 덮어쓰지 않습니다.

### 5.2 센서 평균 로그 저장

```http
POST /api/rdk/logs
X-RDK-API-Key: <RDK_API_KEY>
Content-Type: application/json
```

```json
{
  "plantId": "plantId",
  "degree": 25.4,
  "moisture_soil": 38.1,
  "moisture_air": 55.2,
  "rux": 480
}
```

- `rux`는 생략하거나 `null`로 보낼 수 있습니다.
- 수치 필드는 유한한 숫자여야 합니다.
- 운영 환경에서는 `X-RDK-API-Key: <RDK_API_KEY>` 헤더가 필요합니다. `degree`는 -50~100, `moisture_air`는 0~100, `moisture_soil`은 0~4095, `rux`는 0~200000 범위입니다.
- 성공 시 저장된 `log`와 함께 `201`이 반환됩니다.

### 5.2 RDK 급수 API 폐기

```http
GET /api/rdk/command/:plantId
```

이전 RDK 급수 경로는 폐기되어 `410 Gone`을 반환합니다. Y-Farm 급수에 RDK X5를 사용하지 않습니다.

이전 경로는 새 명령을 dispatch하지 않으며 모든 요청에 `410 Gone`을 돌려줍니다.

### 5.3 RDK 급수 완료 보고 폐기

```http
POST /api/rdk/water
Content-Type: application/json
```

이전 RDK 완료 보고도 `410 Gone`을 반환합니다. Pi 전용 완료 경로는 `POST /api/pi/irrigation/water`이며, 수경재배 센서·카메라 API 키와 인증을 공유하지 않습니다.

## 6. RDK 게이트웨이와 실시간 센서·스트리밍 흐름

RDK X5에서는 카메라 할당/스트림 서버(`:5001`)와 ESP32 수집 프로세스가 동작합니다. RDK가 공개 백엔드로 데이터를 먼저 보내며, 프론트가 RDK로 직접 연결하지 않습니다.

| RDK 로컬 경로 | 용도 | 프론트 직접 호출 |
| --- | --- | --- |
| `POST /api/rdk/current` (백엔드) | 최신 센서값 업로드 | RDK가 인증키와 함께 호출 |
| `GET /api/availability` (`:5001`) | 카메라·Zone 가용 목록 | 아니오. 백엔드가 할당 처리 |
| `GET /api/stream/<user-token>?mode=crop|full` (`:5001`) | 배정된 영역 또는 보정된 전체 프레임 MJPEG 스트림 | 아니오. 백엔드 스트림 프록시가 호출; 생략 기본값은 `crop` |
| `GET /api/cameras/<camera_id>/raw` (`:5001`) | 보정·크롭 전 원본 JPEG 1프레임 | 아니오. 관리자 백엔드가 프록시 |
| `POST /api/rdk/pump` | 수동 펌프 ON/OFF | 아니오. RDK 명령 폴링이 처리 |

RDK 내부 동작:

1. ESP32 시리얼 값을 약 2초마다 읽고 최신값을 메모리에 보관합니다.
2. 활성 식물 카메라 할당을 따라 최신 스냅샷을 60초마다 백엔드 `POST /api/rdk/current`로 보냅니다.
3. 최근 센서 이력의 평균 로그는 10분마다 백엔드 `POST /api/rdk/logs`로 보냅니다.
4. `GET /api/stream/<user-token>`는 배정된 카메라 영상의 MJPEG를 제공합니다. `mode`는 `crop` 또는 `full`이며 생략하면 `crop`입니다. Crop은 배정 Zone만 1280×720·15 FPS로, full은 보정된 카메라 전체 프레임을 1920×1080·10 FPS로 전송합니다. 일반 사용자 티켓도 full 모드를 사용할 수 있지만, 전체 프레임에는 배정되지 않은 다른 Zone과 주변 공간이 보일 수 있으므로 프라이버시 범위를 고려해야 합니다. 백엔드는 카메라·Zone 소유권을 계속 검증하며, 허용되지 않은 mode는 `400`으로 거부합니다. 관리자 전용 원본·보정 프레임 API는 관리자 JWT로 별도 보호합니다. Render 백엔드는 Tailscale HTTP 프록시로 이 스트림을 중계합니다.

백엔드는 아래 환경변수로 RDK 주소를 알아야 합니다.

```env
RDK_STREAM_BASE_URL=http://<tailscale-rdk-ip>:5001
RDK_STREAM_ADMIN_KEY=<스트림 할당 관리자 키>
RDK_HTTP_PROXY_HOSTPORT=<render-private-tailscale-proxy-host>:1055
PUBLIC_BASE_URL=https://<render-backend-host>
RDK_API_KEY=<RDK와 백엔드가 공유하는 긴 비밀키>
PI_IRRIGATION_ENABLED=false
PI_IRRIGATION_ARMED=false
PI_IRRIGATION_DEVICE_ID=y-farm-pi-1
PI_IRRIGATION_API_KEY=<RDK_API_KEY와 다른 32자 이상 키>
PI_STREAM_ENABLED=false
PI_STREAM_GATEWAY_ID=y-farm-pi-1
PI_STREAM_BASE_URL=http://<pi-tailnet-address>:8767
PI_STREAM_HMAC_SECRET=<PI_IRRIGATION_API_KEY와 다른 32자 이상 키>
# Raspberry Pi servo/sensor control: control server port 8765; leave disabled until reachable.
PI_CONTROL_BASE_URL=http://<pi-tailnet-address>:8765
PI_CONTROL_ENABLED=false
# PI_SERVO_CONTROL_ENABLED=false
# PI_CONTROL_TIMEOUT_MS=5000
# PI_SENSOR_STALE_SECONDS=7
# Pi 전용 proxy가 있을 때만 지정; 생략하면 RDK_HTTP_PROXY_URL 또는 RDK_HTTP_PROXY_HOSTPORT를 재사용
# PI_HTTP_PROXY_URL=http://<pi-specific-proxy-host>:1055
EVENT_UPLOAD_DIR=./uploads/events
```

RDK 최신 센서값은 RDK → Render의 `POST /api/rdk/current`로 전송됩니다. 카메라 프레임은 브라우저 → Render의 단기 티켓 URL → Render 내부 Tailscale HTTP 프록시 → RDK `:5001` 순서로 흐릅니다. RDK의 `:5000` 또는 `:5001`을 인터넷에 공개하지 않습니다.

- 최신 센서: `GET /api/web/plants/:plantId/current`
- 영상 주소 및 발급 상태: `GET /api/web/plants/:plantId`의 `plant.streamingUrl` / `plant.streamingStatus` (`unassigned`, `ready`, `unavailable`)
- 물 주기: `POST /api/web/control/water`

### 6.1 관리자 카메라 작업 화면

관리자 JWT를 사용하면 RDK에 등록된 카메라 목록과 원본·보정·6×3 영역 화면을 확인할 수 있습니다. 원본은 렌즈·원근 보정 및 셀 크롭 전의 전체 디코딩 화면입니다.

```http
GET /api/web/admin/cameras
Authorization: Bearer <관리자 JWT>
```

응답:

```json
{
  "success": true,
  "cameras": [
    { "cameraId": "c110-1", "zones": [1, 2, 3], "zoneIds": [1, 2, 3, 4, 5, 6] }
  ]
}
```

`zones`는 현재 다른 식물에 할당되지 않은 번호이고 `zoneIds`는 카메라 영상의 실제 설정 영역 전체입니다. `cropHints`는 저장된 재배 배치에서 작물 ID가 지정된 셀에 한해 `{ zone, productId, productName }` 배열로 제공됩니다. 예시에서 zone 1~6만 있는 것은 응답 형식 설명용 일부 예시입니다.

### 6.1.1 실제 재배 배치

실제 재배 위치를 구독 식물/주문과 분리해 MongoDB의 `BedLayout` 단일 문서에 저장합니다. 네 카메라 각각 18셀을 좌상단부터 행 우선으로 기록하며, 관리자 화면과 RDK 기본 영상 그리드는 모두 6열×3행입니다. 편집 시 각 셀의 아코디언에서 카탈로그 작물 중 하나 또는 미지정을 고를 수 있으며, 일괄 입력도 카메라당 3행×6열로 받습니다. 카메라 번호와 API/DB ID는 동일합니다: 캠1=`c110-1`(오른쪽 위), 캠2=`c110-2`(왼쪽 위), 캠3=`c110-3`(왼쪽 아래), 캠4=`c110-4`(오른쪽 아래). 물리 위치 지도는 좌상·우상 / 좌하·우하 순서로 `2 1 / 3 4`입니다. 작물 배치 저장은 별도의 `Plant` 영상 할당을 자동 변경하지 않습니다.

```http
GET /api/web/admin/bed-layout
Authorization: Bearer <관리자 JWT>
```

응답에는 `cameras`와 읽기 전용 `products` 카탈로그가 포함됩니다. `PUT`은 네 카메라 모두에 정확히 18셀을 지정하고 `zone` 1~18 순서를 유지해야 합니다. 각 `productId`는 `src/config/catalog.js`의 ID 또는 `null`입니다. 전체 요청을 검증한 뒤 한 번에 저장하므로 잘못된 셀 하나라도 있으면 어떤 변경도 반영하지 않습니다.

```http
PUT /api/web/admin/bed-layout
Authorization: Bearer <관리자 JWT>
Content-Type: application/json
```

요청 본문 형식은 `{ "cameras": [{ "cameraId": "c110-1", "cells": [{ "zone": 1, "productId": "arugula" }, ... 18개] }, ... c110-2~c110-4도 같은 형식] }`입니다.

위 JSON은 형식을 보여주는 일부 예시입니다. 실제 PUT에서는 `c110-1`~`c110-4` 모두와 각 카메라 18셀을 전부 보내야 합니다. 저장 문서가 없을 때 GET, 또는 `DELETE /api/web/admin/bed-layout` 이후 GET은 현장 기본 72칸 식재 배치를 반환합니다. 관리자 화면의 “모든 칸 비우기”는 편집 초안을 비우며 저장 버튼을 눌러야 DB에 반영됩니다. 재배 배치 저장은 `Plant`, 주문, RDK 카메라/Zone 식물 배정을 변경하지 않습니다.

### 안전한 초기 배치 입력

검토된 전체 72셀 JSON을 준비한 뒤 백엔드에서 `npm run seed:bed-layout -- --file <layout.json>`로 검증만 실행할 수 있습니다. 기본은 MongoDB 연결·저장을 하지 않는 dry-run입니다. `--apply`는 `main-farm` 문서가 없을 때만 저장하고, 기존 문서가 있으면 중단합니다. 기존 배치를 의도적으로 교체해야 한다면 먼저 별도 백업·검토 후 `--apply --force`를 명시합니다. 입력은 `{ "cameras": [...] }` 한 필드만 허용하며 네 내부 ID 전체와 각 18개의 정렬된 셀, 카탈로그 `productId` 또는 `null`을 요구합니다. 이 도구는 `BedLayout` 외의 식물/구독/카메라 할당 데이터를 수정하지 않습니다.

```http
GET /api/web/admin/cameras/c110-1/frame/raw
GET /api/web/admin/cameras/c110-1/frame/corrected
GET /api/web/admin/cameras/c110-1/frame/grid
Authorization: Bearer <관리자 JWT>
```

성공 시 `image/jpeg` 단일 프레임을 반환합니다. 기존 `GET /api/web/admin/cameras/:cameraId/raw`도 원본 보기로 유지됩니다. 관리자 페이지는 선택한 카메라·화면 한 개만 약 1초 간격으로 갱신합니다.

```http
GET /api/web/admin/cameras/c110-1/status
Authorization: Bearer <관리자 JWT>
```

성공 응답은 `status.privacy_state`(`on`: 프라이버시 모드, `off`: 시청 가능, `error`: 제어 실패, `unconfigured`: 제어 미설정), 최근 원본 프레임 해상도 `source_width/source_height`, 출력 크기 `output_width/output_height`(항상 1280×720), 활성 프레임 레이트 `output_fps`(항상 15)를 포함합니다. 원본 해상도는 카메라 RTSP 연결 후에 채워집니다. 원본이 1280×720이 아니면 관리자 화면이 확인 경고를 표시합니다. 이 경고는 표시 전용이며 C110 원본 해상도를 직접 바꾸지는 않습니다.

```http
GET /api/web/admin/cameras/c110-1/profile
Authorization: Bearer <관리자 JWT>
```

현재 고정 송출 규격을 반환합니다. `fps`는 항상 15이고 `supportedFps`는 `[15]`입니다.

```http
PUT /api/web/admin/cameras/c110-1/profile
Authorization: Bearer <관리자 JWT>
Content-Type: application/json
{ "fps": 15 }
```

이 PUT은 15 FPS 고정 규격을 확인하는 멱등 요청입니다. 다른 값은 `400`입니다. 모든 식물 스트림은 1280×720/15 FPS로 송출됩니다. 이는 RDK→시청자 출력 규격이며 C110 원본 RTSP 해상도나 카메라 내부 FPS를 바꾸지는 않습니다.

```http
GET /api/web/admin/cameras/c110-1/calibration
Authorization: Bearer <관리자 JWT>
```

기본 18칸 모드에서 응답의 `zones`는 1~18번 셀의 `[왼쪽, 위쪽, 오른쪽, 아래쪽]` 정규화 좌표(0~1)입니다. 사용자 지정 영역을 저장하면 현재 그린 영역만 반환됩니다.

```http
PUT /api/web/admin/cameras/c110-1/calibration
Authorization: Bearer <관리자 JWT>
Content-Type: application/json
```

기본 18칸 모드에서만 GET 응답의 `zones` 전체를 복사해 수정한 다음 `{ "zones": 수정한전체좌표 }`로 보낼 수 있습니다. **1~18번을 모두** 포함해야 합니다. 서로 겹치거나 0~1 범위를 벗어난 셀은 `400`입니다. 사용자 지정 영역이 활성화된 카메라에서는 개별 셀 보정 PUT이 `409`이며 아래 영역 배치 API로 수정합니다.

#### 사용자 지정 식물 영역과 식물 매칭

관리자 페이지에서 `영역 편집 시작`을 누른 뒤 영상 **아래** 도구 영역의 삼각형 두 개를 보정 영상의 좌상단과 우하단으로 끌어 놓습니다. 빨간 사각형 **하나가 식물 영상 하나**이며 `식물 영역 추가`로 개수와 크기를 자유롭게 정할 수 있습니다(카메라당 최대 144개). 기존 6×3 자동 분할은 새 영역을 저장하기 전까지만 유지됩니다.

기본 18칸에 이미 배정된 식물이 있다면 편집 시작 시 그 칸의 번호와 위치를 먼저 가져옵니다. 기존 식물의 스트림을 유지한 채 크기를 조정하거나 새 영역을 추가할 수 있습니다. 배정된 영역을 삭제하려면 먼저 관리자 스트리밍 화면에서 해당 식물을 다른 영역으로 옮기거나 미배정해야 합니다.

```http
GET /api/web/admin/cameras/c110-1/grid-layouts
Authorization: Bearer <관리자 JWT>
```

```json
{
  "success": true,
  "cameraId": "c110-1",
  "grids": [{ "id": "grid-1", "anchors": [[0.02, 0.04], [0.48, 0.96]] }],
  "customized": true,
  "zoneCount": 1,
  "zoneIds": [1],
  "assignableZones": [1]
}
```

`zoneIds`와 `assignableZones`는 실제 응답에서 전체 번호 배열입니다. `grid-1`은 영역 1번, `grid-2`는 영역 2번이며 ID가 번호를 고정하므로 다른 영역을 추가하거나 삭제해도 기존 식물의 번호는 이동하지 않습니다.

```http
PUT /api/web/admin/cameras/c110-1/grid-layouts
Authorization: Bearer <관리자 JWT>
Content-Type: application/json

{
  "grids": [
    { "id": "grid-1", "anchors": [[0.02, 0.04], [0.48, 0.96]] },
    { "id": "grid-2", "anchors": [[0.52, 0.04], [0.98, 0.96]] }
  ]
}
```

좌표는 0~1 정규화 값입니다. 겹치는 영역, 뒤집힌/너무 작은 영역, 중복 ID는 `400`입니다. 사용 중인 식물 칸이 사라지는 변경은 `409`입니다. 저장 후 RDK의 `grid_layouts.json`에 유지되고 관리자 영역 영상, 배정 가능 칸 수, 사용자별 영상 크롭에 즉시 적용됩니다. 각 영역은 좌상단·우하단 두 점으로 정의한 직사각형입니다.

```http
PATCH /api/web/admin/plants/:plantId/camera
Authorization: Bearer <관리자 JWT>
Content-Type: application/json

{ "rdkCameraId": "c110-1", "rdkZone": 20 }
```

관리자 `스트리밍` 화면에서 식물의 카메라와 빈 칸을 선택하면 이 API가 해당 식물 소유자에게 보여줄 영역을 배정합니다. 응답 `plant`에는 수정된 `rdkCameraId`, `rdkZone`, `streamingUrl`이 포함됩니다. 다른 식물이나 사용자 배정이 점유한 칸은 `409`입니다. `{ "rdkCameraId": null, "rdkZone": null }`은 배정을 해제합니다.

#### 베드 4점 평면화

원본 영상에서 베드 모서리 4점을 잡아 직사각형으로 펼칩니다. 관리자 페이지의 `베드 평면화` 탭에서 영상 **아래** 도구 영역의 원 4개를 좌상단→우상단→우하단→좌하단 위치로 끌어 놓고 다시 조정할 수 있습니다. 좌표는 원본 화면 기준 0~1 정규화 값이며 네 점은 볼록 사각형이어야 합니다.

```http
GET /api/web/admin/cameras/c110-1/perspective
Authorization: Bearer <관리자 JWT>
```

```json
{
  "success": true,
  "cameraId": "c110-1",
  "corners": [[0, 0], [1, 0], [1, 1], [0, 1]],
  "customized": false
}
```

```http
PUT /api/web/admin/cameras/c110-1/perspective
Authorization: Bearer <관리자 JWT>
Content-Type: application/json
```

```json
{
  "corners": [[0.12, 0.16], [0.88, 0.12], [0.92, 0.86], [0.08, 0.9]]
}
```

저장 후 보정 프레임과 사용자별 식물 화면에 즉시 적용되며 RDK의 `perspective.json`에 유지됩니다. 수동 4점 설정이 활성화된 동안에는 추정 렌즈 계수와 자동 영역 검출을 섞지 않고 원본 기준 homography를 적용합니다. `DELETE /api/web/admin/cameras/:cameraId/perspective`는 수동 설정을 지우고 기존 설정 파일의 렌즈/자동 보정 경로로 복귀합니다. 평면화는 원근 투영을 보정하지만 광각 렌즈의 방사형 왜곡까지 교정하는 렌즈 캘리브레이션은 아닙니다.

RDK는 해당 카메라 영상 요청이 30초 동안 없으면 RTSP 캡처를 닫습니다. RDK의 `CAMERA_PRIVACY_COMMAND`를 설정하면 서비스 시작 시 프라이버시 모드를 켜고 시청 시작/유휴 종료에 맞춰 전환합니다. C110의 실제 전원은 유지됩니다. 제어 실패는 status API에 나타나며, RDK에 연결된 시청자만 감지합니다. 출력 영상은 `1280×720, 15 FPS`로 고정됩니다. C110 원본 RTSP 해상도는 Tapo 앱에서 별도로 설정하고 status API에서 확인해야 합니다. 출력 FPS 고정은 카메라→RDK 원본 RTSP 설정과 별개입니다.

### 6.2 분양 상품 목록과 상태 관리

프론트는 재배 공간 선택 후 `GET /api/web/catalog?siteCode=HYDROPONIC` 또는 `GET /api/web/catalog?siteCode=Y_FARM`로 목록을 가져옵니다. 상품 상태·가격·목표일은 공간별로 분리되어 저장되며, 한 공간에서 바꿔도 다른 공간의 분양/주문 조건은 바뀌지 않습니다. 기본값은 HYDROPONIC에 기존 상품을 유지하고 방울토마토(`cherry_tomato`)는 제외합니다. Y_FARM은 방울토마토만 기본 분양 진행 중이고 다른 상품은 기본 분양 금지입니다. 관리자가 각 공간의 상품 상태를 바꾸면 그 공간에서만 적용됩니다. 응답의 `products`에 없는 상품은 표시하지 않습니다. `status: "upcoming"`은 표시하되 선택·주문 버튼을 비활성화하고, `status: "blocked"`는 사용자 응답에 포함되지 않습니다. 목록 조회는 인증이 필요 없으며 캐시하지 않습니다.

```json
{ "success": true, "products": [
  { "id": "basil", "name": "바질", "price": 5000, "growthTargetDays": 60, "status": "available" },
  { "id": "bok_choy", "name": "청경채", "price": null, "growthTargetDays": null, "status": "upcoming" }
] }
```

Y-Farm 기본 목록 예시는 다음과 같습니다.

```json
{ "success": true, "products": [
  { "id": "cherry_tomato", "name": "방울토마토", "price": 6000, "growthTargetDays": 80, "status": "available" }
] }
```

관리자는 `GET /api/web/admin/catalog?siteCode=Y_FARM`처럼 재배 공간을 지정해 분양 금지 중 상품까지 조회하고, `PATCH /api/web/admin/catalog/:productId?siteCode=Y_FARM`에 `{ "status": "upcoming" }`, `{ "status": "blocked" }` 또는 `{ "status": "available", "price": 4500, "growthTargetDays": 50 }`를 보냅니다. `price`는 1~1,000,000원, `growthTargetDays`는 1~3,650일 정수이며, 이미 설정한 값은 생략하면 유지됩니다. 가격과 목표일이 없는 신규 상품은 분양 진행 중으로 바꿀 수 없습니다(`409`). 청경채·얼갈이 배추의 상세 정보와 이미지는 아직 준비 중입니다. 사용자 주문·쿠폰 검증 API도 선택한 공간에서 분양 예정/금지 상품은 `409`로 거부합니다.

### 6.3 관리자 분양 주문의 노드 연결

관리자 페이지의 `분양 주문`에서 `입금 확인`을 누르면 주문 확인 모달이 열리고, 가용 노드인 카메라 ID와 영역 번호를 고를 수 있습니다. `GET /api/web/admin/cameras`가 RDK 기준 미배정 영역을 반환하고, UI는 `GET /api/web/admin/plants`의 DB 점유 현황과 대조해 이미 연결된 노드를 제외합니다.

확정 버튼을 누르면 먼저 식물을 주문에 멱등하게 연결한 뒤, 노드를 골랐을 경우 응답의 `plant._id`로 배정 API를 호출합니다.

```http
POST /api/web/admin/orders/:orderId/confirm
Authorization: Bearer <관리자 JWT>
```

```http
PATCH /api/web/admin/plants/:plantId/camera
Authorization: Bearer <관리자 JWT>
Content-Type: application/json

{ "rdkCameraId": "c110-1", "rdkZone": 3 }
```

노드 연결을 건너뛰거나 아직 빈 영역이 없으면 주문은 미배정 상태로 확정됩니다. 주문 목록은 해당 식물의 `rdkCameraId`·`rdkZone`을 보여주며, `노드 연결` 버튼으로 나중에 다시 배정할 수 있습니다. 노드가 동시 작업 등으로 선점된 경우 API는 `409`를 반환하고 UI에서 목록을 다시 불러와 다른 노드를 선택할 수 있습니다.

## 7. 데모 데이터

`npm run seed:demo`로 프론트 테스트용 데이터를 생성할 수 있습니다. 실행을 반복하면 전용 데모 계정의 네 식물과 관련 기록을 새로 생성합니다. 실제 식재가 확인되지 않은 데모 식물에는 카메라·Zone을 임의로 배정하지 않습니다.

| 항목 | 값 |
| --- | --- |
| 이메일 | `demo@smartfarm.local` |
| 비밀번호 | `demo1234!` |
| 식물 | 상추·토마토·딸기·바질 |
| 스트리밍 설정 | 미배정 (`rdkCameraId`, `rdkZone` 모두 `null`); 현장 확인 후 관리자 연결 |
| 센서 로그 | 식물별 최근 7일, 10분 간격 |
| 급수 데이터 | 식물별 완료된 급수 명령·이력 5건 |
| 성장 이벤트 | 식물별 성장 타임라인 4건 |
| 사용자 활동 | 성장·실시간 조회·급수·수확 누적 카운터 1건 |
| 알림 | 성장·급수·수확·센서 관련 알림 4건 |

데모 로그인 후 예시:

```ts
const login = await api.post("/api/web/users/login", {
  email: "demo@smartfarm.local",
  pwd: "demo1234!",
});

const accessToken = login.data.accessToken;
const headers = { Authorization: `Bearer ${accessToken}` };

const lettuceLogs = await api.get(
  "/api/web/logs/6a63a5195dca549788050772?page=1&limit=30",
  { headers }
);
```

## 8. 프론트 데이터 흐름 요약

```text
로그인/회원가입
  → accessToken 수신
  ├─ GET /api/web/plants/with-records       (대시보드용 식물·급수·성장 기록 통합 조회)
  └─ GET /api/web/plants                    (개별 화면용 식물 목록)
       → plantId 선택
       ├─ GET /api/web/plants/:plantId          (식물 정보·스트리밍 URL)
       ├─ GET /api/web/plants/:plantId/current  (실시간 RDK 최신값)
       ├─ GET /api/web/logs/:plantId             (10분 평균 로그/차트)
       ├─ GET /api/web/events/:plantId           (성장 타임라인)
       ├─ GET /api/web/water/:plantId            (급수 이력)
       ├─ GET /api/web/activity                  (내 활동 카운터)
       ├─ GET /api/web/notifications             (알림/미읽음 배지)
       ├─ POST /api/web/activity/harvest         (수확 카운트)
       └─ (Y-Farm만) POST /api/web/control/water (Idempotency-Key 필수)
            → Raspberry Pi 전용 인증으로 GET /api/pi/irrigation/commands/claim
            → POST /api/pi/irrigation/water 또는 /command/:id/fail
            → GET /api/web/control/water/:commandId 및 /api/web/water/:plantId
```
