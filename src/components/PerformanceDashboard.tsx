import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  Printer,
  Search,
  User,
  Users,
  X,
  XCircle,
  MessageSquarePlus,
  Plus,
} from 'lucide-react';
import {
  AppDatabase,
  FacultyRemark,
  FacultySession,
  StudentAttempt,
} from '../types';
import { SUBJECTS } from '../data/catalogData';
import {
  R22_GRADE_SCALE,
  accuracyColor,
  computeR22Grade,
  csvEscape,
  downloadTextFile,
  formatDateShort,
  formatDateTime,
  formatDuration,
  safeId,
} from '../utils/grading';

interface PerformanceDashboardProps {
  db: AppDatabase;
  session: FacultySession | null;
  lockedSubjectId?: number; // when embedded inside a subject workspace
  initialStudentId?: string;
  onSaveRemark: (remark: FacultyRemark) => void;
  onOpenRecordScore?: () => void;
  notify: (msg: string) => void;
}

const PIE_COLORS = ['#b86e18', '#2563eb', '#16a34a', '#7c3aed'];

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  db,
  session,
  lockedSubjectId,
  initialStudentId,
  onSaveRemark,
  onOpenRecordScore,
  notify,
}) => {
  const [mode, setMode] = useState<'student' | 'cohort'>(
    initialStudentId ? 'student' : lockedSubjectId ? 'cohort' : 'student',
  );
  const [subjectScope, setSubjectScope] = useState<string>(
    lockedSubjectId ? String(lockedSubjectId) : 'ALL',
  );
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'DISTINCTION' | 'PASS' | 'RISK'>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || db.students.find((s) => !s.isGuest)?.id || db.students[0]?.id || '',
  );
  const [inspectAttempt, setInspectAttempt] = useState<StudentAttempt | null>(null);
  const [remarkDraft, setRemarkDraft] = useState('');

  const effectiveSubjectId = lockedSubjectId ?? (subjectScope === 'ALL' ? undefined : Number(subjectScope));
  const scopedSubject = effectiveSubjectId ? SUBJECTS.find((s) => s.id === effectiveSubjectId) : undefined;

  // All attempts inside current subject scope
  const scopedAttempts = useMemo(() => {
    return db.attempts
      .filter((a) => (effectiveSubjectId ? a.subjectId === effectiveSubjectId : true))
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [db.attempts, effectiveSubjectId]);

  // Helper to compute unit accuracy from attempts
  const computeUnitAccuracy = (atts: StudentAttempt[]) => {
    return [1, 2, 3, 4, 5].map((u) => {
      let earned = 0;
      let max = 0;
      let qCount = 0;
      for (const att of atts) {
        for (const ans of att.answers) {
          if (ans.unitNumber === u) {
            earned += ans.awardedMarks;
            max += ans.maxMarks;
            qCount += 1;
          }
        }
      }
      const accuracy = max > 0 ? Math.round((earned / max) * 1000) / 10 : 0;
      return {
        unit: `Unit ${u}`,
        unitNumber: u,
        accuracy,
        questions: qCount,
        hasData: max > 0,
      };
    });
  };

  // Compute class average per subject for comparison
  const classAvgBySubject = useMemo(() => {
    const map: Record<number, { sum: number; count: number }> = {};
    for (const a of db.attempts) {
      if (!map[a.subjectId]) map[a.subjectId] = { sum: 0, count: 0 };
      map[a.subjectId].sum += a.percentage;
      map[a.subjectId].count += 1;
    }
    const avg: Record<number, number> = {};
    for (const [sid, val] of Object.entries(map)) {
      avg[Number(sid)] = Math.round((val.sum / val.count) * 10) / 10;
    }
    return avg;
  }, [db.attempts]);

  // Cohort summary per student
  const studentRows = useMemo(() => {
    return db.students
      .map((st) => {
        const atts = scopedAttempts.filter((a) => a.studentId === st.id);
        const avgPct =
          atts.length > 0
            ? Math.round((atts.reduce((s, a) => s + a.percentage, 0) / atts.length) * 10) / 10
            : 0;
        const bestPct = atts.length > 0 ? Math.max(...atts.map((a) => a.percentage)) : 0;
        const passRate =
          atts.length > 0
            ? Math.round((atts.filter((a) => a.passed).length / atts.length) * 1000) / 10
            : 0;
        const totalSecs = atts.reduce((s, a) => s + a.timeTakenSeconds, 0);
        const grade = computeR22Grade(avgPct);
        const sgpa =
          atts.length > 0
            ? Math.round((atts.reduce((s, a) => s + a.gradePoints, 0) / atts.length) * 100) / 100
            : 0;
        return {
          student: st,
          attempts: atts.length,
          avgPct,
          bestPct,
          passRate,
          totalSecs,
          grade,
          sgpa,
          lastAttemptAt: atts[0]?.submittedAt || null,
        };
      })
      .filter((row) => (effectiveSubjectId ? row.attempts > 0 : true))
      .filter((row) => {
        if (tierFilter === 'DISTINCTION') return row.attempts > 0 && row.avgPct >= 75;
        if (tierFilter === 'PASS') return row.attempts > 0 && row.avgPct >= 40 && row.avgPct < 75;
        if (tierFilter === 'RISK') return row.attempts > 0 && row.avgPct < 40;
        return true;
      })
      .filter((row) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          row.student.name.toLowerCase().includes(q) ||
          row.student.rollNo.toLowerCase().includes(q) ||
          row.student.section.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.avgPct - a.avgPct);
  }, [db.students, scopedAttempts, effectiveSubjectId, tierFilter, search]);

  // Cohort-wide metrics
  const cohortKpis = useMemo(() => {
    const activeStudents = new Set(scopedAttempts.map((a) => a.studentId)).size;
    const avgPct =
      scopedAttempts.length > 0
        ? Math.round((scopedAttempts.reduce((s, a) => s + a.percentage, 0) / scopedAttempts.length) * 10) / 10
        : 0;
    const passRate =
      scopedAttempts.length > 0
        ? Math.round((scopedAttempts.filter((a) => a.passed).length / scopedAttempts.length) * 1000) / 10
        : 0;
    const atRiskCount = studentRows.filter((r) => r.attempts > 0 && r.avgPct < 40).length;
    const highest = scopedAttempts.length > 0 ? Math.max(...scopedAttempts.map((a) => a.percentage)) : 0;
    return {
      activeStudents,
      totalAttempts: scopedAttempts.length,
      avgPct,
      passRate,
      atRiskCount,
      highest,
      grade: computeR22Grade(avgPct),
    };
  }, [scopedAttempts, studentRows]);

  const cohortGrades = useMemo(() => {
    return R22_GRADE_SCALE.map((g) => ({
      grade: g.grade,
      count: scopedAttempts.filter((a) => a.grade === g.grade).length,
      color: g.color,
    }));
  }, [scopedAttempts]);

  const cohortUnits = useMemo(() => computeUnitAccuracy(scopedAttempts), [scopedAttempts]);

  // Selected individual student analytics
  const selectedStudent =
    db.students.find((s) => s.id === selectedStudentId) || db.students[0] || null;
  const studentAttempts = useMemo(() => {
    if (!selectedStudent) return [];
    return scopedAttempts.filter((a) => a.studentId === selectedStudent.id);
  }, [scopedAttempts, selectedStudent]);

  const studentUnits = useMemo(() => computeUnitAccuracy(studentAttempts), [studentAttempts]);

  const studentTrend = useMemo(() => {
    return [...studentAttempts]
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
      .map((a) => ({
        label: `${a.subjectCode.slice(-4)} · ${new Date(a.submittedAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        })}`,
        percentage: a.percentage,
        title: a.assessmentTitle,
        grade: a.grade,
      }));
  }, [studentAttempts]);

  const studentSubjects = useMemo(() => {
    const bySub: Record<number, StudentAttempt[]> = {};
    for (const a of studentAttempts) {
      if (!bySub[a.subjectId]) bySub[a.subjectId] = [];
      bySub[a.subjectId].push(a);
    }
    return Object.entries(bySub)
      .map(([sid, atts]) => {
        const subId = Number(sid);
        const sub = SUBJECTS.find((s) => s.id === subId);
        const avg = Math.round((atts.reduce((s, a) => s + a.percentage, 0) / atts.length) * 10) / 10;
        const best = Math.max(...atts.map((a) => a.percentage));
        const passRate = Math.round((atts.filter((a) => a.passed).length / atts.length) * 1000) / 10;
        const grade = computeR22Grade(avg);
        return {
          subjectId: subId,
          subjectCode: sub?.code || atts[0].subjectCode,
          subjectName: sub?.name || atts[0].subjectName,
          credits: sub?.credits ?? 3.0,
          attempts: atts.length,
          avg,
          classAvg: classAvgBySubject[subId] ?? avg,
          best,
          passRate,
          grade,
        };
      })
      .sort((a, b) => b.avg - a.avg);
  }, [studentAttempts, classAvgBySubject]);

  const studentTypeBreakdown = useMemo(() => {
    const quizAtts = studentAttempts.filter((a) => a.attemptType === 'quiz');
    const examAtts = studentAttempts.filter((a) => a.attemptType === 'exam');
    return [
      {
        name: 'Active Quizzes',
        value: quizAtts.length,
        avg: quizAtts.length
          ? Math.round((quizAtts.reduce((s, a) => s + a.percentage, 0) / quizAtts.length) * 10) / 10
          : 0,
      },
      {
        name: 'Subject Exams',
        value: examAtts.length,
        avg: examAtts.length
          ? Math.round((examAtts.reduce((s, a) => s + a.percentage, 0) / examAtts.length) * 10) / 10
          : 0,
      },
    ].filter((x) => x.value > 0);
  }, [studentAttempts]);

  const studentKpis = useMemo(() => {
    const totalAttempts = studentAttempts.length;
    const totalTimeMin =
      Math.round((studentAttempts.reduce((s, a) => s + a.timeTakenSeconds, 0) / 60) * 10) / 10;
    const avgPct =
      totalAttempts > 0
        ? Math.round((studentAttempts.reduce((s, a) => s + a.percentage, 0) / totalAttempts) * 10) / 10
        : 0;
    const passRate =
      totalAttempts > 0
        ? Math.round((studentAttempts.filter((a) => a.passed).length / totalAttempts) * 1000) / 10
        : 0;
    const totalCredits = studentSubjects.reduce((s, x) => s + x.credits, 0);
    const weightedPoints = studentSubjects.reduce((s, x) => s + x.grade.points * x.credits, 0);
    const sgpa = totalCredits > 0 ? Math.round((weightedPoints / totalCredits) * 100) / 100 : 0;
    const grade = computeR22Grade(avgPct);
    const bestSub = studentSubjects[0] || null;
    const weakUnit = [...studentUnits]
      .filter((u) => u.hasData)
      .sort((a, b) => a.accuracy - b.accuracy)[0] || null;
    return { totalAttempts, totalTimeMin, avgPct, passRate, sgpa, grade, bestSub, weakUnit };
  }, [studentAttempts, studentSubjects, studentUnits]);

  const studentRemarks = useMemo(() => {
    if (!selectedStudent) return [];
    return db.remarks
      .filter(
        (r) =>
          r.studentId === selectedStudent.id &&
          (effectiveSubjectId ? r.subjectId === effectiveSubjectId : true),
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [db.remarks, selectedStudent, effectiveSubjectId]);

  const exportCohortCsv = () => {
    const rows = [
      ['Roll No', 'Student Name', 'Branch', 'Sem', 'Section', 'Attempts', 'Avg %', 'Best %', 'Pass Rate %', 'R22 Grade', 'Est SGPA'],
      ...studentRows.map((r) => [
        r.student.rollNo,
        r.student.name,
        r.student.branchCode,
        r.student.semesterNumber,
        r.student.section,
        r.attempts,
        r.avgPct,
        r.bestPct,
        r.passRate,
        r.grade.grade,
        r.sgpa,
      ]),
    ];
    downloadTextFile(
      `${scopedSubject ? scopedSubject.code : 'GNITC_ALL'}_cohort_performance.csv`,
      rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
      'text/csv;charset=utf-8',
    );
    notify('Cohort CSV report exported.');
  };

  const exportStudentCsv = () => {
    if (!selectedStudent) return;
    const rows = [
      ['Student', 'Roll No', 'Subject Code', 'Subject', 'Assessment', 'Type', 'Score', 'Max', 'Percentage', 'Grade', 'Status', 'Submitted At'],
      ...studentAttempts.map((a) => [
        selectedStudent.name,
        selectedStudent.rollNo,
        a.subjectCode,
        a.subjectName,
        a.assessmentTitle,
        a.attemptType,
        a.totalScore,
        a.maxScore,
        a.percentage,
        a.grade,
        a.passed ? 'Pass' : 'Fail',
        a.submittedAt,
      ]),
    ];
    downloadTextFile(
      `${selectedStudent.rollNo}_performance_report.csv`,
      rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
      'text/csv;charset=utf-8',
    );
    notify(`Exported ${selectedStudent.rollNo} report CSV.`);
  };

  const handleSaveRemark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !remarkDraft.trim()) return;
    const targetSubId = effectiveSubjectId || session?.subjectId;
    if (!targetSubId) {
      notify('Unlock a subject to save subject-specific faculty remarks.');
      return;
    }
    onSaveRemark({
      id: safeId('rem'),
      studentId: selectedStudent.id,
      subjectId: targetSubId,
      facultyName: session?.facultyName || 'Faculty Mentor',
      note: remarkDraft.trim(),
      updatedAt: new Date().toISOString(),
    });
    setRemarkDraft('');
    notify('Faculty remark saved to student profile.');
  };

  const subjectsWithAttempts = useMemo(() => {
    const ids = new Set(db.attempts.map((a) => a.subjectId));
    return SUBJECTS.filter((s) => ids.has(s.id));
  }, [db.attempts]);

  return (
    <div>
      {/* Header Row */}
      <div className="section-bar" style={{ marginBottom: 18 }}>
        <div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: lockedSubjectId ? 22 : 28,
              fontWeight: 800,
              margin: '0 0 4px',
              letterSpacing: '-0.025em',
            }}
          >
            {scopedSubject
              ? `${scopedSubject.name} — Student Performance`
              : 'Student Performance Analytics Dashboard'}
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            JNTU R22 grading, individual student mastery, weak-unit detection &amp; cohort comparison.
          </p>
        </div>

        <div className="toolbar-group no-print">
          <button
            type="button"
            className={`btn btn-sm ${mode === 'student' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => setMode('student')}
          >
            <User size={14} /> Particular Student
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'cohort' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => setMode('cohort')}
          >
            <Users size={14} /> Cohort Overview
          </button>
          {onOpenRecordScore && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenRecordScore}>
              <Plus size={14} /> Record Marks
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="surface-card no-print" style={{ padding: 14, marginBottom: 18 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-group" style={{ flex: 1 }}>
            {!lockedSubjectId && (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 220, padding: '7px 10px', fontSize: 13 }}
                value={subjectScope}
                onChange={(e) => setSubjectScope(e.target.value)}
              >
                <option value="ALL">All Subjects (Overall Student R22)</option>
                {subjectsWithAttempts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name} ({s.branchCode} S{s.semesterNumber})
                  </option>
                ))}
              </select>
            )}

            {mode === 'student' ? (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 270, padding: '7px 10px', fontSize: 13 }}
                value={selectedStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                {db.students.map((st) => {
                  const cnt = scopedAttempts.filter((a) => a.studentId === st.id).length;
                  return (
                    <option key={st.id} value={st.id}>
                      {st.rollNo} — {st.name} ({cnt} attempts)
                    </option>
                  );
                })}
              </select>
            ) : (
              <>
                <div className="search-box">
                  <Search size={14} />
                  <input
                    className="input"
                    style={{ paddingTop: 7, paddingBottom: 7, fontSize: 13 }}
                    placeholder="Search roll no or name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 'auto', padding: '7px 10px', fontSize: 12.5 }}
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
                >
                  <option value="ALL">All Tiers</option>
                  <option value="DISTINCTION">Distinction (≥75%)</option>
                  <option value="PASS">Pass (40–74%)</option>
                  <option value="RISK">At Risk (&lt;40%)</option>
                </select>
              </>
            )}
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={mode === 'student' ? exportStudentCsv : exportCohortCsv}
            >
              <Download size={14} /> Export CSV
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print Report
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: PARTICULAR STUDENT PERFORMANCE DASHBOARD */}
      {mode === 'student' && selectedStudent && (
        <div>
          {/* Student Profile Banner */}
          <div className="surface-card" style={{ marginBottom: 18, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: 'var(--bg-amber-soft)',
                    border: '1px solid var(--border-amber)',
                    color: 'var(--accent-amber-dark)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: 18,
                  }}
                >
                  {selectedStudent.name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div>
                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                    <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 21 }}>
                      {selectedStudent.name}
                    </h2>
                    <span className="badge badge-amber">{selectedStudent.rollNo}</span>
                    {studentKpis.totalAttempts > 0 && (
                      <span
                        className="badge"
                        style={{
                          background: studentKpis.grade.bg,
                          borderColor: studentKpis.grade.border,
                          color: studentKpis.grade.color,
                        }}
                      >
                        Grade {studentKpis.grade.grade} · {studentKpis.grade.label}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {selectedStudent.collegeCode} · {selectedStudent.branchCode} · Semester{' '}
                    {selectedStudent.semesterNumber} · Section {selectedStudent.section} ·{' '}
                    {selectedStudent.email}
                  </div>
                </div>
              </div>

              {studentKpis.weakUnit && studentKpis.weakUnit.accuracy < 60 && (
                <div className="badge badge-red" style={{ padding: '7px 12px', fontSize: 12 }}>
                  <AlertTriangle size={14} /> Needs Revision: Unit {studentKpis.weakUnit.unitNumber} (
                  {studentKpis.weakUnit.accuracy}%)
                </div>
              )}
            </div>
          </div>

          {studentAttempts.length === 0 ? (
            <div className="empty-card">
              <User size={34} color="#b86e18" />
              <h3>No attempts recorded for {selectedStudent.name} in this filter</h3>
              <p>Switch to &ldquo;All Subjects&rdquo; or record quiz/exam marks to unlock personalized R22 performance charts.</p>
              {subjectScope !== 'ALL' && !lockedSubjectId && (
                <button
                  type="button"
                  className="btn btn-amber btn-sm"
                  onClick={() => setSubjectScope('ALL')}
                >
                  View All Subjects for {selectedStudent.name}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* 5 KPI Cards matching student portal */}
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Attempts</div>
                  <div className="kpi-value">{studentKpis.totalAttempts}</div>
                  <div className="kpi-sub">{studentKpis.totalTimeMin} min total</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Average Score</div>
                  <div className="kpi-value">{studentKpis.avgPct}%</div>
                  <div className="kpi-sub">Overall Grade: {studentKpis.grade.grade}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Est. R22 SGPA</div>
                  <div className="kpi-value" style={{ color: 'var(--accent-amber)' }}>
                    {studentKpis.sgpa}
                  </div>
                  <div className="kpi-sub">Out of 10.0 scale</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Pass Rate</div>
                  <div
                    className="kpi-value"
                    style={{ color: studentKpis.passRate >= 60 ? '#16a34a' : '#dc2626' }}
                  >
                    {studentKpis.passRate}%
                  </div>
                  <div className="kpi-sub">Min 40% (Grade C)</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Best Subject</div>
                  <div className="kpi-value" style={{ fontSize: 18, lineHeight: 1.25 }}>
                    {studentKpis.bestSub ? studentKpis.bestSub.subjectCode : '—'}
                  </div>
                  <div className="kpi-sub">
                    {studentKpis.bestSub
                      ? `${studentKpis.bestSub.subjectName} (${studentKpis.bestSub.avg}%)`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Charts Row 1 */}
              <div className="grid-2" style={{ marginBottom: 18 }}>
                <div className="chart-card">
                  <h3>Unit-wise Accuracy (Units I–V)</h3>
                  <p className="chart-sub">Spot which syllabus unit needs revision first (40% pass line)</p>
                  <div style={{ width: '100%', height: 240 }}>
                    <ResponsiveContainer>
                      <BarChart data={studentUnits}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
                        <XAxis dataKey="unit" tick={{ fontSize: 12, fill: '#685e51' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#685e51' }} unit="%" />
                        <Tooltip
                          formatter={(val: number) => [`${val}%`, 'Accuracy']}
                          contentStyle={{ borderRadius: 10, borderColor: '#eae3d5' }}
                        />
                        <ReferenceLine y={40} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Pass 40%', fontSize: 11, fill: '#dc2626' }} />
                        <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
                          {studentUnits.map((entry) => (
                            <Cell
                              key={entry.unit}
                              fill={entry.hasData ? accuracyColor(entry.accuracy) : '#e5ded2'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="chart-card">
                  <h3>Score Progression Trend</h3>
                  <p className="chart-sub">Chronological percentage across quizzes and exams</p>
                  <div style={{ width: '100%', height: 240 }}>
                    <ResponsiveContainer>
                      <AreaChart data={studentTrend}>
                        <defs>
                          <linearGradient id="amberGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#b86e18" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#b86e18" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#685e51' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#685e51' }} unit="%" />
                        <Tooltip
                          formatter={(val: number) => [`${val}%`, 'Score']}
                          contentStyle={{ borderRadius: 10, borderColor: '#eae3d5' }}
                        />
                        <ReferenceLine y={40} stroke="#dc2626" strokeDasharray="4 4" />
                        <Area
                          type="monotone"
                          dataKey="percentage"
                          stroke="#b86e18"
                          strokeWidth={2.5}
                          fill="url(#amberGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Charts Row 2 */}
              <div className="grid-2" style={{ marginBottom: 18 }}>
                <div className="chart-card">
                  <h3>Student vs Class Average (By Subject)</h3>
                  <p className="chart-sub">Benchmark performance against peers in each R22 course</p>
                  <div style={{ width: '100%', height: 240 }}>
                    <ResponsiveContainer>
                      <BarChart data={studentSubjects}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
                        <XAxis dataKey="subjectCode" tick={{ fontSize: 11, fill: '#685e51' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#685e51' }} unit="%" />
                        <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#eae3d5' }} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="avg" name="Student Avg %" fill="#b86e18" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="classAvg" name="Class Avg %" fill="#d9c6a3" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="chart-card">
                  <h3>Assessment Type Breakdown</h3>
                  <p className="chart-sub">Active Quizzes vs Subject Examinations share</p>
                  <div style={{ width: '100%', height: 240 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={studentTypeBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={86}
                          paddingAngle={4}
                        >
                          {studentTypeBreakdown.map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: number, name: string, item: { payload?: { avg?: number } }) => [
                            `${val} attempts (avg ${item.payload?.avg ?? 0}%)`,
                            name,
                          ]}
                        />
                        <Legend wrapperStyle={{ fontSize: 12.5 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Subject Mastery Table */}
              <div className="surface-card" style={{ padding: 20, marginBottom: 18 }}>
                <div className="section-label" style={{ marginBottom: 12 }}>
                  Subject-wise R22 Mastery
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Credits</th>
                        <th>Attempts</th>
                        <th>Avg Score</th>
                        <th>Class Avg</th>
                        <th>Best</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentSubjects.map((s) => (
                        <tr key={s.subjectId}>
                          <td>
                            <span className="badge badge-amber">{s.subjectCode}</span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{s.subjectName}</td>
                          <td>{s.credits.toFixed(1)}</td>
                          <td>{s.attempts}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <strong>{s.avg}%</strong>
                              <div className="progress-track" style={{ width: 64 }}>
                                <div
                                  className="progress-fill"
                                  style={{ width: `${s.avg}%`, background: accuracyColor(s.avg) }}
                                />
                              </div>
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{s.classAvg}%</td>
                          <td>{s.best}%</td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                background: s.grade.bg,
                                borderColor: s.grade.border,
                                color: s.grade.color,
                              }}
                            >
                              {s.grade.grade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Attempt History Table */}
              <div className="surface-card" style={{ padding: 20, marginBottom: 18 }}>
                <div className="section-bar" style={{ marginBottom: 10 }}>
                  <span className="section-label">Attempt-by-Attempt History (Click row to inspect Q&amp;A)</span>
                  <span className="badge">{studentAttempts.length} records</span>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Assessment</th>
                        <th>Type</th>
                        <th>Score</th>
                        <th>%</th>
                        <th>Grade</th>
                        <th>Time</th>
                        <th>Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentAttempts.map((att) => {
                        const g = computeR22Grade(att.percentage);
                        return (
                          <tr
                            key={att.id}
                            className="clickable-row"
                            onClick={() => setInspectAttempt(att)}
                          >
                            <td>
                              <div style={{ fontWeight: 600 }}>{att.assessmentTitle}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                {att.subjectCode} · {att.subjectName}
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${att.attemptType === 'quiz' ? 'badge-blue' : 'badge-purple'}`}>
                                {att.attemptType === 'quiz' ? 'Quiz' : 'Exam'}
                              </span>
                            </td>
                            <td>
                              <strong>{att.totalScore}</strong> / {att.maxScore}
                            </td>
                            <td style={{ fontWeight: 700, color: accuracyColor(att.percentage) }}>
                              {att.percentage}%
                            </td>
                            <td>
                              <span
                                className="badge"
                                style={{ background: g.bg, borderColor: g.border, color: g.color }}
                              >
                                {att.grade}
                              </span>
                            </td>
                            <td>{formatDuration(att.timeTakenSeconds)}</td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                              {formatDateShort(att.submittedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Faculty Remarks & Mentoring Notes */}
              <div className="surface-card" style={{ padding: 20 }}>
                <div className="section-label" style={{ marginBottom: 10 }}>
                  Faculty Mentoring Notes &amp; Remarks
                </div>
                {studentRemarks.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 0 }}>
                    No mentoring remarks recorded yet for {selectedStudent.name}.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                    {studentRemarks.map((rem) => {
                      const sub = SUBJECTS.find((s) => s.id === rem.subjectId);
                      return (
                        <div
                          key={rem.id}
                          style={{
                            background: 'var(--bg-amber-tint)',
                            border: '1px solid var(--border-amber)',
                            borderRadius: 12,
                            padding: '11px 14px',
                            fontSize: 13,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 6, marginBottom: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                            <strong>{rem.facultyName}</strong>
                            {sub && <span className="badge badge-amber">{sub.code}</span>}
                            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              {formatDateTime(rem.updatedAt)}
                            </span>
                          </div>
                          <div>{rem.note}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {(effectiveSubjectId || session?.subjectId) ? (
                  <form onSubmit={handleSaveRemark} className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      className="input"
                      style={{ flex: 1, minWidth: 220 }}
                      placeholder="Add coaching note, remedial plan, or appreciation remark..."
                      value={remarkDraft}
                      onChange={(e) => setRemarkDraft(e.target.value)}
                    />
                    <button type="submit" className="btn btn-amber btn-sm">
                      <MessageSquarePlus size={14} /> Save Remark
                    </button>
                  </form>
                ) : (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Tip: Select a specific subject or unlock your subject to attach mentoring remarks.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* MODE 2: COHORT OVERVIEW */}
      {mode === 'cohort' && (
        <div>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Students Tracked</div>
              <div className="kpi-value">{cohortKpis.activeStudents}</div>
              <div className="kpi-sub">Submitted ≥1 attempt</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Total Attempts</div>
              <div className="kpi-value">{cohortKpis.totalAttempts}</div>
              <div className="kpi-sub">{scopedSubject ? scopedSubject.code : 'All R22 Subjects'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Class Average</div>
              <div className="kpi-value">{cohortKpis.avgPct}%</div>
              <div className="kpi-sub">Avg Grade: {cohortKpis.grade.grade}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pass Rate</div>
              <div className="kpi-value" style={{ color: '#16a34a' }}>
                {cohortKpis.passRate}%
              </div>
              <div className="kpi-sub">Highest: {cohortKpis.highest}%</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">At-Risk (&lt;40%)</div>
              <div
                className="kpi-value"
                style={{ color: cohortKpis.atRiskCount > 0 ? '#dc2626' : '#16a34a' }}
              >
                {cohortKpis.atRiskCount}
              </div>
              <div className="kpi-sub">Need faculty mentoring</div>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 18 }}>
            <div className="chart-card">
              <h3>R22 Grade Distribution</h3>
              <p className="chart-sub">Count of attempts in each JNTU R22 grade band</p>
              <div style={{ width: '100%', height: 230 }}>
                <ResponsiveContainer>
                  <BarChart data={cohortGrades}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
                    <XAxis dataKey="grade" tick={{ fontSize: 12, fill: '#685e51' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#685e51' }} />
                    <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#eae3d5' }} />
                    <Bar dataKey="count" name="Attempts" radius={[8, 8, 0, 0]}>
                      {cohortGrades.map((g) => (
                        <Cell key={g.grade} fill={g.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="chart-card">
              <h3>Class Unit-wise Accuracy (Units I–V)</h3>
              <p className="chart-sub">Identify class-wide weak syllabus topics to re-teach</p>
              <div style={{ width: '100%', height: 230 }}>
                <ResponsiveContainer>
                  <BarChart data={cohortUnits}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
                    <XAxis dataKey="unit" tick={{ fontSize: 12, fill: '#685e51' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#685e51' }} unit="%" />
                    <Tooltip
                      formatter={(val: number) => [`${val}%`, 'Class Accuracy']}
                      contentStyle={{ borderRadius: 10, borderColor: '#eae3d5' }}
                    />
                    <ReferenceLine y={40} stroke="#dc2626" strokeDasharray="4 4" />
                    <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
                      {cohortUnits.map((u) => (
                        <Cell key={u.unit} fill={u.hasData ? accuracyColor(u.accuracy) : '#e5ded2'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="surface-card" style={{ padding: 20 }}>
            <div className="section-bar" style={{ marginBottom: 12 }}>
              <span className="section-label">
                Student Leaderboard &amp; Performance Roster (Click any student for full report)
              </span>
              <span className="badge badge-amber">
                <Award size={12} /> {studentRows.length} Students
              </span>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student</th>
                    <th>Sec</th>
                    <th>Attempts</th>
                    <th>Avg %</th>
                    <th>Best %</th>
                    <th>Pass Rate</th>
                    <th>Grade</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {studentRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                        No students match the current filter.
                      </td>
                    </tr>
                  ) : (
                    studentRows.map((row) => (
                      <tr
                        key={row.student.id}
                        className="clickable-row"
                        onClick={() => {
                          setSelectedStudentId(row.student.id);
                          setMode('student');
                        }}
                      >
                        <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{row.student.rollNo}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{row.student.name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {row.student.branchCode} · Sem {row.student.semesterNumber}
                          </div>
                        </td>
                        <td>{row.student.section}</td>
                        <td>{row.attempts}</td>
                        <td>
                          <strong style={{ color: row.attempts ? accuracyColor(row.avgPct) : 'var(--text-muted)' }}>
                            {row.attempts ? `${row.avgPct}%` : '—'}
                          </strong>
                        </td>
                        <td>{row.attempts ? `${row.bestPct}%` : '—'}</td>
                        <td>{row.attempts ? `${row.passRate}%` : '—'}</td>
                        <td>
                          {row.attempts ? (
                            <span
                              className="badge"
                              style={{
                                background: row.grade.bg,
                                borderColor: row.grade.border,
                                color: row.grade.color,
                              }}
                            >
                              {row.grade.grade}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {row.attempts === 0 ? (
                            <span className="badge">Pending</span>
                          ) : row.avgPct < 40 ? (
                            <span className="badge badge-red">At Risk</span>
                          ) : row.avgPct >= 75 ? (
                            <span className="badge badge-green">Distinction</span>
                          ) : (
                            <span className="badge badge-amber">On Track</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Question-Level Attempt Inspector Modal */}
      {inspectAttempt && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card--lg">
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="badge badge-amber">{inspectAttempt.studentRollNo}</span>
                  <span className="badge badge-blue">{inspectAttempt.subjectCode}</span>
                  <span className={`badge ${inspectAttempt.passed ? 'badge-green' : 'badge-red'}`}>
                    {inspectAttempt.totalScore}/{inspectAttempt.maxScore} ({inspectAttempt.percentage}%) · Grade{' '}
                    {inspectAttempt.grade}
                  </span>
                </div>
                <h2 className="modal-title">{inspectAttempt.assessmentTitle}</h2>
                <p className="modal-sub">
                  {inspectAttempt.studentName} · Time: {formatDuration(inspectAttempt.timeTakenSeconds)} ·{' '}
                  {formatDateTime(inspectAttempt.submittedAt)}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setInspectAttempt(null)}
              >
                <X size={18} />
              </button>
            </div>

            {inspectAttempt.aiSummary && (
              <div className="info-banner" style={{ marginBottom: 14 }}>
                <div>
                  <strong>Performance Summary:</strong> {inspectAttempt.aiSummary}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {inspectAttempt.answers.map((ans, idx) => (
                <div
                  key={ans.questionId + idx}
                  style={{
                    padding: 13,
                    borderRadius: 12,
                    border: `1px solid ${ans.isCorrect ? 'var(--status-green-border)' : 'var(--status-red-border)'}`,
                    background: ans.isCorrect ? 'var(--status-green-bg)' : 'var(--status-red-bg)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5 }}>
                      {ans.isCorrect ? (
                        <CheckCircle2 size={16} color="#16a34a" />
                      ) : (
                        <XCircle size={16} color="#dc2626" />
                      )}
                      <span>
                        Q{idx + 1} (Unit {ans.unitNumber}) · {ans.questionText}
                      </span>
                    </div>
                    <span className="badge">
                      {ans.awardedMarks} / {ans.maxMarks}M
                    </span>
                  </div>

                  {ans.kind === 'mcq' && ans.options && ans.selectedOptionIndex !== undefined && (
                    <div style={{ fontSize: 12.5, marginTop: 6 }}>
                      Selected:{' '}
                      <strong>
                        {['A', 'B', 'C', 'D'][ans.selectedOptionIndex]}. {ans.options[ans.selectedOptionIndex]}
                      </strong>{' '}
                      {ans.correctOptionIndex !== undefined && !ans.isCorrect && (
                        <>
                          · Correct:{' '}
                          <strong>
                            {['A', 'B', 'C', 'D'][ans.correctOptionIndex]}. {ans.options[ans.correctOptionIndex]}
                          </strong>
                        </>
                      )}
                    </div>
                  )}

                  {ans.expectedSummary && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                      💡 {ans.expectedSummary}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setInspectAttempt(null)}
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
