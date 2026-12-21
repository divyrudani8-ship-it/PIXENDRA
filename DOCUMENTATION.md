# PIXSENDRA — Complete Technical & Product Documentation

**PIXSENDRA** is an AI-powered event photography and smart photo-sharing platform inspired by Kwikpic. It connects **Customers / Guests**, **Photographer Studios**, and **Platform Super Admins** with a real **OpenCV YuNet + SFace (`128-D`)** facial recognition microservice, **PostgreSQL + `pgvector`** biometric similarity search, **Row Level Security (RLS)**, private HMAC-signed media delivery, transactional storage/upload quotas, **Google OAuth 2.0**, and **Razorpay** server-verified payments.

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Technology Stack](#2-technology-stack)
3. [Repository Structure](#3-repository-structure)
4. [Application Portals & Frontend Routes](#4-application-portals--frontend-routes)
5. [REST API Reference](#5-rest-api-reference)
6. [AI Facial Recognition Pipeline (`ai-service/`)](#6-ai-facial-recognition-pipeline-ai-service)
7. [Database Schema & Row Level Security](#7-database-schema--row-level-security)
8. [Storage, Media Processing & Plan Quotas](#8-storage-media-processing--plan-quotas)
9. [Authentication, Security & Biometric Privacy](#9-authentication-security--biometric-privacy)
10. [Payments & Monetization (Razorpay)](#10-payments--monetization-razorpay)
11. [Installation & Local Setup](#11-installation--local-setup)
12. [Environment Variables Reference](#12-environment-variables-reference)
13. [Testing & Verification](#13-testing--verification)
14. [Deployment & Live Sharing](#14-deployment--live-sharing)

---

## 1. System Architecture

PIXSENDRA uses a modular full-stack architecture separating public/authenticated web routes, database RLS enforcement, private binary storage, payment verification, and CPU-bound computer vision inference:

```mermaid
flowchart LR
  Browser["Customer / Photographer / Admin Browser"] --> NextUI["Next.js 15 App Router (React 19 + TypeScript + Tailwind CSS)"]
  NextUI -->|"REST APIs / Session Cookies"| NextAPI["Next.js Backend API (/api/*)"]
  NextAPI -->|"RLS Context + SQL + pgvector"| Postgres["PostgreSQL 16+ / 18 + pgvector"]
  NextAPI -->|"Private Signed Read/Write"| Storage["Storage Adapter (Local Vault / Supabase Storage / S3)"]
  NextAPI -->|"X-AI-Key + Multipart Image"| AIService["Python FastAPI AI Service (:8001 — YuNet + SFace)"]
  AIService -->|"Read/Write 128-D Vectors (<=>)"| Postgres
  NextAPI -->|"Orders & HMAC Verification"| Razorpay["Razorpay Payments API"]
```

### Core Face-Scan & Auto-Matching Workflow

```mermaid
sequenceDiagram
  actor Guest as Customer / Guest
  actor Studio as Photographer
  participant Web as Next.js API
  participant AI as FastAPI AI (:8001)
  participant DB as PostgreSQL + pgvector

  Guest->>Web: POST /api/ai/analyze-face (Camera / Upload)
  Web->>AI: POST /detect-faces
  AI-->>Web: Faces detected, confidence, bbox
  Web->>DB: Save scan record in public.face_scans
  Guest->>Web: POST /api/ai/face-profiles (Biometric Consent)
  Web->>AI: POST /enroll-selfie
  AI->>DB: Store 128-D embedding in public.face_embeddings & match photos
  Studio->>Web: POST /api/photos/upload (or /api/events/[id]/scan-faces)
  Web->>AI: POST /process-photo
  AI->>DB: Index all detected faces + create photo_matches + notify matched users
```

---

## 2. Technology Stack

### Web Frontend & Backend (`package.json`)
- **Framework:** Next.js `15.1.6` (App Router, SSR + REST API Route Handlers)
- **UI:** React `19.0.0`, TypeScript `^5.7.2`, Tailwind CSS `^3.4.17`, `lucide-react` `^0.468.0`
- **Validation:** `zod` `^3.24.1`
- **Database Driver:** `pg` `^8.13.1` (direct pooled SQL + RLS transaction wrappers)
- **Media & Utilities:** `sharp` `^0.33.5` (resize, compression, watermarking, metadata), `jszip` `^3.10.1` (bulk ZIP downloads), `qrcode` `^1.5.4`
- **Cloud Storage SDKs:** `@supabase/supabase-js` `^2.47.10`, `@aws-sdk/client-s3` `^3.709.0`, `@aws-sdk/s3-request-presigner` `^3.709.0`

### AI Microservice (`ai-service/requirements.txt`)
- **Server:** Python, FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic `>=2.9.0`
- **Computer Vision:** OpenCV Headless (`opencv-python-headless >=4.10.0`), NumPy `>=1.26.0`, Pillow `>=10.4.0`
- **Models (Apache-2.0 OpenCV Zoo):**
  - Face Detection: `face_detection_yunet_2023mar.onnx` (YuNet)
  - Face Recognition (`128-D` Embeddings): `face_recognition_sface_2021dec.onnx` (SFace)
- **Vector Client:** `psycopg[binary] >=3.2.4`, `pgvector >=0.3.6`

### Database
- **PostgreSQL 16+ / 18** with `pgcrypto` and `vector` (`pgvector`) extensions + HNSW cosine index

---

## 3. Repository Structure

```text
pixsendra/
├── DOCUMENTATION.md                    # Master documentation file (this document)
├── README.md                           # Quick start & project summary
├── PROJECT_PLAN.md                     # Architectural overview & phase checklist
├── .env.example                        # Environment variable template (no secrets)
├── package.json                        # Scripts & Node/Next.js dependencies
├── next.config.ts                      # Next.js configuration
├── tailwind.config.ts                  # Tailwind CSS setup (light + dark class mode)
├── tsconfig.json
├── public/
│   └── brand/                          # PIXSENDRA transparent dark/light logos & marks
├── scripts/
│   ├── migrate.mjs                     # Runs database/migrations/*.sql sequentially
│   └── seed.mjs                        # Seeds plans, gallery themes, settings & demo users
├── database/
│   ├── migrations/
│   │   ├── 001_extensions_and_core.sql
│   │   ├── 002_events_groups_media.sql
│   │   ├── 003_ai_biometrics_pgvector.sql
│   │   ├── 004_engagement_monetization_admin.sql
│   │   ├── 005_rls_policies.sql
│   │   └── 006_face_scans.sql
│   └── seed.sql
├── ai-service/                         # Python FastAPI facial recognition service
│   ├── requirements.txt
│   ├── models/                         # Downloaded YuNet & SFace ONNX weights (gitignored)
│   ├── app/
│   │   ├── main.py                     # /health, /detect-faces, /enroll-selfie, /process-photo, /search-selfie
│   │   ├── face_engine.py              # OpenCV YuNet + SFace inference engine
│   │   ├── db.py                       # pgvector storage & cosine similarity matching
│   │   ├── config.py                   # AI service config & thresholds
│   │   └── models_downloader.py        # Automatic OpenCV Zoo ONNX downloader
│   └── tests/test_face_engine.py
├── src/
│   ├── types/index.ts                  # Shared TypeScript domain interfaces
│   ├── components/
│   │   ├── AppShell.tsx                # Role-aware sidebar/mobile navigation shell
│   │   ├── BrandLogo.tsx               # Theme-aware PIXSENDRA logo lockup & badge mark
│   │   ├── FlipbookViewer.tsx          # Interactive digital flipbook viewer
│   │   ├── GoogleSignInButton.tsx      # Google OAuth 2.0 trigger & status check
│   │   ├── PhotoGalleryGrid.tsx        # Grid/Masonry gallery, lightbox, comments, downloads
│   │   └── ThemeProvider.tsx           # Light/dark theme state provider
│   ├── lib/
│   │   ├── ai/client.ts                # HTTP bridge to Python AI service
│   │   ├── auth/index.ts               # scrypt passwords, HS256 JWT sessions, RBAC, rate limit
│   │   ├── auth/google.ts              # Google OAuth 2.0 URL builder & token exchange
│   │   ├── db/index.ts                 # Pooled Postgres client & RLS session context wrapper
│   │   ├── jobs/worker.ts              # Async background AI indexing job queue
│   │   ├── notifications/index.ts      # In-app notification persistence & dispatch
│   │   ├── payments/razorpay.ts        # Razorpay Orders API & HMAC-SHA256 verification
│   │   ├── plans/quotas.ts             # Transactional storage, monthly upload & event quota checks
│   │   └── storage/index.ts            # Local/Supabase/S3 private storage + sharp + signed URLs
│   └── app/
│       ├── icon.png                    # App favicon (512x512)
│       ├── layout.tsx                  # Root layout & metadata
│       ├── globals.css
│       ├── page.tsx                    # Public landing page
│       ├── login/page.tsx              # Guest & Photographer login (+ Google Sign-In)
│       ├── register/page.tsx           # Guest & Photographer signup (+ Google Sign-In)
│       ├── reset-password/page.tsx     # Password reset request & confirmation
│       ├── ops-admin/page.tsx          # Separate restricted Super Admin login portal
│       ├── join/[code]/page.tsx        # Group invitation & QR landing route
│       ├── events/[id]/page.tsx        # Public/PIN-protected event & flipbook gallery
│       ├── portfolio/[slug]/page.tsx   # Photographer white-label studio portfolio
│       ├── (customer)/                 # Customer / Guest portal
│       ├── studio/                     # Photographer / Business portal
│       ├── admin/                      # Super Admin dashboard portal
│       └── api/                        # Backend REST API route handlers
├── docs/
│   ├── DEPLOYMENT.md
│   └── TESTING.md
└── tests/
    ├── unit.test.mjs
    ├── quotas.test.mjs
    └── integration_e2e.mjs
```

---

## 4. Application Portals & Frontend Routes

### Public & Authentication Routes
| Route | Description |
| :--- | :--- |
| `/` | Landing page showcasing public events, features, and Customer/Studio portals |
| `/login` | Customer & Photographer login (Email/Phone + Password, Google Sign-In, seeded demo quick-fill) |
| `/register` | Customer or Photographer Studio registration (supports Google Sign-In) |
| `/reset-password` | Request and confirm password reset token |
| `/ops-admin` | Dedicated private Super Admin login portal (admin sign-in is blocked on `/login`) |
| `/events/[id]` | Event gallery viewer (supports public galleries, PIN-gated private galleries, flipbook mode, client selection, favorites, comments, purchase checkout) |
| `/join/[code]` | Group invite link & QR code join handler |
| `/portfolio/[slug]` | Public photographer studio portfolio, services, pricing, and featured events |

### Customer / Guest Portal (`src/app/(customer)/`)
| Route | Description |
| :--- | :--- |
| `/home` | Customer dashboard: recent groups, events, photo matches, notifications, quick selfie search |
| `/selfie-search` | Live webcam or uploaded selfie **Face Scan & Quality Analysis** + enrollment into `face_profiles` + instant `pgvector` photo search |
| `/my-photos` | Personal AI-matched gallery with match confidence badges, incorrect-match reporting, and downloads |
| `/groups` | Create personal/public/private groups, join by invite code/QR, manage groups |
| `/groups/[id]` | Group gallery, member permissions (`full`/`partial`), access requests, Close Friends, Anonymous Viewing, blocking |
| `/favorites` | User's saved favorite photos |
| `/notifications` | In-app notification feed with read-state updates |
| `/profile` | Account settings, biometric consent management, primary/secondary face profiles & deletion |

### Photographer / Business Studio (`src/app/studio/`)
| Route | Description |
| :--- | :--- |
| `/studio/dashboard` | Live studio metrics (events, albums, photos, guests, views, downloads, revenue) + **Storage & Monthly Upload Usage Meter** |
| `/studio/events` | Create/edit/delete events, privacy controls, and QR/invite links |
| `/studio/events/[id]` | Manage event albums, folder trees, batch AI face scan (`Auto-Sort`), invitations, and event media |
| `/studio/albums` | Manage digital albums, covers, and flipbooks |
| `/studio/upload` | Single, bulk (`<=50` files/request), drag-and-drop, and folder upload + cloud drive import integration + watermarking |
| `/studio/clients` | Client proofing selections, favorites, comments, and filename manifest exports |
| `/studio/galleries` | Customize gallery themes, colors, fonts, layouts, covers, and sponsor branding |
| `/studio/branding` | Studio name, logo upload, watermark defaults, contact details, and portfolio settings |
| `/studio/analytics` | Impressions, downloads, guest registrations, storage usage, and revenue reports |
| `/studio/settings` | Studio team accounts/permissions & subscription plan upgrades |

### Super Admin Control Center (`src/app/admin/`)
| Route | Description |
| :--- | :--- |
| `/admin/dashboard` | Platform KPIs (users, photographers, events, albums, photos, storage, active subscriptions, revenue) |
| `/admin/users` | Search, edit, suspend, activate, or delete user accounts and roles |
| `/admin/photographers` | Verify photographers, inspect studio profiles, suspend/activate studio accounts |
| `/admin/events` | Moderate platform events, galleries, and reported content |
| `/admin/albums` | Inspect and manage platform albums |
| `/admin/subscriptions` | Create and edit subscription plans (pricing, storage limits, monthly upload limits, max events, feature flags) |
| `/admin/payments` | View payment history, Razorpay transactions, invoices, refunds, and revenue reports |
| `/admin/storage` | Monitor platform storage consumption and storage policies |
| `/admin/reports` | Review flagged matches, error logs, and audit logs |
| `/admin/settings` | Platform configuration (`ai_matching`, `storage_policy`, `monetization`) & admin notifications |

---

## 5. REST API Reference

All protected routes enforce authentication via `requireAuth` (reading the `pixsendra_session` HTTP-only cookie or `Authorization: Bearer <token>` header) and role checks (`customer`, `photographer`, `admin`).

### Authentication & Identity
| Method & Path | Purpose |
| :--- | :--- |
| `POST /api/auth/register` | Register a Customer or Photographer account (creates user profile + studio/free plan for photographers) |
| `POST /api/auth/login` | Email or phone + password login, updates `last_login_at`, logs audit event, sets session cookie |
| `POST /api/auth/logout` | Clears `pixsendra_session` cookie |
| `GET /api/auth/me` | Returns current authenticated user profile, photographer studio summary, and preferences |
| `PATCH /api/auth/me` | Updates profile details, avatar, preferences, or biometric consent settings |
| `POST /api/auth/reset-password` | Request (`action: "request"`) or confirm (`action: "confirm"`) password reset token |
| `GET /api/auth/google` | Initiates Google OAuth 2.0 flow (`?mode=status` returns configuration & redirect URI status) |
| `GET /api/auth/google/callback` | Validates CSRF state cookie, exchanges code for Google profile, provisions/signs in user, redirects based on role & onboarding face-profile status |

### AI Biometrics & Facial Recognition
| Method & Path | Purpose |
| :--- | :--- |
| `GET /api/ai/health` | Checks connectivity & model status of the Python AI microservice |
| `GET /api/ai/analyze-face` | Lists the user's recent stored `face_scans` with signed preview URLs |
| `POST /api/ai/analyze-face` | Analyzes a camera/uploaded selfie via AI, stores scan record in `public.face_scans` + private vault |
| `GET /api/ai/face-profiles` | Lists the signed-in user's face profiles (`primary` and `secondary`) |
| `POST /api/ai/face-profiles` | Enrolls a new face profile (requires explicit biometric consent) and triggers AI embedding + initial photo matching |
| `DELETE /api/ai/face-profiles/[id]` | Permanently deletes a face profile and cascades biometric embedding deletion |
| `POST /api/ai/selfie-search` | Runs live selfie vector similarity search across accessible event/group photos |
| `POST /api/ai/matches/[id]/report` | Reports or dismisses an incorrect AI photo match |

### Events, Albums, Folders & Groups
| Method & Path | Purpose |
| :--- | :--- |
| `GET, POST /api/events` | List accessible events or create a new event (enforces plan `max_events` quota) |
| `GET, PATCH, DELETE /api/events/[id]` | Fetch event photos/albums (with optional `?pin=` / `?albumId=`), update settings, or delete event |
| `GET, POST /api/events/[id]/albums` | List or create albums (including digital flipbooks & covers) |
| `GET, POST /api/events/[id]/folders` | List or create event folder hierarchy |
| `POST /api/events/[id]/invite` | Send event invitations and trigger notifications for existing users |
| `POST /api/events/[id]/scan-faces` | Photographer/Admin batch AI face scan across event photos (`rescanAll` optional), creating matches & notifying matched users |
| `GET, POST /api/groups` | List user groups or create personal/public/private groups |
| `GET, PATCH, DELETE /api/groups/[id]` | Inspect group gallery/members or update privacy/Close Friends/Anonymous Viewing settings |
| `POST, PATCH, DELETE /api/groups/[id]/members` | Approve access requests, set `full`/`partial` access, mark Close Friends, or block/unblock members |
| `POST /api/groups/join` | Join a group via invite code / QR token (or submit access request for private groups) |

### Media Upload, Gallery & Downloads
| Method & Path | Purpose |
| :--- | :--- |
| `GET /api/photos` | Fetch personal AI-matched gallery, favorites, or filtered event/group photos with signed URLs |
| `POST /api/photos/upload` | Multipart upload (single, bulk, folder paths) with sharp processing, dedup, quota transaction, and async AI enqueue |
| `GET, PATCH, DELETE /api/photos/[id]` | View photo metadata, update, or soft/hard delete (automatically decrements `photographers.storage_used_bytes`) |
| `POST /api/photos/[id]/favorite` | Toggle favorite on a photo |
| `GET, POST /api/photos/[id]/comments` | Read or post comments on a photo |
| `POST /api/photos/[id]/retry-ai` | Retry AI face indexing on a failed/pending photo |
| `POST /api/photos/client-select` | Toggle client selection for proofing / album assembly |
| `POST /api/photos/download` | Generate signed single-file download or dynamically stream a `jszip` bulk archive + record `downloads` row |
| `GET /api/media/signed` | Verify HMAC-SHA256 `key`, `exp`, and `sig` query parameters and stream private local vault objects |
| `POST /api/integrations/cloud-import` | Cloud drive import interface (Google Drive / Dropbox / OneDrive OAuth status & import manifest handler) |

### Photographer Business, Payments & Notifications
| Method & Path | Purpose |
| :--- | :--- |
| `GET /api/photographer/dashboard` | Live studio KPIs, recent activity, and active plan storage/monthly upload meter |
| `GET, PATCH /api/photographer/branding` | Read or update studio name, logo (`logoBase64`), watermark, contact info, and white-label settings |
| `GET, POST /api/photographer/clients` | Manage studio clients and export selected filenames |
| `GET /api/photographer/analytics` | Views, downloads, engagement, storage, and revenue analytics |
| `GET, POST, DELETE /api/photographer/team` | Manage studio team members and role permissions (`owner`, `editor`, `uploader`, `viewer`) |
| `GET /api/portfolio/[slug]` | Public portfolio API for photographer showcase pages |
| `GET, POST /api/subscriptions` | List plans/current subscription or initiate subscription changes |
| `POST /api/payments/create-order` | Create database order + Razorpay order (for photo/album purchases or plan upgrades) |
| `POST /api/payments/verify` | Verify Razorpay payment signature server-side via HMAC-SHA256 and finalize order/subscription |
| `GET /api/payments/history` | User or studio payment & order history |
| `GET, PATCH /api/notifications` | Fetch notifications or mark notifications read |

### Super Admin API (`role === "admin"` required)
| Method & Path | Purpose |
| :--- | :--- |
| `GET /api/admin/overview` | Platform-wide metrics across users, studios, media, storage, subscriptions, and revenue |
| `GET, PATCH, DELETE /api/admin/users` | Search, edit, suspend/activate, or delete users |
| `GET, PATCH /api/admin/photographers` | Verify photographers, manage studio statuses & storage limits |
| `GET, PATCH, DELETE /api/admin/events` | Manage events, albums, photos, and reported content |
| `GET, POST, PATCH /api/admin/plans` | Create or update subscription plans |
| `GET, PATCH /api/admin/payments` | Inspect transactions, issue refunds, generate/inspect invoice records |
| `GET, PATCH /api/admin/platform` | Read storage/AI monitoring, audit logs, error logs, or update `platform_settings` |

---

## 6. AI Facial Recognition Pipeline (`ai-service/`)

The Python microservice (`ai-service/app/main.py`) runs independently on port `8001` and exposes:

1. **`GET /health`** — Confirms OpenCV Zoo YuNet & SFace model initialization (`model: "sface_yunet_v1"`).
2. **`POST /detect-faces`** — Detects faces and returns count, confidence scores, and bounding boxes. Raw `128-D` embeddings are stripped unless an authenticated internal caller provides a valid `X-AI-Key` and requests `include_embeddings=true`.
3. **`POST /enroll-selfie`** *(requires `X-AI-Key`)* — Validates a clear primary face (`score_threshold=0.65`, `max_faces=5`), extracts the `128-D` SFace embedding, stores it in `public.face_embeddings` linked to `face_profile_id`, and runs immediate cosine similarity matching against existing photo face embeddings.
4. **`POST /process-photo`** *(requires `X-AI-Key`)* — Detects up to `30` faces per event photograph (`score_threshold=0.58`), persists all `128-D` embeddings + mappings in `public.face_embeddings` and `public.photo_face_mappings`, and auto-matches registered `face_profiles` into `public.photo_matches`.
5. **`POST /search-selfie`** *(requires `X-AI-Key`)* — Runs a live one-off vector cosine similarity (`<=>`) search against indexed event photos, optionally scoped to an `event_id`.

### Privacy & Matching Design
- Uses **Apache-2.0 licensed** OpenCV Zoo ONNX models (`face_detection_yunet_2023mar.onnx` and `face_recognition_sface_2021dec.onnx`), auto-downloaded on startup by `models_downloader.py`.
- Cosine similarity threshold defaults to `0.42` in platform config (configurable via `AI_DEFAULT_SIMILARITY_THRESHOLD`).
- Vector similarity uses PostgreSQL `pgvector` HNSW indexing (`vector_cosine_ops`).
- Face embeddings are never exposed to browser clients or public API responses.

---

## 7. Database Schema & Row Level Security

Sequential migrations in `database/migrations/` define **35 normalized PostgreSQL tables** with foreign keys, constraints, indexes, and RLS policies:

- **`001_extensions_and_core.sql` (7 tables):** `users`, `user_profiles`, `face_profiles`, `photographers`, `business_profiles`, `teams`, `team_members`
- **`002_events_groups_media.sql` (9 tables):** `watermarks`, `gallery_templates`, `events`, `groups`, `group_members`, `albums`, `folders`, `photos`, `videos`
- **`003_ai_biometrics_pgvector.sql` (4 tables):** `face_embeddings` (`vector(128)` + HNSW index), `photo_face_mappings`, `photo_matches`, `background_jobs`
- **`004_engagement_monetization_admin.sql` (14 tables):** `favorites`, `comments`, `invitations`, `access_requests`, `downloads`, `notifications`, `subscription_plans`, `subscriptions`, `orders`, `payments`, `client_selections`, `analytics`, `audit_logs`, `platform_settings`
- **`005_rls_policies.sql`:** Enables Row Level Security and defines owner/studio/member/admin isolation policies using transaction-local `app.current_user_id` and `app.current_user_role` set inside `withDbContext` (`src/lib/db/index.ts`).
- **`006_face_scans.sql` (1 table):** `face_scans` (stores customer camera/upload face scan diagnostics, bounding boxes, quality grading, and scan image references with owner-only RLS).

---

## 8. Storage, Media Processing & Plan Quotas

### Storage Backends (`src/lib/storage/index.ts`)
Configured via `STORAGE_PROVIDER`:
1. **`local` (Default for Local/Self-Hosted):** Stores private media inside `LOCAL_STORAGE_ROOT` (`./storage_vault`), never inside `public/`. Files are served exclusively through `/api/media/signed` using HMAC-SHA256 expiring tokens (`SIGNED_URL_SECRET`, default TTL `900s`).
2. **`supabase`:** Uses a private Supabase Storage bucket named `pixsendra-private` (`NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) and generates short-lived signed read URLs.
3. **`s3`:** Uses Amazon S3, Cloudflare R2, or MinIO (`S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) with presigned URLs.

### Image Processing Pipeline
Each uploaded photo is processed via `sharp`:
- **Original preservation:** Full original bytes stored untouched.
- **Compressed preview:** Web-optimized preview (optionally overlaid with the event/studio watermark).
- **Thumbnail:** `480px` wide fast-loading gallery thumbnail.
- **Deduplication:** SHA-256 checksum stored in `photos.sha256_hash` prevents duplicate re-uploads within the same target.

### Plan Limits & Transactional Quota Enforcement (`src/lib/plans/quotas.ts` & `/api/photos/upload`)
1. **Max File Size:** Files exceeding `platform_settings.storage_policy.maxFileSizeMb` (default **50 MB**) are rejected immediately with **HTTP `413`**.
2. **Batch Cap:** Multipart upload requests are capped at **50 files per request** (`HTTP 400` if exceeded).
3. **Storage Quota:** Inside a PostgreSQL transaction locking the photographer row (`SELECT ... FOR UPDATE`), uploads where `storage_used_bytes + batch_bytes > storage_limit_bytes` are rejected with **HTTP `402`**.
4. **Monthly Upload Quota:** Calendar-month active uploads are counted inside the same locked transaction against `subscription_plans.monthly_upload_limit` (rejected with **HTTP `402`** if exceeded).
5. **Max Events Quota:** `POST /api/events` checks current event count against `subscription_plans.max_events` before creating an event.
6. **Storage Reclamation:** Deleting or purging a photo inside `/api/photos/[id]` decrements `photographers.storage_used_bytes` cleanly (`GREATEST(0, storage_used_bytes - bytes)`).
7. **Live Dashboard Usage Meter:** `/studio/dashboard` displays storage consumed vs. limit and photos uploaded this calendar month vs. monthly plan limit.

### Default Subscription Plans (`database/seed.sql`)
| Plan | Storage Limit | Monthly Uploads | Max Events | Monthly Price (INR) |
| :--- | :--- | :--- | :--- | :--- |
| **Starter Free** (`free`) | 10 GB (`10737418240` B) | 1,500 | 5 | ₹0 |
| **Studio Pro** (`studio-pro`) | 100 GB (`107374182400` B) | 25,000 | 100 | ₹1,499 |
| **Enterprise White-Label** (`enterprise-white-label`) | 1 TB (`1099511627776` B) | 500,000 | 1,000 | ₹4,999 |

---

## 9. Authentication, Security & Biometric Privacy

- **Password Hashing:** `crypto.scryptSync` with 16-byte random salt and `crypto.timingSafeEqual` verification (`src/lib/auth/index.ts`).
- **Sessions:** HMAC-SHA256 signed JWT stored in HTTP-only `SameSite=Lax` cookie `pixsendra_session` (`secure` dynamically enabled over HTTPS).
- **Google OAuth 2.0:** Authorization code flow with `pixsendra_google_state` CSRF cookie and `email_verified` enforcement (`src/lib/auth/google.ts`). Supports customer & photographer roles; restricts admin login to `/ops-admin`.
- **Rate Limiting:** Sliding-window in-memory rate limiting on auth routes (`/api/auth/login` limited to 25 req/min per IP).
- **Biometric Compliance:** Explicit user consent timestamp (`biometric_consent_at`), isolated `face_embeddings` table, one-click profile/biometric deletion (`DELETE /api/ai/face-profiles/[id]`), and full action tracking in `audit_logs`.

---

## 10. Payments & Monetization (Razorpay)

- Photographers can configure **individual photo prices**, **digital album packages**, and **flipbook albums**.
- `POST /api/payments/create-order` validates items/plans, creates a local `orders` record, and creates a live Razorpay order via Basic Auth (`https://api.razorpay.com/v1/orders`).
- `POST /api/payments/verify` computes `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` using `crypto.timingSafeEqual` before marking payments verified, granting download access, or activating a photographer subscription.
- If Razorpay keys are omitted in `.env.local`, the checkout API cleanly reports `configured: false` rather than faking a transaction.

---

## 11. Installation & Local Setup

### Prerequisites
- **Node.js** 20+ (project verified on Node `26.15.0` / Next.js `15.1.6`)
- **Python** 3.9+ with `venv`
- **PostgreSQL** 16+ with the `pgvector` extension enabled (verified on PostgreSQL 18 + pgvector)

### Step 1: Configure Environment
```bash
cp .env.example .env.local
```
Set `DATABASE_URL`, `JWT_SECRET`, and `SIGNED_URL_SECRET` in `.env.local` (never commit `.env.local`).

### Step 2: Install Dependencies, Migrate & Seed Database
```bash
npm install
npm run db:migrate
npm run db:seed
```
Seeded development accounts (all use password `Pixsendra@2026`):
- **Customer / Guest:** `guest@pixsendra.com` (via `/login`)
- **Photographer Studio:** `studio@pixsendra.com` (via `/login`)
- **Super Admin:** `admin@pixsendra.com` (via `/ops-admin` only)

### Step 3: Start the Python AI Microservice
```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001
```
*(First startup downloads `face_detection_yunet_2023mar.onnx` and `face_recognition_sface_2021dec.onnx` into `ai-service/models/`.)*

### Step 4: Start the Next.js Application
```bash
# Development mode:
npm run dev

# Or Production mode:
npm run build && npm run start
```
Open `http://localhost:3000`. Note: when running behind a sandbox or firewall, the Next.js process must have network access to PostgreSQL (`5432`), the Python AI service (`8001`), and `oauth2.googleapis.com` for Google Sign-In to function.

---

## 12. Environment Variables Reference

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Yes | Application brand title (`Pixsendra`) |
| `NEXT_PUBLIC_APP_URL` | Yes | Base app URL (e.g., `http://localhost:3000` or HTTPS domain) |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`pgvector` enabled) |
| `JWT_SECRET` | Yes | 32+ char secret for signing `pixsendra_session` tokens |
| `SIGNED_URL_SECRET` | Yes | Secret for HMAC-SHA256 `/api/media/signed` links |
| `SIGNED_URL_TTL_SECONDS` | No | Signed link expiry (default `900`) |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth 2.0 Client Secret |
| `GOOGLE_REDIRECT_URI` | Optional | Exact callback URL (`http://localhost:3000/api/auth/google/callback`) |
| `STORAGE_PROVIDER` | Yes | `local`, `supabase`, or `s3` |
| `LOCAL_STORAGE_ROOT` | Local mode | Local private vault directory (`./storage_vault`) |
| `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Supabase mode | Supabase Storage credentials for private bucket `pixsendra-private` |
| `S3_BUCKET` / `S3_REGION` / `S3_ENDPOINT` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | S3 mode | AWS S3, Cloudflare R2, or MinIO credentials |
| `AI_SERVICE_URL` | Yes | Python AI service base URL (`http://127.0.0.1:8001`) |
| `AI_SERVICE_API_KEY` | Yes | Shared secret header (`X-AI-Key`) between Next.js & FastAPI |
| `AI_DEFAULT_SIMILARITY_THRESHOLD` | No | Cosine similarity cutoff (`0.42` default) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Payments | Razorpay live or test API credentials |
| `GOOGLE_DRIVE_CLIENT_ID` / `DROPBOX_APP_KEY` / `ONEDRIVE_CLIENT_ID` (+ secrets) | Optional | Cloud photo import integrations |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Optional | Web Push notifications |

---

## 13. Testing & Verification

| Check | Command | Coverage |
| :--- | :--- | :--- |
| TypeScript check | `npm run typecheck` | Full strict `tsc --noEmit` check |
| ESLint check | `npm run lint` | `next lint` static checks |
| Production build | `npm run build` | Compiles all Next.js pages, static routes, and API handlers |
| Unit & Quota tests | `npm test` | `tests/unit.test.mjs` (`scrypt`, signed URLs, Razorpay HMAC) & `tests/quotas.test.mjs` (plan limit rules) |
| Python AI tests | `cd ai-service && .venv/bin/python -m pytest -v` | `test_face_engine.py` (YuNet/SFace init, invalid bytes, zero-face image, cosine math) |
| End-to-End integration | `node tests/integration_e2e.mjs` | Live DB + AI + Next.js E2E flow (auth, RBAC, upload, dedup, signed URLs, groups, orders, dashboards) |

---

## 14. Deployment & Live Sharing

### Permanent Cloud Deployment
1. **Database & Storage:** Provision PostgreSQL + `pgvector` (e.g., Supabase), run `npm run db:migrate` + `database/seed.sql`, and configure a private `pixsendra-private` bucket (`STORAGE_PROVIDER=supabase`) or S3/R2 bucket (`STORAGE_PROVIDER=s3`).
2. **AI Microservice:** Deploy `ai-service/` on Railway, Render, Cloud Run, or Fly.io (`>=1 GB` RAM recommended for ONNX inference) and set `DATABASE_URL` + `AI_SERVICE_API_KEY`.
3. **Web App:** Deploy the Next.js app on **Vercel** from GitHub, configure all env vars from `.env.example`, and add `https://<your-domain>/api/auth/google/callback` to Google Cloud Console Authorized Redirect URIs.

### Temporary Local Sharing (Quick Demo)
To share your locally running macOS instance (`http://localhost:3000`):
- **Same Wi-Fi:** Open the local network IP printed by `next start` (e.g. `http://<your-lan-ip>:3000`).
- **Public HTTPS Link:** Run `cloudflared tunnel --url http://localhost:3000` (after `brew install cloudflared`) while Next.js, PostgreSQL, and `ai-service` remain running.
