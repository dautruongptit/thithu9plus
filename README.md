# thithu9plus (LuyenThi24)

Nền tảng thi thử / ôn thi đại học. Monorepo:

| Thư mục | Nội dung |
|---|---|
| `api/` | Backend microservices — Java 17 + Spring Boot 4 + Maven (multi-module) |
| `web/` | Frontend — React 19 + Vite + Tailwind v4 |
| `infrastructure/` | Gateway nginx, init DB |
| `documentation/` | Tài liệu kiến trúc / kế hoạch |
| `mobile/`, `design/` | (chưa dùng) |

## Kiến trúc

- **Microservices, database-per-service** trên **một MySQL 8**. Gateway **nginx** là điểm vào duy nhất.
- Service gọi nhau bằng **tên container** trên mạng `thithu9plus-net`; API nội bộ `/internal/*` cần header `x-internal-token`.

| Service | Cổng nội bộ | DB | Vai trò |
|---|---|---|---|
| auth-service | 8701 | auth_db | Đăng nhập, JWT (HS256) + refresh token |
| question-service | 8702 | question_db | Ngân hàng câu hỏi + bốc ngẫu nhiên nội bộ |
| exam-service | 8703 | exam_db | Tạo đề, phòng thi, chấm điểm, auto-expire |
| support-service | 8704 | support_db | Báo lỗi câu hỏi + upload ảnh |
| document-service | 8705 | document_db | Kho tài liệu PDF |
| school-service | 8706 | school_db | Tra cứu & so sánh trường |
| gateway (nginx) | 8700 (host) | — | Điểm vào `/api/*` + web tĩnh |
| web (nginx) | 8080 | — | SPA React |

## Triển khai trên server Ubuntu

> Yêu cầu: Docker Engine + Docker Compose plugin. **Không build trên Windows** — build & chạy trên Ubuntu.

```bash
git clone <repo> && cd thithu9plus
cp .env.example .env         # sửa DB_ROOT_PASSWORD, JWT_SECRET (>=32), INTERNAL_TOKEN (>=32)
docker compose build
docker compose up -d
docker compose ps
```

- Mở qua gateway: `http://127.0.0.1:8700` (đặt reverse proxy / Cloudflare Tunnel phía trước để ra Internet).
- Flyway tự tạo bảng khi service khởi động (DB đã được tạo sẵn bởi `infrastructure/database/init`).
- Log: `docker compose logs -f <service>`.

## Build/test backend (CI hoặc local có Maven)

```bash
cd api
mvn clean verify      # compile + unit test tất cả module
```

## Còn lại (chưa làm)

- Nạp dữ liệu: ~2100 câu hỏi (question), dữ liệu trường từ nguồn chính thống (school).
- Nối Frontend các menu vào API thật (hiện `web/` còn dùng dữ liệu mock).
- Observability (Prometheus/Grafana/Loki), CI/CD `deploy-server.sh`, tài khoản DB riêng theo service (hiện dùng root nội bộ).
- Trợ lý AI (support) — cần cấu hình Ollama/Gemini.

Chi tiết kế hoạch: `documentation/architecture/deployment-plan.md`.

<!-- ci verified: 2026-12-24 -->

<!-- deploy telegram test: 1635 -->
