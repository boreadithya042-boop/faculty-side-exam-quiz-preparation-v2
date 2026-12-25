export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type PublishStatus = 'draft' | 'published' | 'scheduled';
export type AssessmentKind = 'quiz' | 'exam';
export type ExamType = 'Mid-1' | 'Mid-2' | 'Model Exam' | 'Semester End Mock' | 'Unit Test';
export type BloomsLevel = 'Remember' | 'Understand' | 'Apply' | 'Analyze' | 'Evaluate' | 'Create';

export interface McqQuestion {
  id: string;
  unitNumber: number;
  marks: number;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: Difficulty;
  bloomsLevel?: BloomsLevel;
}

export interface DescriptiveQuestion {
  id: string;
  unitNumber: number;
  marks: number;
  questionText: string;
  orChoiceText?: string;
  modelAnswer: string;
  rubricNotes?: string;
  frequencyTag?: 'Repeated' | 'High Yield' | 'Standard' | 'Model';
  difficulty: Difficulty;
  bloomsLevel?: BloomsLevel;
}

export interface Assessment {
  id: string;
  subjectId: number;
  collegeCode: string;
  kind: AssessmentKind;
  examType?: ExamType;
  title: string;
  description: string;
  unitFilter: number | null; // null = all units
  difficulty: Difficulty;
  durationMinutes: number;
  passingPercentage: number;
  status: PublishStatus;
  shuffleQuestions: boolean;
  showAiSummary: boolean;
  scheduledFor?: string;
  instructions?: string;
  mcqs: McqQuestion[];
  descriptive: DescriptiveQuestion[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusUnit {
  id: string;
  unitNumber: number;
  title: string;
  topics: string;
  keyConcepts: string[];
  hours: number;
  coMapping: string;
}

export type MaterialCategory =
  | 'Syllabus PDF'
  | 'Lecture Notes'
  | 'Slide Deck'
  | 'Lab Manual'
  | 'Solved Paper'
  | 'Formula Sheet'
  | 'Assignment'
  | 'Reference Link';

export interface StudyMaterial {
  id: string;
  subjectId: number;
  collegeCode: string;
  kind: 'syllabus' | 'note';
  category: MaterialCategory;
  title: string;
  description: string;
  unitNumber: number | null; // null = General / Full Subject
  status: 'draft' | 'published';
  fileName?: string;
  fileMimeType?: string;
  fileSizeBytes?: number;
  hasLocalBlob?: boolean; // true if stored in IndexedDB under id
  externalUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
  downloadCount: number;
}

export interface QuestionBankItem {
  id: string;
  subjectId: number;
  kind: 'mcq' | 'descriptive';
  unitNumber: number;
  marksWeight: string;
  frequencyTag: 'Repeated' | 'High Yield' | 'Standard' | 'Model';
  difficulty: Difficulty;
  bloomsLevel: BloomsLevel;
  questionText: string;
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  shortSummaryAnswer: string;
  createdAt: string;
}

export interface StudentRecord {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  collegeCode: string;
  branchCode: string;
  semesterNumber: number;
  section: string;
  isGuest?: boolean;
}

export interface AttemptAnswer {
  questionId: string;
  questionText: string;
  unitNumber: number;
  kind: 'mcq' | 'descriptive';
  maxMarks: number;
  awardedMarks: number;
  selectedOptionIndex?: number;
  correctOptionIndex?: number;
  options?: [string, string, string, string];
  writtenAnswer?: string;
  expectedSummary?: string;
  isCorrect: boolean;
}

export interface StudentAttempt {
  id: string;
  studentId: string;
  studentName: string;
  studentRollNo: string;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  collegeCode: string;
  branchCode: string;
  semesterNumber: number;
  assessmentId: string;
  assessmentTitle: string;
  attemptType: AssessmentKind;
  totalScore: number;
  maxScore: number;
  percentage: number;
  grade: string;
  gradePoints: number;
  passed: boolean;
  timeTakenSeconds: number;
  submittedAt: string;
  aiSummary?: string;
  answers: AttemptAnswer[];
}

export interface FacultyRemark {
  id: string;
  studentId: string;
  subjectId: number;
  facultyName: string;
  note: string;
  updatedAt: string;
}

export interface FacultySession {
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  collegeCode: string;
  branchCode: string;
  semesterNumber: number;
  facultyName: string;
  unlockedAt: string;
}

export interface SubjectDataBundle {
  units: SyllabusUnit[];
  textbooks: string[];
  assessments: Assessment[];
  materials: StudyMaterial[];
  questionBank: QuestionBankItem[];
}

export interface AppDatabase {
  version: number;
  subjectsData: Record<number, SubjectDataBundle>;
  students: StudentRecord[];
  attempts: StudentAttempt[];
  remarks: FacultyRemark[];
}

export type AppView =
  | { name: 'colleges' }
  | { name: 'branches'; collegeCode: string }
  | { name: 'semesters'; collegeCode: string; branchCode: string }
  | { name: 'subjects'; collegeCode: string; branchCode: string; semesterNumber: number }
  | {
      name: 'subject_detail';
      collegeCode: string;
      branchCode: string;
      semesterNumber: number;
      subjectId: number;
      tab?: SubjectTab;
    }
  | { name: 'dashboard'; studentId?: string; subjectId?: number };

export type SubjectTab = 'quizzes' | 'exams' | 'syllabus' | 'notes' | 'qb' | 'analytics';
