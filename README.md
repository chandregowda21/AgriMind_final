# 🌿 AgriMind — Java Full Stack (Spring Boot 3 + MySQL 8)

Smart Agriculture Management Platform.
**Frontend:** HTML5 · CSS3 · Vanilla JavaScript (ES6) · Fetch API — zero frameworks, zero npm
**Backend:** Java 17 · Spring Boot 3.3 · Spring MVC · Spring Data JPA · Spring Security · JWT · Maven
**Database:** MySQL 8 only

---

## How to run

### 1. Prerequisites
- Java 17+ (`java -version`)
- Maven 3.8+ (`mvn -version`)
- MySQL 8 running on `localhost:3306` (user `root`, password `root@123` preconfigured)

### 2. Start the backend (serves the frontend too)
```bash
cd backend
mvn spring-boot:run
```
Open **http://localhost:3000** — done. The database `agrimind` and all tables are
created automatically, and demo data is seeded on first run.

| Role   | Email               | Password        | Lands on         |
|--------|---------------------|-----------------|------------------|
| ADMIN  | admin@agrimind.com  | AgriAdmin#2026  | `/admin.html`    |
| FARMER | ramesh@example.com  | AgriFarm#2026   | `/dashboard.html`|

### 3. (Optional) Serve the frontend separately
The `frontend/` folder is fully standalone. Serve it with any static server
(e.g. `python3 -m http.server 8080` inside `frontend/`), then edit
`frontend/js/config.js`:
```js
var API_BASE = "http://localhost:3000";
```
CORS is already configured on the backend to allow this.

### 4. Production JAR
```bash
mvn clean package
java -jar target/agrimind-1.0.0.jar
```

---

## Project structure
```
frontend/                      pure HTML/CSS/JS (also copied into backend static)
├── index.html                 landing page
├── login.html                 sign in (JWT via Fetch API)
├── register.html              farmer registration
├── dashboard.html             farmer portal (crops, soil, disease, marketplace)
├── admin.html                 admin portal (stats + Chart.js CDN, users, views)
├── css/style.css              single hand-written stylesheet, responsive
├── js/config.js               API_BASE configuration
├── js/app.js                  auth/session/toast/fetch helpers
├── js/dashboard.js            farmer page logic
└── js/admin.js                admin page logic

backend/
├── pom.xml                    Maven (Spring Boot 3.3, Java 17, MySQL, JJWT, Lombok)
├── mysql-schema.sql           reference schema
└── src/main/
    ├── java/com/agrimind/
    │   ├── AgriMindApplication.java
    │   ├── config/            SecurityConfig · WebConfig · DataSeeder
    │   ├── controller/        Auth · Crop · Soil · Disease · Marketplace · Dashboard · Admin · Me
    │   ├── dto/               RegisterRequest · LoginRequest · AuthResponse · UserDto ·
    │   │                      CropRequest · SoilReportRequest · ProductRequest
    │   ├── entity/            User · Farmer · Crop · SoilReport · DiseasePrediction · MarketplaceProduct
    │   ├── exception/         ApiException · GlobalExceptionHandler
    │   ├── repository/        Spring Data JPA repositories (6)
    │   ├── security/          JwtUtil · JwtAuthFilter
    │   └── service/           AuthService
    └── resources/
        ├── application.properties
        └── static/            the frontend (served at /)
```

## REST API
| Method | Endpoint             | Access | Body (JSON)                                        |
|--------|----------------------|--------|----------------------------------------------------|
| POST   | /api/auth/register   | Public | name, email, password, landArea, village, district, state |
| POST   | /api/auth/login      | Public | email, password → `{message, token, user}`         |
| POST   | /api/auth/logout     | Public | —                                                  |
| GET    | /api/health          | Public | —                                                  |
| GET    | /api/me              | JWT    | — → `{user}`                                       |
| GET    | /api/dashboard/stats | JWT    | — → role-aware counters + recentCrops              |
| GET    | /api/crops           | JWT    | — → `{crops}` (own for farmer, all for admin)      |
| POST   | /api/crops           | FARMER | name*, season, variety, growthDuration, expectedYield |
| DELETE | /api/crops/{id}      | JWT    | ownership enforced for farmers                     |
| GET    | /api/soil            | JWT    | — → `{reports}`                                    |
| POST   | /api/soil            | FARMER | ph*, nitrogen*, potassium*, phosphorus*, moisture* → report + recommendation |
| GET    | /api/disease         | JWT    | — → `{history}`                                    |
| POST   | /api/disease         | FARMER | fileName → `{prediction}` (saved)                  |
| GET    | /api/marketplace     | JWT    | — → `{products}`                                   |
| POST   | /api/marketplace     | FARMER | productName*, price*, quantity*, unit, contactDetails |
| GET    | /api/admin/users     | ADMIN  | — → `{users}` with farmer profile joined           |

All requests are validated via Bean Validation on DTOs; errors return
`{"error": "message"}` with proper HTTP status codes (400/401/403/404/500).

## Security
- BCrypt password hashing · JWT HS256 (24 h) via `Authorization: Bearer`
- Stateless sessions · CSRF disabled (JWT) · CORS enabled
- `/api/admin/**` → ROLE_ADMIN · registration can never create an ADMIN
- Ownership checks · DTOs everywhere (entities never expose password hash)
- Global exception handler — no stack traces leak
