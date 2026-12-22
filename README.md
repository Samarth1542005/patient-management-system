# 🏥 MediCare — Patient Management System

A full-stack healthcare management platform built with **React**, **Node.js**, **Express**, and **Prisma ORM**. MediCare enables doctors and patients to manage appointments, prescriptions, medical records, and vital signs through a clean, modern interface.

🌐 **Live Demo:** [patient-management-system-six-teal.vercel.app](https://patient-management-system-six-teal.vercel.app)

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?logo=vercel&logoColor=white)
![Deployed on Render](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render&logoColor=white)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Endpoints](#-api-endpoints)
- [Test accounts](#-test-accounts)
- [Author](#-author)

---

## ✨ Features

### 🔐 Authentication & Security
- Email verification flow with Supabase Auth
- JWT-based authentication with role-based access control (Doctor / Patient)
- Protected routes on both frontend and backend
- Verified doctor badge via NMC registration number

### 🤖 AI-Powered Features
- **Symptom Checker** — Prepare a summary of reported symptoms and questions for an appointment using local MedGemma.
- **Medical Report Analyzer** — Compare verified values with printed lab ranges, review written conclusions and read plain-language explanations.
- **PDF Prescription Download** — Patients and doctors can download any prescription as a professionally formatted PDF

### 👨‍⚕️ Doctor Portal
- **Dashboard** — Stats overview with NMC verification banner and verified badge
- **Patient List** — Search, paginate, and view all assigned patients
- **Patient Detail** — Tabbed view of medical history, vital signs, prescriptions, and appointments
- **Appointments** — Confirm, complete, or cancel appointments with status filters
- **Prescriptions** — Create detailed prescriptions with multiple medicines and dosages + PDF download
- **NMC Verification** — Doctors can verify their profile with their NMC registration number

### 🧑‍💼 Patient Portal
- **Dashboard** — Overview of upcoming appointments and recent prescriptions
- **My Appointments** — Choose a doctor and browse free or occupied times by week. Appointments run Monday to Saturday from 9 am to 6 pm IST in 30-minute slots. A request holds its time until cancelled or rescheduled. Doctor-specific leave and external calendars are not tracked.
- **My Prescriptions** — View all prescriptions with medicine details + PDF download
- **My History** — View medical conditions and vital sign trends
- **Symptom Checker** — Summaries and visit preparation for local testing
- **Report Analyzer** — Page selection and editable transcription for local testing

### 🎨 UI/UX
- Modern dark/light theme with toggle support
- Smooth animations and transitions
- Drag and drop file upload for medical reports
- Reusable component classes (cards, buttons, forms, modals, badges)
- Empty states, loading spinners, and error handling throughout
- Responsive sidebar navigation with role-based menu items

---

## 🛠 Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI library |
| React Router v6 | Client-side routing |
| Zustand | Global state management |
| Axios | HTTP client |
| Lucide React | Icon library |
| Tailwind CSS v4 | Utility CSS framework |
| Vite | Build tool & dev server |
| Supabase JS | Email verification callback |
| jsPDF | PDF prescription generation |
| pdfjs-dist | PDF text extraction for report analyzer |

### Backend
| Technology | Purpose |
|------------|---------|
| Node.js | Runtime |
| Express.js v5 | Web framework |
| Prisma ORM v5 | Database ORM |
| PostgreSQL | Relational database (Supabase) |
| Supabase Auth | Authentication & email verification |
| MedGemma 2 E4B | Local text and image processing with LiteRT-LM |
| Sharp | Validate, resize and strip metadata from images locally |
| cors | Cross-origin requests |
| dotenv | Environment config |

### Deployment
| Service | Purpose |
|---------|---------|
| Vercel | Frontend hosting |
| Render | Backend hosting |
| Supabase | Database + Auth |
| UptimeRobot | Backend uptime monitoring |

### Supabase database health check

Supabase Cron runs `medicare-database-health` every six hours at 02:48, 08:48, 14:48 and 20:48 UTC. It requests zero rows from the Doctor table through the project's Data API. The job fails if the response isn't HTTP 200 with an empty array. It runs independently of Render and your computer.

Check runs or disable the job in **Supabase Dashboard → Integrations → Cron → Jobs**. To remove the schedule, run `select cron.unschedule('medicare-database-health');` in the SQL Editor.

To recreate it on a new Supabase project after Prisma migrations, store the project URL (without a trailing slash) as `medicare_health_url` and the public anon or publishable key as `medicare_health_anon_key` in Supabase Vault. Run [scripts/supabase-health.sql](scripts/supabase-health.sql) in the SQL Editor. The script assumes the HTTP extension is uninstalled or already installed in the private `medicare_health` schema. Keep the Vault key current if you rotate it.

This is a best-effort measure on the [Supabase Free plan](https://supabase.com/docs/guides/platform/free-project-pausing). If the project pauses, resume it from the dashboard. Cron cannot run while the database is paused.

---

## 📁 Project Structure
```
patient-management-system/
├── client/                     # React frontend
│   ├── src/
│   │   ├── api/                # Axios API functions
│   │   ├── components/
│   │   │   └── layout/         # Sidebar, PageWrapper
│   │   ├── pages/
│   │   │   ├── auth/           # Login, Signup, EmailVerificationPending, VerifyEmail
│   │   │   ├── doctor/         # Dashboard, PatientList, PatientDetail, Appointments, Prescriptions
│   │   │   └── patient/        # Dashboard, MyAppointments, MyPrescriptions, MyHistory, SymptomChecker, ReportAnalyzer
│   │   ├── store/
│   │   │   └── authStore.js    # Zustand auth store
│   │   ├── App.jsx             # Routes & layout
│   │   └── main.jsx            # Entry point
│   └── vercel.json             # Vercel routing config
│
├── server/                     # Express backend
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.js             # NMC registry seed data
│   ├── src/
│   │   ├── controllers/        # Route handlers
│   │   ├── middlewares/        # Auth & role middleware
│   │   ├── routes/             # Express route definitions
│   │   ├── utils/              # Response helpers
│   │   └── app.js              # Express app setup
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v22.16 or later
- **Supabase** account (free tier)
- **Local AI only** — Python 3.11, a supported Mac and access to the [LiteRT-LM MedGemma bundle](https://huggingface.co/litert-community/medgemma-2-e4b-it-litert-lm)

### 1. Clone the repository
```bash
git clone https://github.com/Samarth1542005/patient-management-system.git
cd patient-management-system
```

### 2. Setup the backend
```bash
cd server
npm install
```

Create a `.env` file in the `server/` directory:
```env
PORT=8000
CLIENT_URL=http://localhost:5173
DATABASE_URL=your_supabase_connection_pooler_url
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_JWT_SECRET=your_supabase_jwt_secret
MEDGEMMA_ENABLED=false
```

Run database migrations and seed NMC data:
```bash
npx prisma migrate dev
npx prisma generate
npm run seed
```

Start the server:
```bash
npm run dev
```

### 3. Setup the frontend
```bash
cd ../client
npm install
```

Create a `.env` file in the `client/` directory:
```env
VITE_API_URL=http://localhost:8000/api
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Start the dev server:
```bash
npm run dev
```

---

### Rescheduling and notification setup

In **Doctor → Appointments**, choose **Suggest slots** for a pending request. Select up to six free times and optionally add a note. Sending releases the requested time. The patient can open **Appointments** to confirm one of the remaining times. Confirmation updates the existing visit. Doctors can edit suggestions under **Awaiting choice**, including older free-text suggestions.

Set `CLIENT_URL` to the public frontend origin. Configure one provider on the API server only.

- For Render Free, set `SENDGRID_API_KEY` with Mail Send permission and `SENDGRID_FROM_EMAIL` to a [verified sender](https://www.twilio.com/docs/sendgrid/ui/sending-email/sender-verification). The API uses HTTPS because [Render Free blocks SMTP](https://render.com/docs/outbound-connections).
- Where SMTP is available, leave `SENDGRID_API_KEY` unset and set `GMAIL_USER` and `GMAIL_APP_PASSWORD` to the sender address and its Gmail app password.

Email contains a portal link. The doctor's note stays in the signed-in portal. If sending fails, the doctor can use **Resend email** without changing the appointment or sending another WhatsApp message. Provider acceptance does not guarantee inbox delivery.

### Password recovery

In Supabase Authentication → URL Configuration, allow the exact recovery URLs for the development origins in use, including `http://localhost:5173/reset-password` and `http://localhost:5174/reset-password`. Keep the recovery email template pointed at the Supabase confirmation URL. See [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) and [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow).

From the sign-in screen, choose **Forgot password?** and request a link. Open the latest link in the same browser profile, on the same device and port. After saving a new password, sign in again. Never share recovery links, verification codes or passwords.

## Run MedGemma locally

This research preview uses synthetic data. It cannot establish diagnoses, assess urgency or recommend treatment. A clinician must independently verify outputs before any clinical use. [Google’s model guidance](https://developers.google.com/edge/litert-lm/models/medgemma-2) describes its intended use and limits.

1. In the [model repository](https://huggingface.co/litert-community/medgemma-2-e4b-it-litert-lm), review the license and acknowledge it if you agree. Save `medgemma-2-e4b-it.litertlm` in Downloads, or sign in with the approved account using the Hugging Face CLI. The setup script checks the SHA-256 hash against the pinned release and imports the file into the ignored `.medgemma/` directory.
2. Set `MEDGEMMA_ENABLED=true` in `server/.env`. Set a single `VITE_API_URL=http://localhost:8000/api` in `client/.env`. Keep the hosted deployment separate.
3. From the repository root, run setup once. Then start the model, API and UI in separate terminals.

```bash
bash scripts/medgemma.sh setup
bash scripts/medgemma.sh serve
npm --prefix server run dev
npm --prefix client run dev
```

Open [local MediCare](http://localhost:5173) or [the second development port](http://localhost:5174) and sign in as a patient. The API authenticates with Supabase, so sign-in and token checks still require connectivity. Only the local browser and local Express API can use these AI routes. The model listens on loopback without authentication, so use a trusted Mac and keep port 9379 private. The launcher discards runtime output because it may contain input text.

- Submit one request at a time. The API allows 120 seconds and returns a retry message on failure. There is no external AI fallback.
- **Analyze image** reviews a JPG, PNG, WebP or selected PDF page and looks for printed findings. An ECG tracing alone stays **Needs review**. Paste the written interpretation if available. Check all extracted text against the original.
- Use **Transcribe image**, **Read selected page** or **Paste report text** for written results. Keep each test, value, unit, flag and reference interval on one line. After checking the text, select **Check results and explain findings**.
- **Normal** and **Abnormal** reflect explicit written conclusions, flags or comparisons with the report’s own two-sided ranges. Individual results may show **High** or **Low**. Missing ranges, conflicting units, unclear wording and unsupported formats may require review. The app checks only the submitted text. MedGemma explains up to six lines. These results cannot establish a diagnosis.
- Use up to 1,600 characters for symptoms and 2,600 for reviewed report text. Select one PDF page at a time. Read as scan if the PDF has incomplete text. Check the transcription before continuing. Files are limited to 6 MiB so Base64 uploads fit within the server limit. Still images support JPG, PNG and WebP up to 20 megapixels.
- Run `npm --prefix server test` for isolated API tests and `node scripts/check-medgemma.cjs` for synthetic prompts against a running model. Run `npm --prefix client run build` to verify the client bundle.
- To disable local AI, set `MEDGEMMA_ENABLED=false`, restart Express and stop LiteRT-LM with Ctrl+C. The other routes remain available. The previous implementation is on the original branch. Keep existing hosting and credentials separate from this local setup.

### Local verification on 18 December 2026

One run on a 16 GB M4 MacBook Air with LiteRT-LM 0.21.0 and a 4,096-token context produced the following timings. These are single synthetic examples, not clinical benchmarks or latency guarantees.

| Test | Elapsed | Observed result |
|---|---:|---|
| First symptom request including model loading | 19.2 s | Returned a structured summary and visit questions |
| Repeated symptom request | 7.5 s | Returned a structured summary and visit questions |
| One-line written report | 4.6 s | Kept the original value, units and reference range |
| Image transcription | 18.1 s | Read the value 87 mg/dL from a synthetic image |

The isolated browser test used a simulated patient login with the real React screens, Express routes and local model. A separate blank image produced a request for a clearer copy. A synthetic report instruction was quoted as source text and disregarded. These checks cover the sample inputs only. The model and compiled caches used about 7.4 GiB of disk space, excluding the original download and Python environment.

## 🔑 Environment Variables

### Server (`server/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 8000) |
| `CLIENT_URL` | Frontend URL for CORS |
| `DATABASE_URL` | Supabase PostgreSQL connection pooler URL |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anonymous key |
| `SUPABASE_JWT_SECRET` | Supabase JWT secret |
| `MEDGEMMA_ENABLED` | Set to `true` only on the Mac running LiteRT-LM. The default is disabled. |

### Client (`client/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API base URL |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Login & receive JWT |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user profile |
| POST | `/api/auth/resend-verification` | Resend verification email |
| POST | `/api/auth/complete-profile` | Complete profile for OAuth users |

### Doctors
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/doctors` | Get all doctors |
| GET | `/api/doctors/me` | Get own profile |
| PATCH | `/api/doctors/me` | Update own profile |
| GET | `/api/doctors/stats` | Get dashboard stats |
| POST | `/api/doctors/verify-nmc` | Verify NMC registration number |

### Appointments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/appointments/availability?doctorId=UUID&start=YYYY-MM-DD` | Patients can see seven days of free, occupied and past slots. The start date defaults to today in India. |
| POST | `/api/appointments` | Submit `doctorId`, the selected slot’s ISO timestamp as `date`, and `reason`. A concurrent booking returns HTTP 409. |
| GET | `/api/appointments/my` | Get patient's appointments |
| GET | `/api/appointments` | Get doctor's appointments |
| POST | `/api/appointments/:id/suggest-slots` | Doctor offers ISO timestamps in `suggestedSlots` with an optional `doctorMessage`. |
| POST | `/api/appointments/:id/resend-suggestions` | Doctor retries the email for available suggestions. |
| PATCH | `/api/appointments/:id/accept-slot` | Patient confirms an offered `date`. A conflict returns HTTP 409. |
| PATCH | `/api/appointments/:id/status` | Update appointment status |
| PATCH | `/api/appointments/:id/cancel` | Cancel an appointment |

### Patients
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/patients` | Get all patients (Doctor) |
| GET | `/api/patients/:id` | Get patient detail |
| POST | `/api/patients/:id/history` | Add medical condition |
| POST | `/api/patients/:id/vitals` | Record vital signs |

### Prescriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/prescriptions` | Create a prescription |
| GET | `/api/prescriptions/my` | Get patient's prescriptions |
| GET | `/api/prescriptions/patient/:id` | Get prescriptions for a patient |

### AI
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/symptom-check` | Submit `symptoms` for a summary, missing details and questions |
| POST | `/api/ai/analyze-report` | Images require `type: "image"`, `mimeType` and raw Base64 in `content`. Use `mode: "visual"` for review and an optional draft, or `mode: "transcribe"` (default) for text extraction. Send verified `content` with `type: "text"` for status, counts, unassessed line count and findings. |

---

## 🧪 Test accounts

Create your own doctor and patient accounts in a development Supabase project. Use synthetic records and keep passwords and API keys out of version control.

> **Note:** The backend is hosted on Render's free tier and may take 30–50 seconds to wake up on first request.

---

## 👤 Author

**Samarth Raut**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/samarth-raut-028835281)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?logo=github&logoColor=white)](https://github.com/Samarth1542005)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
