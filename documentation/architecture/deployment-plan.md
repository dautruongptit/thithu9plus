# Kế hoạch triển khai & Deploy Docker — thithu9plus (LuyenThi24)

> **Trạng thái:** BẢN KẾ HOẠCH (chưa code). Ngày: 2026-12-24.
> **Nguồn:** file bàn giao QuizApp 2026-12-24 + phạm vi đã chốt với chủ dự án.

---

## 0. Bối cảnh & phạm vi

- Sản phẩm thật hiện mang tên **QuizApp** (repo `dautruongptit/quiz-app`), dự kiến **đổi tên → `thithu9plus`** (giữ package Java `vn.quizapp`).
- **QUYẾT ĐỊNH 2026-12-24: dự án MỚI HOÀN TOÀN** — dựng backend từ đầu trong `api/` (không refactor repo `quiz-app` cũ). ⇒ ràng buộc 2-session / chờ / server-only / không-build-Windows **KHÔNG áp dụng**. Build & test local.
- **Phạm vi service đã chốt: 6 service** = 4 lõi (auth, question, exam, support) + 2 thêm sau (document, school). ❌ Bỏ `schedule` (Lịch học) và `subscription` (chưa cần). ⏸️ Hoãn `qa`.
- Backend root = **`api/`**, package = **`vn.thithu9plus`**, Java 17 + Spring Boot 4.x. Toolchain local: Java 17 ✅ Maven ✅ **Docker ❌ chưa cài**.
- **Tiến độ:** Phase 0 (parent POM + module `common`) đã compile + install xong.

---

## 1. Công nghệ sử dụng trong dự án

### 1.1 Backend
| Hạng mục | Công nghệ |
|---|---|
| Ngôn ngữ / Framework | **Java 17**, **Spring Boot 4.x** |
| Build | **Maven** (parent POM + module `common` dùng chung) |
| Web layer | `spring-boot-starter-webmvc` (REST) |
| Truy cập DB | **JdbcClient** (question/exam/support + service mới); **Spring Data JPA** (auth) |
| Bảo mật | **Spring Security** + BCrypt; **JWT HS256** (`jjwt`), cookie `auth_token` HttpOnly; refresh token xoay vòng |
| Migration | **Flyway** + `flyway-mysql` (`baseline-on-migrate=true`, baseline V1; chỉ thêm `V2__`,`V3__`) |
| Driver | `mysql-connector-j` |
| Giám sát | `spring-boot-starter-actuator` + `micrometer-registry-prometheus` |
| Xuất file | `poi-ooxml` (xuất Word phía server nếu cần) |
| Test | `spring-boot-starter-test` |

### 1.2 Frontend (`apps/web-react` trên repo thật)
React 19 · **Vite** · **Tailwind CSS v4** · `react-router` 7 · **SWR** · **Zustand** · **KaTeX** (`react-latex-next`) · `docx` + `file-saver` (xuất Word) · `react-hot-toast` · `lucide-react` · `recharts` · `xlsx` · `zod` · `react-hook-form` · `next-themes`.
Build tĩnh → phục vụ qua **nginx unprivileged** sau gateway; gọi API same-origin `fetch('/api/...')`; wrapper `apiClient.ts` tự refresh khi 401.

### 1.3 Dữ liệu
**MySQL 8.0** — một container, **database-per-service** (mỗi service 1 DB riêng, không share bảng/entity). Cấu hình động (vd config đề thi) lưu **cột JSON**.

### 1.4 Gateway & mạng
- **API Gateway = nginx** — điểm vào duy nhất `127.0.0.1:8700` → cổng 80 trong container; route `/api/*` tới service, còn lại trả web tĩnh.
- **Một mạng Docker bridge** (service gọi nhau bằng **tên container**); mọi cổng service bind `127.0.0.1`.
- Service↔service: **REST + header `x-internal-token`** (≥32 ký tự).

### 1.5 Quan sát (Observability)
**Prometheus** (metrics) · **Grafana** (dashboard) · **Loki + Alloy** (log). Mỗi service expose `/actuator/health`, `/actuator/prometheus`.

### 1.6 Đóng gói & CI/CD
- **Docker + Docker Compose**; Dockerfile **đa tầng** (build → image gọn), chạy **user thường (non-root)**; dữ liệu ở **named volume** (mysql, uploads).
- **GitHub Actions** + **self-hosted runner `zbook`**: `check-web` (`tsc` + `vite build`), `check-java` (`mvn verify` matrix), `deploy` (`scripts/deploy-server.sh`).
- Server **ZBook** qua **Tailscale**.

---

## 2. Danh sách server/service cần triển khai

### 2.1 Thành phần nền tảng (container, không phải service nghiệp vụ)
| Container | Vai trò |
|---|---|
| `thithu9plus-mysql` | MySQL 8.0, database-per-service, 1 named volume |
| `thithu9plus-gateway` | nginx — điểm vào `127.0.0.1:8700` |
| `thithu9plus-web` | nginx unprivileged phục vụ web build tĩnh |
| `thithu9plus-prometheus` / `-grafana` / `-loki` / `-alloy` | Observability |

