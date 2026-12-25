# GNITC Faculty Hub — JNTU R22 Portal (Vercel-Ready)

Faculty companion application to [quiz-examination-student-applicatio.vercel.app](https://quiz-examination-student-applicatio.vercel.app), matching its exact design system, college/department/semester hierarchy, and complete **112 JNTU R22 subject catalog**.

## Key Features

1. **Matching Hierarchy & Branding (`HOD : Dr. Geeta Tripathi`)**
   - 4 Colleges: `GNITC`, `GNIT`, `GNU`, `JNTUH`
   - 8 Branches: `CSE`, `ECE`, `CSM`, `CSD`, `IT`, `EEE`, `MECH`, `CIVIL`
   - 8 Semesters grouped by Year (`1ST YEAR` – `4TH YEAR`)
   - All **112 JNTU R22 subjects** with exact codes, credits, descriptions, and course types.

2. **Strict Subject-Scoped Password Authentication**
   - Every subject is individually password-protected.
   - **Password rule:** Exact subject name in **UPPERCASE letters with NO spaces/gaps** (keep punctuation such as `&`, `-`, or `/`).
     - `Software Engineering` → `SOFTWAREENGINEERING`
     - `Discrete Mathematics` → `DISCRETEMATHEMATICS`
     - `Business Economics & Financial Analysis` → `BUSINESSECONOMICS&FINANCIALANALYSIS`
     - `CAD/CAM` → `CAD/CAM`
   - Passwords are verified via salted SHA-256 hash in-app (`crypto.subtle`).
   - Unlocking a subject strictly locks authoring controls to that single subject (`activeSession.subjectId`). Switching to another subject automatically locks the previous subject.

3. **Active Quizzes & Subject Examinations Studio**
   - Create, edit, duplicate, publish/draft, and delete **Active Quizzes** (MCQs with Unit I–V tags, A–D options, explanations, difficulty, Bloom's level, timer, and CSV bulk import).
   - Create **Subject Examinations** (`Mid-1`, `Mid-2`, `Model Exam`, `Semester End Mock`, `Unit Test`) supporting **Part A (MCQs)** and **Part B (Descriptive Long Answers with optional Either-Or choice, model answer key, and rubric)**.
   - Pull reusable questions straight from the **Question Bank**.
   - **Live Student Preview Mode** (timer, Flag for Review, keyboard `A–D` & arrow shortcuts, Question Palette, instant score + explanations) and **Print Question Paper** mode.

4. **Syllabus & Lecture Notes Uploader**
   - Upload real **PDF, DOCX, PPTX, TXT, CSV, or image files** (stored persistently in browser **IndexedDB**, up to 15 MB per file) or add external links (Google Drive, NPTEL, YouTube).
   - Inline preview (PDF/text/image), download counters, publish/draft toggle, and unit filters.
   - Structured **Units I–V Syllabus & Textbooks Editor**.

5. **Student Performance Analytics Dashboards**
   - **Particular Student View:** Select any student (by Roll No/Name) to inspect 5 R22 KPIs (Attempts, Avg Score, Est. R22 SGPA, Pass Rate, Best Subject), Unit I–V accuracy chart with 40% pass line, score progression trend, Student vs Class Average chart, Quiz vs Exam breakdown, Subject Mastery table, click-to-inspect question-level attempt review, faculty mentoring remarks, printable report card, and CSV export.
   - **Cohort Overview:** Class KPIs, R22 Grade Distribution (`O`, `A+`, `A`, `B+`, `B`, `C`, `F`), Unit-wise class accuracy, At-Risk (`<40%`) detection, sortable student leaderboard, manual marks entry, and CSV export.

6. **Student Portal Sync Export**
   - Export published quizzes, exams, syllabus units, notes metadata, and question banks as JSON aligned with the student portal API schema (`gnitc-r22-faculty-export/v1`).
   - Full workspace JSON backup/restore and sample data reset.

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this folder to a GitHub/GitLab/Bitbucket repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects **Vite** and uses the included `vercel.json`:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**.

> **Note on Persistence & Multi-Device Sync:** Out of the box, this standalone Vercel app runs with zero backend setup using `localStorage` (structured records) + `IndexedDB` (uploaded syllabus & note files). To publish faculty exams and notes live to student devices across the internet, connect the JSON export format from `src/services/storage.ts` to a shared backend (e.g., Supabase, Vercel Postgres, or the student portal's Django REST API).
