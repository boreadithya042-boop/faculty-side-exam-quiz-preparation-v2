import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  Printer,
  Clock,
  HelpCircle,
  Target,
  Sparkles,
  Copy,
  Lock,
  ShieldCheck,
  FileText,
  BookOpen,
  BarChart3,
  Zap,
  ClipboardList,
  Lightbulb,
} from 'lucide-react';
import {
  AppDatabase,
  Assessment,
  FacultyRemark,
  FacultySession,
  QuestionBankItem,
  StudentAttempt,
  StudentRecord,
  StudyMaterial,
  SubjectTab,
  SyllabusUnit,
} from '../types';
import { SEMESTERS, SubjectMeta } from '../data/catalogData';
import { safeId } from '../utils/grading';
import { AssessmentEditorModal } from './AssessmentEditorModal';
import { StudentPreviewModal } from './StudentPreviewModal';
import { MaterialManager } from './MaterialManager';
import { QuestionBankTab } from './QuestionBankTab';
import { PerformanceDashboard } from './PerformanceDashboard';
import { RecordScoreModal } from './RecordScoreModal';

interface SubjectWorkspaceProps {
  subject: SubjectMeta;
  collegeCode: string;
  db: AppDatabase;
  session: FacultySession | null;
  initialTab?: SubjectTab;
  onRequestUnlock: () => void;
  onLockSession: () => void;
  onUpdateSubjectBundle: (
    subjectId: number,
    updater: (prev: AppDatabase['subjectsData'][number]) => AppDatabase['subjectsData'][number],
  ) => void;
  onRecordAttempt: (attempt: StudentAttempt, newStudent?: StudentRecord) => void;
  onSaveRemark: (remark: FacultyRemark) => void;
  notify: (msg: string) => void;
}