### 2.2 Service nghiệp vụ
| # | Service | DB | Chức năng | Trạng thái |
|---|---|---|---|---|
| 1 | **auth-service** | `auth_db` | Đăng ký/đăng nhập, JWT, refresh token (JPA + Security) | ✅ Có |
| 2 | **question-service** | `question_db` | Ngân hàng câu hỏi (3 môn · 22 chủ đề · ~2.100 câu) | ✅ Có |
| 3 | **exam-service** | `exam_db` | Tạo đề, phiên thi, chấm điểm (menu Thi thử Online) | ✅ Có |
| 4 | **support-service** | `support_db` | Báo lỗi câu hỏi, upload ảnh, trợ lý AI | ✅ Có |
| 5 | **document-service** | `document_db` | Kho tài liệu PDF (lưu file ở volume) | 🆕 Thêm |
| 6 | **school-service** | `school_db` | Tra cứu & So sánh trường | 🆕 Thêm |
| 7 | **subscription-service** | `subscription_db` | Gói thành viên + thanh toán (làm **cuối**) | 🆕 Thêm |

> Không tách `user-service` (user nằm trong auth); chưa cần `notification-service`.

---

## 3. Sơ đồ triển khai Docker

```
                 Internet / Tailscale
                         │
                 127.0.0.1:8700
                         │
             ┌───────────▼────────────┐
             │  thithu9plus-gateway    │  (nginx)
             │  /api/* → service       │
             │  /*     → web tĩnh      │
             └───┬───────────────┬─────┘
                 │               │
        ┌────────▼───┐     ┌─────▼──────┐
        │ web (nginx)│     │  services   │  (bind 127.0.0.1, gọi nhau qua tên container)
        └────────────┘     │ auth 8701   │
                           │ question 8702│
                           │ exam 8703    │   ── x-internal-token ──►  question/exam...
                           │ support 8704 │
                           │ document 8705│
                           │ school 8706  │
                           │ subscription 8707
                           └──────┬───────┘
                                  │ JDBC
                        ┌─────────▼──────────┐
                        │ thithu9plus-mysql   │  auth_db · question_db · exam_db ·
                        │ (1 container,       │  support_db · document_db · school_db ·
                        │  volume mysql_data) │  subscription_db
                        └─────────────────────┘

   Observability: prometheus ← /actuator/prometheus ← mỗi service ; grafana ; loki+alloy ← logs
   Mạng: 1 bridge  thithu9plus-net   (QuizApp dùng MySQL RIÊNG, KHÔNG dùng shared-db-network)
   Volumes: thithu9plus_mysql_data , thithu9plus_uploads
```

*(Port nội bộ 87xx là đề xuất — chốt sau; tất cả bind `127.0.0.1`.)*

---

## 4. Các file hạ tầng cần tạo (khi bắt tay làm)

```
<repo>/
├── docker-compose.yml                 # mysql, gateway, web, 7 service, observability
├── .env / .env.example                # biến môi trường (mục 5)
├── gateway/
│   └── nginx.conf                     # route /api/* theo prefix tới từng service
├── apps/web-react/
│   ├── Dockerfile                     # node build → nginx unprivileged
│   └── nginx/default.conf             # allowlist regex route SPA
├── services/<name>-service/
│   ├── Dockerfile                     # maven build → JRE slim, non-root, healthcheck
│   ├── src/main/resources/application-{dev,prod}.yml
│   └── src/main/resources/db/migration/V1__*.sql
├── infrastructure/
│   ├── prometheus/prometheus.yml
│   ├── grafana/ (dashboards, datasources)
│   └── loki/ , alloy/
├── scripts/
│   └── deploy-server.sh               # build changed, backup DB, health-check, rollback
└── .github/workflows/ci.yml           # check-web, check-java, deploy
```

> Prototype local chỉ cần `web/Dockerfile` + `web/nginx` khi muốn chạy thử FE; backend/hạ tầng dựng ở repo thật.

---

## 5. Quy ước tên & cổng (.env)

Theo chuẩn naming Docker (PP = mã dự án, cổng `[PP]00`). Gateway hiện ở **8700** → **PROJECT_CODE = 87** (còn trống trong bảng cấp phát: 81 CoupleStory, 82 Noted, 83 TripPhoto, 84 Nino, 85 NimoKids, 88 Demo, 89 System).

