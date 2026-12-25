import { COLLEGES, BRANCHES, SUBJECTS } from '../data/catalogData';
import { AppDatabase, FacultySession, SubjectDataBundle } from '../types';
import { clearAllMaterialBlobs } from './blobStore';
import { createInitialDatabase } from './seedData';

const DB_STORAGE_KEY = 'gnitc_faculty_db_v1';
const SESSION_STORAGE_KEY = 'gnitc_faculty_session_v1';

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialDatabase();
      saveDatabase(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.subjectsData) {
      const fresh = createInitialDatabase();
      saveDatabase(fresh);
      return fresh;
    }
    // Ensure newly added subjects always exist
    const fallback = createInitialDatabase();
    for (const subject of SUBJECTS) {
      if (!parsed.subjectsData[subject.id]) {
        parsed.subjectsData[subject.id] = fallback.subjectsData[subject.id];
      }
    }
    return parsed;
  } catch {
    return createInitialDatabase();
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to persist faculty DB to localStorage:', err);
  }
}

export async function resetDatabase(): Promise<AppDatabase> {
  await clearAllMaterialBlobs();
  const fresh = createInitialDatabase();
  saveDatabase(fresh);
  clearSession();
  return fresh;
}

export function loadSession(): FacultySession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as FacultySession;
  } catch {
    return null;
  }
}

export function saveSession(session: FacultySession): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function ensureSubjectBundle(db: AppDatabase, subjectId: number): SubjectDataBundle {
  return (
    db.subjectsData[subjectId] || {
      units: [],
      textbooks: [],
      assessments: [],
      materials: [],
      questionBank: [],
    }
  );
}

/**
 * Generates a student-portal-compatible JSON export for a single unlocked subject
 * (ready to import into the student portal backend or share with students/faculty backup).
 */
export function buildSubjectSyncPayload(db: AppDatabase, subjectId: number, collegeCode: string) {
  const subject = SUBJECTS.find((s) => s.id === subjectId);
  const bundle = ensureSubjectBundle(db, subjectId);
  const publishedQuizzes = bundle.assessments.filter((a) => a.kind === 'quiz' && a.status === 'published');
  const publishedExams = bundle.assessments.filter((a) => a.kind === 'exam' && a.status === 'published');
  const publishedMaterials = bundle.materials.filter((m) => m.status === 'published');

  return {
    schema: 'gnitc-r22-faculty-export/v1',
    exportedAt: new Date().toISOString(),
    sourcePortal: 'GNITC Faculty Hub (HOD : Dr. Geeta Tripathi)',
    targetStudentPortal: 'https://quiz-examination-student-applicatio.vercel.app',
    college: COLLEGES.find((c) => c.code === collegeCode) || COLLEGES[0],
    branch: BRANCHES.find((b) => b.code === subject?.branchCode) || null,
    subject,
    units: bundle.units,
    textbooks: bundle.textbooks,
    active_quizzes: publishedQuizzes.map((q) => ({
      id: q.id,
      title: q.title,
      quiz_type: 'quiz',
      description: q.description,
      duration_minutes: q.durationMinutes,
      difficulty: q.difficulty,
      passing_percentage: q.passingPercentage,
      mcq_count: q.mcqs.length,
      total_marks: q.mcqs.reduce((s, m) => s + m.marks, 0),
      questions: q.mcqs,
    })),
    subject_exams: publishedExams.map((e) => ({
      id: e.id,
      title: e.title,
      quiz_type: 'exam',
      exam_type: e.examType,
      description: e.description,
      duration_minutes: e.durationMinutes,
      difficulty: e.difficulty,
      passing_percentage: e.passingPercentage,
      mcq_count: e.mcqs.length,
      descriptive_count: e.descriptive.length,
      total_marks:
        e.mcqs.reduce((s, m) => s + m.marks, 0) +
        e.descriptive.reduce((s, d) => s + d.marks, 0),
      part_a_mcqs: e.mcqs,
      part_b_descriptive: e.descriptive,
    })),
    syllabus_and_notes: publishedMaterials.map((m) => ({
      id: m.id,
      kind: m.kind,
      category: m.category,
      title: m.title,
      description: m.description,
      unit_number: m.unitNumber,
      file_name: m.fileName || null,
      external_url: m.externalUrl || null,
      uploaded_by: m.uploadedBy,
      uploaded_at: m.uploadedAt,
    })),
    question_bank: bundle.questionBank,
  };
}