export const SubjectWorkspace: React.FC<SubjectWorkspaceProps> = ({
  subject,
  collegeCode,
  db,
  session,
  initialTab = 'quizzes',
  onRequestUnlock,
  onLockSession,
  onUpdateSubjectBundle,
  onRecordAttempt,
  onSaveRemark,
  notify,
}) => {
  const [tab, setTab] = useState<SubjectTab>(initialTab);
  const [editorState, setEditorState] = useState<{
    kind: 'quiz' | 'exam';
    initial: Assessment | null;
  } | null>(null);
  const [previewState, setPreviewState] = useState<{
    assessment: Assessment;
    mode: 'interactive' | 'paper';
  } | null>(null);
  const [showRecordScore, setShowRecordScore] = useState(false);

  const isAuthorized = session?.subjectId === subject.id;
  const bundle = db.subjectsData[subject.id] || {
    units: [],
    textbooks: [],
    assessments: [],
    materials: [],
    questionBank: [],
  };
  const sem = SEMESTERS.find((s) => s.number === subject.semesterNumber);
  const quizzes = bundle.assessments.filter((a) => a.kind === 'quiz');
  const exams = bundle.assessments.filter((a) => a.kind === 'exam');
  const syllabusFiles = bundle.materials.filter((m) => m.kind === 'syllabus');
  const noteFiles = bundle.materials.filter((m) => m.kind === 'note');
  const subjectAttempts = db.attempts.filter((a) => a.subjectId === subject.id);

  // Strict Subject-Scoped Lock Gate
  if (!isAuthorized) {
    return (
      <div className="surface-card" style={{ maxWidth: 680, margin: '28px auto', textAlign: 'center', padding: 40 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: 'var(--bg-amber-soft)',
            border: '1px solid var(--border-amber)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}
        >
          <Lock size={28} color="#b86e18" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <span className="badge badge-amber">{subject.code}</span>
          <span className="badge badge-blue">{subject.branchCode}</span>
          <span className="badge">{sem?.label || `Semester ${subject.semesterNumber}`}</span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: '0 0 8px' }}>
          {subject.name} is Password-Protected
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.55, maxWidth: 500, margin: '0 auto 20px' }}>
          To ensure strict subject ownership, only the faculty assigned to{' '}
          <strong>{subject.name}</strong> can create exams, quizzes, upload syllabus/notes, or view
          authoring controls for this course.
        </p>

        {session && (
          <div className="info-banner" style={{ textAlign: 'left', marginBottom: 18 }}>
            <div>
              Currently unlocked for{' '}
              <strong>
                {session.subjectName} ({session.subjectCode})
              </strong>
              . Unlocking {subject.code} will switch your session and lock {session.subjectCode}.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-amber" onClick={onRequestUnlock}>
            <Lock size={15} /> Enter {subject.code} Subject Password
          </button>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 18 }}>
          Password rule: Exact subject name in <strong>UPPERCASE</strong> letters with no spaces.
        </p>
      </div>
    );
  }

  const handleSaveAssessment = (assessment: Assessment) => {
    onUpdateSubjectBundle(subject.id, (prev) => {
      const exists = prev.assessments.some((a) => a.id === assessment.id);
      return {
        ...prev,
        assessments: exists
          ? prev.assessments.map((a) => (a.id === assessment.id ? assessment : a))
          : [assessment, ...prev.assessments],
      };
    });
    setEditorState(null);
    notify(
      `${assessment.kind === 'quiz' ? 'Quiz' : 'Examination'} "${assessment.title}" saved (${assessment.status})!`,
    );
  };

  const handleDeleteAssessment = (item: Assessment) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      assessments: prev.assessments.filter((a) => a.id !== item.id),
    }));
    notify(`Deleted "${item.title}".`);
  };

  const handleDuplicateAssessment = (item: Assessment) => {
    const now = new Date().toISOString();
    const copy: Assessment = {
      ...item,
      id: safeId(item.kind),
      title: `${item.title} (Copy)`,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      assessments: [copy, ...prev.assessments],
    }));
    notify('Duplicated as draft.');
  };

  const handleToggleAssessmentStatus = (item: Assessment) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      assessments: prev.assessments.map((a) =>
        a.id === item.id ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() } : a,
      ),
    }));
    notify(`"${item.title}" is now ${nextStatus}.`);
  };

  const handleSaveMaterial = (mat: StudyMaterial) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      materials: [mat, ...prev.materials],
    }));
  };

  const handleDeleteMaterial = (id: string) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
    }));
  };

  const handleToggleMaterialPublish = (id: string) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === id ? { ...m, status: m.status === 'published' ? 'draft' : 'published' } : m,
      ),
    }));
  };

  const handleIncrementDownload = (id: string) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === id ? { ...m, downloadCount: m.downloadCount + 1 } : m,
      ),
    }));
  };

  const handleUpdateUnits = (units: SyllabusUnit[], textbooks: string[]) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      units,
      textbooks,
    }));
  };

  const handleSaveQbItem = (item: QuestionBankItem) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      questionBank: [item, ...prev.questionBank],
    }));
    notify('Added question to Question Bank.');
  };

  const handleDeleteQbItem = (id: string) => {
    onUpdateSubjectBundle(subject.id, (prev) => ({
      ...prev,
      questionBank: prev.questionBank.filter((q) => q.id !== id),
    }));
    notify('Removed question from Question Bank.');
  };

  const renderAssessmentGrid = (list: Assessment[], kind: 'quiz' | 'exam') => {
    return (
      <div>
        <div className="toolbar">
          <span className="section-label">
            {kind === 'quiz'
              ? `Active Quizzes (${list.length})`
              : `Subject Examinations (${list.length})`}
          </span>
          <button
            type="button"
            className="btn btn-amber btn-sm"
            onClick={() => setEditorState({ kind, initial: null })}
          >
            <Plus size={15} /> Create {kind === 'quiz' ? 'Active Quiz' : 'Subject Exam'}
          </button>
        </div>

        {list.length === 0 ? (
          <div className="empty-card">
            <h3>No {kind === 'quiz' ? 'active quizzes' : 'subject examinations'} created yet</h3>
            <p>
              Create JNTU R22 {kind === 'quiz' ? 'MCQ concept quizzes with instant AI explanations' : 'Part A + Part B Model / Mid examinations with Either-Or choices'}{' '}
              for <strong>{subject.name}</strong> students.
            </p>
            <button
              type="button"
              className="btn btn-amber btn-sm"
              onClick={() => setEditorState({ kind, initial: null })}
            >
              <Plus size={14} /> Create First {kind === 'quiz' ? 'Quiz' : 'Exam'}
            </button>
          </div>
        ) : (
          <div className="grid-2">
            {list.map((item) => {
              const mcqMarks = item.mcqs.reduce((s, q) => s + q.marks, 0);
              const descMarks = item.descriptive.reduce((s, q) => s + q.marks, 0);
              const totalMarks = mcqMarks + descMarks;
              const attemptsCount = subjectAttempts.filter(
                (a) => a.assessmentId === item.id || a.assessmentTitle === item.title,
              ).length;

              return (
                <div key={item.id} className="assessment-card">
                  <div className="assessment-card-top">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span
                        className={`badge ${
                          item.status === 'published'
                            ? 'badge-green'
                            : item.status === 'scheduled'
                              ? 'badge-blue'
                              : 'badge-orange'
                        }`}
                      >
                        • {item.status === 'published' ? 'Live / Published' : item.status === 'scheduled' ? 'Scheduled' : 'Draft'}
                      </span>
                      {item.examType && <span className="badge badge-purple">{item.examType}</span>}
                      <span className="badge badge-amber">{item.difficulty}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => handleToggleAssessmentStatus(item)}
                    >
                      {item.status === 'published' ? 'Move to Draft' : 'Publish'}
                    </button>
                  </div>

                  <h3 className="assessment-title">{item.title}</h3>
                  <p className="assessment-desc">{item.description}</p>

                  <div className="assessment-meta">
                    <span>
                      <HelpCircle size={13} /> {item.mcqs.length} MCQs
                      {item.descriptive.length > 0 ? ` + ${item.descriptive.length} Desc.` : ''}
                    </span>
                    <span>
                      <Clock size={13} /> {item.durationMinutes} mins
                    </span>
                    <span>
                      <Target size={13} /> {totalMarks} marks
                    </span>
                    {item.showAiSummary && (
                      <span>
                        <Sparkles size={13} color="#b86e18" /> AI Summary
                      </span>
                    )}
                  </div>

                  <div className="assessment-footer">
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {attemptsCount} student attempt{attemptsCount === 1 ? '' : 's'}
                    </span>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => setPreviewState({ assessment: item, mode: 'interactive' })}
                        title="Preview as student"
                      >
                        <Eye size={13} /> Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => setPreviewState({ assessment: item, mode: 'paper' })}
                        title="Print Question Paper"
                      >
                        <Printer size={13} /> Paper
                      </button>
                      <button
                        type="button"
                        className="btn btn-amber-soft btn-xs"
                        onClick={() => setEditorState({ kind: item.kind, initial: item })}
                      >
                        <Edit3 size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => handleDuplicateAssessment(item)}
                        title="Duplicate"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-xs"
                        onClick={() => handleDeleteAssessment(item)}
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Subject Header Banner (matching Screenshot 5!) */}
      <div className="surface-card" style={{ marginBottom: 6 }}>
        <div className="subject-hero">
          <div className="subject-hero-left">
            <div
              className="subject-hero-icon"
              style={{ background: `${subject.accentColor}15` }}
            >
              {subject.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 className="subject-hero-title">{subject.name}</h1>
              <div className="subject-hero-tags">
                <span className="badge badge-amber">{subject.code}</span>
                <span className="badge badge-blue">{subject.subjectType}</span>
                <span className="badge">{subject.credits} Credits</span>
                <span className="badge badge-green">
                  {sem?.label} ({sem?.r22Tag})
                </span>
                <span className="badge badge-green">
                  <ShieldCheck size={12} /> Unlocked · {session.facultyName}
                </span>
              </div>
              <p className="subject-hero-desc">{subject.description}</p>
            </div>
          </div>

          <div className="subject-hero-actions no-print">
            <button
              type="button"
              className="btn btn-amber btn-sm"
              onClick={() => setEditorState({ kind: 'exam', initial: null })}
            >
              <Plus size={14} /> New Exam
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setEditorState({ kind: 'quiz', initial: null })}
            >
              <Plus size={14} /> New Quiz
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onLockSession}
              title="Lock subject & switch faculty"
            >
              <Lock size={14} /> Lock
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Bar (extending Screenshot 5 cleanly with Notes & Student Analytics) */}
      <div className="tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'quizzes' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('quizzes')}
        >
          <Zap size={15} color="#d9912b" /> Active Quizzes <span className="tab-count">{quizzes.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'exams' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('exams')}
        >
          <ClipboardList size={15} color="#2563eb" /> Subject Examination{' '}
          <span className="tab-count">{exams.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'syllabus' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('syllabus')}
        >
          <BookOpen size={15} color="#16a34a" /> Syllabus &amp; Units{' '}
          <span className="tab-count">{syllabusFiles.length + bundle.units.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'notes' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('notes')}
        >
          <FileText size={15} color="#ea580c" /> Lecture Notes{' '}
          <span className="tab-count">{noteFiles.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'qb' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('qb')}
        >
          <Lightbulb size={15} color="#7c3aed" /> Question Bank{' '}
          <span className="tab-count">{bundle.questionBank.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${tab === 'analytics' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('analytics')}
        >
          <BarChart3 size={15} color="#b86e18" /> Student Analytics{' '}
          <span className="tab-count">{subjectAttempts.length}</span>
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'quizzes' && renderAssessmentGrid(quizzes, 'quiz')}
      {tab === 'exams' && renderAssessmentGrid(exams, 'exam')}
      {tab === 'syllabus' && (
        <MaterialManager
          mode="syllabus"
          subject={subject}
          collegeCode={collegeCode}
          facultyName={session.facultyName}
          units={bundle.units}
          textbooks={bundle.textbooks}
          materials={bundle.materials}
          onSaveMaterial={handleSaveMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onTogglePublish={handleToggleMaterialPublish}
          onIncrementDownload={handleIncrementDownload}
          onUpdateUnits={handleUpdateUnits}
          notify={notify}
        />
      )}
      {tab === 'notes' && (
        <MaterialManager
          mode="note"
          subject={subject}
          collegeCode={collegeCode}
          facultyName={session.facultyName}
          units={bundle.units}
          textbooks={bundle.textbooks}
          materials={bundle.materials}
          onSaveMaterial={handleSaveMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onTogglePublish={handleToggleMaterialPublish}
          onIncrementDownload={handleIncrementDownload}
          onUpdateUnits={handleUpdateUnits}
          notify={notify}
        />
      )}
      {tab === 'qb' && (
        <QuestionBankTab
          subject={subject}
          items={bundle.questionBank}
          onSaveItem={handleSaveQbItem}
          onDeleteItem={handleDeleteQbItem}
        />
      )}
      {tab === 'analytics' && (
        <PerformanceDashboard
          db={db}
          session={session}
          lockedSubjectId={subject.id}
          onSaveRemark={onSaveRemark}
          onOpenRecordScore={() => setShowRecordScore(true)}
          notify={notify}
        />
      )}

      {/* Modals */}
      {editorState && (
        <AssessmentEditorModal
          subject={subject}
          collegeCode={collegeCode}
          facultyName={session.facultyName}
          kind={editorState.kind}
          initial={editorState.initial}
          questionBank={bundle.questionBank}
          onSave={handleSaveAssessment}
          onClose={() => setEditorState(null)}
        />
      )}

      {previewState && (
        <StudentPreviewModal
          assessment={previewState.assessment}
          subject={subject}
          initialMode={previewState.mode}
          onClose={() => setPreviewState(null)}
        />
      )}

      {showRecordScore && (
        <RecordScoreModal
          subject={subject}
          collegeCode={collegeCode}
          students={db.students}
          assessments={bundle.assessments}
          onRecord={(att, newStu) => {
            onRecordAttempt(att, newStu);
            setShowRecordScore(false);
          }}
          onClose={() => setShowRecordScore(false)}
        />
      )}
    </div>
  );
};