```env
PROJECT_NAME=thithu9plus
PROJECT_CODE=87
GATEWAY_PORT=8700              # [PP]00, bind 127.0.0.1

# Database-per-service (MySQL riêng của thithu9plus)
DB_HOST=thithu9plus-mysql
DB_USER=<giữ nguyên>
DB_PASSWORD=<giữ nguyên>
DB_AUTH=auth_db
DB_QUESTION=question_db
DB_EXAM=exam_db
DB_SUPPORT=support_db
DB_DOCUMENT=document_db
DB_SCHOOL=school_db
DB_SUBSCRIPTION=subscription_db

INTERNAL_TOKEN=<≥32 ký tự>
JWT_SECRET=<giữ nguyên>        # HS256
SPRING_PROFILES_ACTIVE=prod
# REDIS_DB=7                   # dành sẵn (hiện QuizApp CHƯA dùng Redis)
```

| Thành phần | Pattern | Ví dụ |
|---|---|---|
| Container | `thithu9plus-<component>` | `thithu9plus-auth` |
| Image | `thithu9plus-<component>:latest` | `thithu9plus-exam:latest` |
| Network | `thithu9plus-net` | — |
| Database | `<domain>_db` | `exam_db` |

---

## 6. Chiến lược Dockerfile

- **Java service (đa tầng):** stage 1 `maven:*-eclipse-temurin-17` build `.jar`; stage 2 `eclipse-temurin:17-jre` chạy; `USER appuser` (non-root); `HEALTHCHECK` gọi `/actuator/health`; chỉ copy `.jar` + config.
- **Web (đa tầng):** stage 1 `node` → `pnpm build`; stage 2 `nginxinc/nginx-unprivileged` phục vụ `dist/`.
- **Gateway:** `nginx` + `gateway/nginx.conf`.
- Tất cả: image gọn, không chứa toolchain build; cổng bind `127.0.0.1`.

---

## 7. CI/CD & quy trình deploy

**GitHub Actions (push `main`):**
1. `check-web` — `tsc` + `vite build`.
2. `check-java` — `mvn verify` (matrix theo service).
3. `deploy` (self-hosted `zbook`) — chạy `scripts/deploy-server.sh`.

**`deploy-server.sh` (giữ nguyên hành vi bàn giao):**
- Chỉ build lại **service có thay đổi**.
- **Sao lưu DB trước khi đổi schema**.
- Health-check; **tự rollback** nếu lỗi.
- Kiểm tra dung lượng `df -h /`; khóa chống chạy trùng.
- Migration lỗi → sau rollback `clear_failed_migrations()` xóa dòng `flyway_schema_history WHERE success=0`.

**Quy tắc schema:** Flyway add-only; đổi bảng **"thêm trước – xóa sau"** (rollback code không rollback dữ liệu).

---

## 8. Trình tự triển khai (phased)

| Phase | Nội dung |
|---|---|
| **0. Nền tảng** | mysql + mạng + volumes + gateway + observability (Prometheus/Grafana/Loki/Alloy) |
| **1. Lõi hiện có** | auth → question → exam → support + web (đã chạy — chỉ bảo trì/đổi tên) |
| **2a. document-service** | Kho tài liệu PDF (pilot service mới) |
| **2b. school-service** | Tra cứu & So sánh trường (cần nguồn dữ liệu trường/điểm chuẩn) |
| **2c. subscription-service** | Gói thành viên + thanh toán (**cuối cùng**, nhạy cảm) |

Mỗi service: `mvn verify` xanh + chạy thử API thật → mới deploy; thêm route `/api/<svc>/*` vào gateway + regex SPA vào nginx web.

---

## 9. Ràng buộc & lưu ý vận hành (bắt buộc)

- **ZBook chỉ nhận code qua CI/CD** — không build/chạy trên Windows, không sửa trực tiếp trên server.
- **2 session song song / 1 nhánh `main`** — báo nhau trước khi commit/push/sửa file dùng chung; không revert thay đổi session kia (`docker-compose.yml`, `services/exam-service/*.java`). Hiện **đang chờ, chưa push**.
- Giữ nguyên **API/JSON/cookie/JWT/schema** — chỉ refactor cấu trúc & hạ tầng.
- Trên ZBook: **giữ container/image voicestudio**; **không bao giờ** `docker system prune -a` hay prune `--volumes`; kiểm tra `df -h /` trước build.
- **CRLF:** đóng gói build trên Linux dùng `git -c core.autocrlf=false archive`.
- **Thanh toán** để sau cùng; không tạo token đăng nhập thao tác production thay người dùng.

---

## 10. Điểm cần chủ dự án chốt

1. **PROJECT_CODE = 87** (gateway 8700) — đồng ý? Cập nhật vào bảng cấp phát `architecture-rules.md`.
2. **Bản đồ cổng nội bộ 87xx** cho 7 service — chốt con số cụ thể?
3. **school-service:** nguồn dữ liệu trường/điểm chuẩn lấy từ đâu (seed JSON/crawl/nhập tay)?
4. **subscription-service:** cổng thanh toán nào (VNPay/Momo), dùng sandbox trước?
5. **Thời điểm bắt tay:** vẫn chờ session K8s xong Phase 3 rồi mới triển khai?
