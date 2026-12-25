import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Lock,
  ShieldCheck,
  Search,
  BarChart3,
  BookOpen,
  FileText,
  GraduationCap,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { BRANCHES, COLLEGES, SEMESTERS, SUBJECTS, SubjectMeta } from './data/catalogData';
import {
  AppDatabase,
  AppView,
  FacultyRemark,
  FacultySession,
  StudentAttempt,
  StudentRecord,
} from './types';
import {
  clearSession,
  loadDatabase,
  loadSession,
  resetDatabase,
  saveDatabase,
  saveSession,
} from './services/storage';
import { Header } from './components/Header';
import { SubjectUnlockModal } from './components/SubjectUnlockModal';
import { SubjectWorkspace } from './components/SubjectWorkspace';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { SyncExportModal } from './components/SyncExportModal';

export function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [session, setSession] = useState<FacultySession | null>(() => loadSession());
  const [view, setView] = useState<AppView>({ name: 'colleges' });
  const [unlockTarget, setUnlockTarget] = useState<{
    subject: SubjectMeta;
    collegeCode: string;
  } | null>(null);
  const [showSync, setShowSync] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  const notify = (text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const commitDb = (updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  };

  const handleUpdateSubjectBundle = (
    subjectId: number,
    updater: (prev: AppDatabase['subjectsData'][number]) => AppDatabase['subjectsData'][number],
  ) => {
    commitDb((prev) => ({
      ...prev,
      subjectsData: {
        ...prev.subjectsData,
        [subjectId]: updater(
          prev.subjectsData[subjectId] || {
            units: [],
            textbooks: [],
            assessments: [],
            materials: [],
            questionBank: [],
          },
        ),
      },
    }));
  };

  const handleRecordAttempt = (attempt: StudentAttempt, newStudent?: StudentRecord) => {
    commitDb((prev) => ({
      ...prev,
      students: newStudent ? [...prev.students, newStudent] : prev.students,
      attempts: [attempt, ...prev.attempts],
    }));
    notify(`Recorded ${attempt.totalScore}/${attempt.maxScore} (${attempt.grade}) for ${attempt.studentName}.`);
  };

  const handleSaveRemark = (remark: FacultyRemark) => {
    commitDb((prev) => ({
      ...prev,
      remarks: [remark, ...prev.remarks],
    }));
  };

  const handleUnlock = (nextSession: FacultySession) => {
    setSession(nextSession);
    saveSession(nextSession);
    setUnlockTarget(null);
    setView({
      name: 'subject_detail',
      collegeCode: nextSession.collegeCode,
      branchCode: nextSession.branchCode,
      semesterNumber: nextSession.semesterNumber,
      subjectId: nextSession.subjectId,
    });
    notify(`Unlocked ${nextSession.subjectName} (${nextSession.subjectCode})!`);
  };

  const handleLockSession = () => {
    const code = session?.subjectCode;
    setSession(null);
    clearSession();
    if (view.name === 'subject_detail') {
      setView({
        name: 'subjects',
        collegeCode: view.collegeCode,
        branchCode: view.branchCode,
        semesterNumber: view.semesterNumber,
      });
    }
    notify(code ? `Locked ${code}. Session closed.` : 'Session locked.');
  };

  const openSubjectWithGate = (subject: SubjectMeta, collegeCode: string) => {
    if (session?.subjectId === subject.id) {
      setView({
        name: 'subject_detail',
        collegeCode,
        branchCode: subject.branchCode,
        semesterNumber: subject.semesterNumber,
        subjectId: subject.id,
      });
    } else {
      setUnlockTarget({ subject, collegeCode });
    }
  };

  // Global live stats for landing pills
  const stats = useMemo(() => {
    let assessments = 0;
    let materials = 0;
    for (const s of Object.values(db.subjectsData)) {
      assessments += s.assessments.length;
      materials += s.materials.length;
    }
    return {
      subjects: SUBJECTS.length,
      branches: BRANCHES.length,
      assessments,
      materials,
      students: db.students.length,
      attempts: db.attempts.length,
    };
  }, [db]);

  const quickSearchMatches = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    return SUBJECTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.branchCode.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [quickSearch]);

  const yearGroups = useMemo(() => {
    const map: Record<string, typeof SEMESTERS> = {};
    for (const s of SEMESTERS) {
      if (!map[s.yearLabel]) map[s.yearLabel] = [];
      map[s.yearLabel].push(s);
    }
    return Object.entries(map);
  }, []);

  const semIconBg: Record<string, string> = {
    green: '#eefbf3',
    blue: '#eff6ff',
    orange: '#fff7ed',
    pink: '#fdf2f8',
  };

  const semIcons: Record<string, string> = {
    green: '📗',
    blue: '📘',
    orange: '📙',
    pink: '📕',
  };

  return (
    <div className="app-shell">
      <Header
        view={view}
        session={session}
        onNavigate={setView}
        onLockSession={handleLockSession}
        onOpenSync={() => setShowSync(true)}
      />

      <main className={`app-main ${view.name === 'dashboard' || view.name === 'subject_detail' ? 'app-main--wide' : ''}`}>
        {/* 1. COLLEGES LANDING VIEW */}
        {view.name === 'colleges' && (
          <div>
            <div className="hero-wrap">
              <div className="hero-eyebrow">
                <Sparkles size={14} /> Subject-Password Protected Faculty Portal
              </div>
              <h1 className="hero-title">Your Faculty Command Hub</h1>
              <p className="hero-sub">
                Create active quizzes &amp; JNTU R22 examinations, upload syllabus PDFs &amp; lecture
                notes, and analyze individual student performance — strictly scoped per subject faculty.
              </p>
              <p className="hero-hint">👇 Select your college to get started — or jump straight to a subject</p>

              <div className="stat-pills-row">
                <span className="stat-pill">
                  <BookOpen size={14} color="#b86e18" /> {stats.subjects} R22 Subjects
                </span>
                <span className="stat-pill">
                  <GraduationCap size={14} color="#2563eb" /> {stats.branches} Branches
                </span>
                <span className="stat-pill">
                  <FileText size={14} color="#16a34a" /> {stats.assessments} Faculty Quizzes &amp; Exams
                </span>
                <span className="stat-pill">
                  <BarChart3 size={14} color="#ea580c" /> {stats.students} Students · {stats.attempts} Attempts
                </span>
              </div>
            </div>

            {/* Quick Subject Search Jump */}
            <div style={{ maxWidth: 560, margin: '0 auto 30px', position: 'relative' }}>
              <div className="search-box">
                <Search size={16} />
                <input
                  className="input"
                  style={{
                    padding: '12px 14px 12px 40px',
                    borderRadius: 999,
                    fontSize: 14,
                    boxShadow: 'var(--shadow-card)',
                  }}
                  placeholder="Quick jump by subject name or code (e.g., Software Engineering, CS405PC)..."
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                />
              </div>

              {quickSearchMatches.length > 0 && (
                <div
                  className="surface-card"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 25,
                    padding: 8,
                    boxShadow: 'var(--shadow-float)',
                  }}
                >
                  {quickSearchMatches.map((sub) => {
                    const unlocked = session?.subjectId === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setQuickSearch('');
                          openSubjectWithGate(sub, 'GNITC');
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          border: 'none',
                          background: 'transparent',
                          padding: '10px 12px',
                          borderRadius: 10,
                          textAlign: 'left',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--bg-amber-tint)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>
                            {sub.icon} {sub.name}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {sub.code} · {sub.branchCode} · Semester {sub.semesterNumber}
                          </div>
                        </div>
                        <span className={`badge ${unlocked ? 'badge-green' : 'badge-amber'}`}>
                          {unlocked ? <ShieldCheck size={12} /> : <Lock size={12} />}
                          {unlocked ? 'Unlocked' : 'Unlock'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="section-bar">
              <span className="section-label">Select Your College</span>
              <span className="badge badge-amber">Telangana · JNTU Hyderabad R22</span>
            </div>

            <div className="grid-4" style={{ marginBottom: 28 }}>
              {COLLEGES.map((col) => (
                <button
                  key={col.code}
                  type="button"
                  className="select-card"
                  onClick={() => setView({ name: 'branches', collegeCode: col.code })}
                >
                  <div className="select-card-icon">{col.icon}</div>
                  <div className="select-card-row">
                    <span className="select-card-title">{col.code}</span>
                    <ChevronRight size={17} className="select-card-arrow" />
                  </div>
                  <div className="select-card-desc">{col.location}</div>
                  <div className="select-card-meta">{col.description}</div>
                </button>
              ))}
            </div>

            {/* Password Rule & Quick Analytics Strip */}
            <div className="grid-2">
              <div className="surface-card" style={{ padding: 20, background: 'var(--bg-amber-tint)', borderColor: 'var(--border-amber)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Lock size={16} color="#b86e18" />
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                    Subject Faculty Password Policy
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  Every subject has its own unique lock. Enter the exact subject name in{' '}
                  <strong>UPPERCASE letters with NO spaces</strong> (keeping punctuation like{' '}
                  <code>&amp;</code>, <code>-</code>, or <code>/</code>) — e.g.,{' '}
                  <code>SOFTWAREENGINEERING</code> or <code>DISCRETEMATHEMATICS</code>. Faculty can
                  author content strictly for their unlocked subject.
                </p>
              </div>

              <div className="surface-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <BarChart3 size={16} color="#2563eb" />
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                      Individual Student Performance Dashboards
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    Inspect any student&apos;s R22 SGPA, Unit I–V accuracy, score trend, class benchmark,
                    and question-by-question exam review — with printable report cards &amp; CSV exports.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setView({ name: 'dashboard' })}
                  >
                    Open Performance Dashboard <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BRANCHES VIEW */}
        {view.name === 'branches' && (
          <div>
            <div className="section-bar">
              <span className="section-label">Select Department</span>
              <span className="badge badge-amber">{view.collegeCode} · 8 Engineering Branches</span>
            </div>

            <div className="grid-4">
              {BRANCHES.map((br) => (
                <button
                  key={br.code}
                  type="button"
                  className="select-card"
                  onClick={() =>
                    setView({
                      name: 'semesters',
                      collegeCode: view.collegeCode,
                      branchCode: br.code,
                    })
                  }
                >
                  <div className="select-card-icon" style={{ background: `${br.accentColor}15` }}>
                    {br.icon}
                  </div>
                  <div className="select-card-row">
                    <span className="select-card-title">{br.code}</span>
                    <ChevronRight size={17} className="select-card-arrow" />
                  </div>
                  <div className="select-card-desc">{br.name}</div>
                  <div className="select-card-meta">{br.subjectCount} R22 subjects</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3. SEMESTERS VIEW */}
        {view.name === 'semesters' && (
          <div>
            <div className="section-bar" style={{ marginBottom: 22 }}>
              <span className="section-label">Select Semester</span>
              <span className="badge badge-amber">
                {view.collegeCode} · {view.branchCode} · JNTU R22 (8 Semesters)
              </span>
            </div>

            {yearGroups.map(([yearLabel, sems]) => (
              <div key={yearLabel} className="year-group">
                <div className="year-label">{yearLabel}</div>
                <div className="grid-2">
                  {sems.map((sem) => {
                    const subs = SUBJECTS.filter(
                      (s) => s.branchCode === view.branchCode && s.semesterNumber === sem.number,
                    );
                    const totalCreated = subs.reduce(
                      (acc, s) => acc + (db.subjectsData[s.id]?.assessments.length || 0),
                      0,
                    );
                    const totalNotes = subs.reduce(
                      (acc, s) => acc + (db.subjectsData[s.id]?.materials.length || 0),
                      0,
                    );
                    return (
                      <button
                        key={sem.number}
                        type="button"
                        className="sem-card"
                        onClick={() =>
                          setView({
                            name: 'subjects',
                            collegeCode: view.collegeCode,
                            branchCode: view.branchCode,
                            semesterNumber: sem.number,
                          })
                        }
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 12,
                              background: semIconBg[sem.colorKey] || 'var(--bg-amber-tint)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 20,
                            }}
                          >
                            {semIcons[sem.colorKey] || '📘'}
                          </div>
                          <div>
                            <div className="sem-card-title">{sem.label}</div>
                            <div className="sem-card-sub">
                              {subs.length} subject{subs.length === 1 ? '' : 's'} ·{' '}
                              {totalCreated} quiz/exam{totalCreated === 1 ? '' : 's'} ·{' '}
                              {totalNotes} syllabus/note{totalNotes === 1 ? '' : 's'}
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={17} color="#9a8f7f" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4. SUBJECTS VIEW */}
        {view.name === 'subjects' && (() => {
          const sem = SEMESTERS.find((s) => s.number === view.semesterNumber);
          const list = SUBJECTS.filter(
            (s) => s.branchCode === view.branchCode && s.semesterNumber === view.semesterNumber,
          );
          return (
            <div>
              <div className="section-bar">
                <span className="section-label">Select Subject to Unlock &amp; Manage</span>
                <span className="badge badge-amber">
                  JNTU R22 · {view.branchCode} · {sem?.label} ({sem?.r22Tag})
                </span>
              </div>

              <div className="info-banner" style={{ marginBottom: 18 }}>
                <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  Click any subject to enter its faculty workspace. Each subject requires its own
                  password: the <strong>exact subject name in UPPERCASE with no spaces</strong>.
                </div>
              </div>

              {list.length === 0 ? (
                <div className="empty-card">
                  <h3>No subjects mapped to this semester in R22 catalog</h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      setView({
                        name: 'semesters',
                        collegeCode: view.collegeCode,
                        branchCode: view.branchCode,
                      })
                    }
                  >
                    Back to Semesters
                  </button>
                </div>
              ) : (
                <div className="grid-3">
                  {list.map((sub) => {
                    const bundle = db.subjectsData[sub.id];
                    const quizCount = bundle?.assessments.filter((a) => a.kind === 'quiz').length || 0;
                    const examCount = bundle?.assessments.filter((a) => a.kind === 'exam').length || 0;
                    const matCount = bundle?.materials.length || 0;
                    const isUnlocked = session?.subjectId === sub.id;

                    return (
                      <button
                        key={sub.id}
                        type="button"
                        className={`select-card ${isUnlocked ? 'select-card--unlocked' : ''}`}
                        onClick={() => openSubjectWithGate(sub, view.collegeCode)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                          <div className="select-card-icon" style={{ background: `${sub.accentColor}15` }}>
                            {sub.icon}
                          </div>
                          <span className={`badge ${isUnlocked ? 'badge-green' : 'badge-amber'}`}>
                            {isUnlocked ? <ShieldCheck size={12} /> : <Lock size={12} />}
                            {isUnlocked ? 'Unlocked' : 'Locked'}
                          </span>
                        </div>
                        <div className="select-card-row">
                          <span className="select-card-title">{sub.name}</span>
                          <ChevronRight size={17} className="select-card-arrow" />
                        </div>
                        <div className="select-card-desc">
                          {sub.code} · {sub.credits} Credits · {sub.subjectType}
                        </div>
                        <div className="select-card-meta">
                          {quizCount} quiz{quizCount === 1 ? '' : 'zes'} · {examCount} exam
                          {examCount === 1 ? '' : 's'} · {matCount} file{matCount === 1 ? '' : 's'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* 5. SUBJECT WORKSPACE (STRICT PASSWORD-GATED) */}
        {view.name === 'subject_detail' && (() => {
          const subject = SUBJECTS.find((s) => s.id === view.subjectId);
          if (!subject) return null;
          return (
            <SubjectWorkspace
              subject={subject}
              collegeCode={view.collegeCode}
              db={db}
              session={session}
              initialTab={view.tab}
              onRequestUnlock={() => setUnlockTarget({ subject, collegeCode: view.collegeCode })}
              onLockSession={handleLockSession}
              onUpdateSubjectBundle={handleUpdateSubjectBundle}
              onRecordAttempt={handleRecordAttempt}
              onSaveRemark={handleSaveRemark}
              notify={notify}
            />
          );
        })()}

        {/* 6. GLOBAL STUDENT PERFORMANCE DASHBOARD */}
        {view.name === 'dashboard' && (
          <PerformanceDashboard
            db={db}
            session={session}
            initialStudentId={view.studentId}
            onSaveRemark={handleSaveRemark}
            notify={notify}
          />
        )}
      </main>

      <footer className="site-footer no-print">
        <strong>&ldquo;with love GNITC 💗 Faculty Portal&rdquo;</strong>
        <span className="footer-sep">|</span>
        <span className="footer-tagline">HOD : Dr. Geeta Tripathi — Smart teaching, zero stress.</span>
      </footer>

      {/* Floating Quick Action Pill */}
      {session && view.name !== 'subject_detail' && (
        <button
          type="button"
          className="floating-pill no-print"
          onClick={() =>
            setView({
              name: 'subject_detail',
              collegeCode: session.collegeCode,
              branchCode: session.branchCode,
              semesterNumber: session.semesterNumber,
              subjectId: session.subjectId,
            })
          }
        >
          <ShieldCheck size={15} color="#4ade80" />
          <span>Resume {session.subjectCode}</span>
        </button>
      )}

      {/* Password Unlock Modal */}
      {unlockTarget && (
        <SubjectUnlockModal
          subject={unlockTarget.subject}
          collegeCode={unlockTarget.collegeCode}
          currentSession={session}
          onUnlock={handleUnlock}
          onClose={() => setUnlockTarget(null)}
        />
      )}

      {/* Sync / Export / Backup Modal */}
      {showSync && (
        <SyncExportModal
          db={db}
          session={session}
          onImportDatabase={(next) => {
            setDb(next);
            saveDatabase(next);
          }}
          onResetAll={async () => {
            const fresh = await resetDatabase();
            setDb(fresh);
            setSession(null);
            setView({ name: 'colleges' });
            notify('Reset workspace to sample GNITC R22 data.');
          }}
          onClose={() => setShowSync(false)}
          notify={notify}
        />
      )}

      {/* Toast Stack */}
      <div className="toast-container no-print">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <CheckCircle2 size={16} color="#4ade80" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
