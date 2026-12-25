import React, { useState } from 'react';
import { X, UserPlus } from 'lucide-react';
import { Assessment, AttemptAnswer, StudentAttempt, StudentRecord } from '../types';
import { SubjectMeta } from '../data/catalogData';
import { computeR22Grade, safeId } from '../utils/grading';

interface RecordScoreModalProps {
  subject: SubjectMeta;
  collegeCode: string;
  students: StudentRecord[];
  assessments: Assessment[];
  onRecord: (attempt: StudentAttempt, newStudent?: StudentRecord) => void;
  onClose: () => void;
}

export const RecordScoreModal: React.FC<RecordScoreModalProps> = ({
  subject,
  collegeCode,
  students,
  assessments,
  onRecord,
  onClose,
}) => {
  const [studentMode, setStudentMode] = useState<'existing' | 'new'>('existing');
  const [selectedStudentId, setSelectedStudentId] = useState(students[1]?.id || students[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newRollNo, setNewRollNo] = useState('');
  const [newSection, setNewSection] = useState('A');
  const [assessmentTitle, setAssessmentTitle] = useState(
    assessments[0]?.title || `${subject.name} — Class Quiz`,
  );
  const [attemptType, setAttemptType] = useState<'quiz' | 'exam'>('quiz');
  const [unitScores, setUnitScores] = useState<[number, number, number, number, number]>([2, 2, 1, 2, 1]);
  const [unitMax, setUnitMax] = useState<[number, number, number, number, number]>([2, 2, 2, 2, 2]);
  const [timeMinutes, setTimeMinutes] = useState(10);
  const [error, setError] = useState<string | null>(null);

  const totalScore = unitScores.reduce((a, b) => a + Number(b || 0), 0);
  const maxScore = unitMax.reduce((a, b) => a + Number(b || 0), 0);
  const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
  const gradeInfo = computeR22Grade(pct);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let student: StudentRecord | undefined;
    let createdStudent: StudentRecord | undefined;

    if (studentMode === 'new') {
      if (!newName.trim() || !newRollNo.trim()) {
        setError('Enter both student name and JNTU roll number.');
        return;
      }
      createdStudent = {
        id: safeId('stu'),
        rollNo: newRollNo.trim().toUpperCase(),
        name: newName.trim(),
        email: `${newRollNo.trim().toLowerCase()}@gnitc.ac.in`,
        collegeCode,
        branchCode: subject.branchCode,
        semesterNumber: subject.semesterNumber,
        section: newSection,
      };
      student = createdStudent;
    } else {
      student = students.find((s) => s.id === selectedStudentId);
    }

    if (!student) {
      setError('Select a student.');
      return;
    }
    if (maxScore <= 0) {
      setError('Maximum marks must be greater than zero.');
      return;
    }

    const answers: AttemptAnswer[] = [1, 2, 3, 4, 5].map((u, idx) => {
      const m = Math.max(0, Number(unitMax[idx]) || 0);
      const s = Math.min(m, Math.max(0, Number(unitScores[idx]) || 0));
      return {
        questionId: safeId(`ans-u${u}`),
        questionText: `${subject.name} — Unit ${u} consolidated marks`,
        unitNumber: u,
        kind: attemptType === 'exam' && u >= 4 ? 'descriptive' : 'mcq',
        maxMarks: m,
        awardedMarks: s,
        isCorrect: m > 0 ? s / m >= 0.4 : true,
      };
    });

    const matchedAss = assessments.find((a) => a.title === assessmentTitle);

    onRecord(
      {
        id: safeId('att'),
        studentId: student.id,
        studentName: student.name,
        studentRollNo: student.rollNo,
        subjectId: subject.id,
        subjectCode: subject.code,
        subjectName: subject.name,
        collegeCode: student.collegeCode,
        branchCode: subject.branchCode,
        semesterNumber: subject.semesterNumber,
        assessmentId: matchedAss?.id || safeId('manual-ass'),
        assessmentTitle: assessmentTitle.trim() || `${subject.name} — Assessment`,
        attemptType,
        totalScore: Math.round(totalScore * 10) / 10,
        maxScore,
        percentage: pct,
        grade: gradeInfo.grade,
        gradePoints: gradeInfo.points,
        passed: pct >= 40,
        timeTakenSeconds: Math.max(60, Math.round(timeMinutes * 60)),
        submittedAt: new Date().toISOString(),
        aiSummary: `Faculty-recorded ${attemptType} marks (${totalScore}/${maxScore}, Grade ${gradeInfo.grade}).`,
        answers,
      },
      createdStudent,
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-card--lg">
        <div className="modal-header">
          <div>
            <span className="badge badge-amber" style={{ marginBottom: 6 }}>
              <UserPlus size={12} /> Record Student Marks
            </span>
            <h2 className="modal-title">Add Attempt for {subject.code}</h2>
            <p className="modal-sub">
              Immediately updates cohort analytics &amp; the individual student&apos;s performance dashboard.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${studentMode === 'existing' ? 'btn-amber' : 'btn-outline'}`}
              onClick={() => setStudentMode('existing')}
            >
              Existing Student
            </button>
            <button
              type="button"
              className={`btn btn-sm ${studentMode === 'new' ? 'btn-amber' : 'btn-outline'}`}
              onClick={() => setStudentMode('new')}
            >
              + New Student
            </button>
          </div>

          {studentMode === 'existing' ? (
            <div className="field">
              <label>Select Student</label>
              <select
                className="select"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.rollNo} — {st.name} ({st.branchCode} Sem {st.semesterNumber})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="form-grid-3">
              <div className="field">
                <label>Roll Number</label>
                <input
                  className="input"
                  placeholder="22WJ1A0515"
                  value={newRollNo}
                  onChange={(e) => setNewRollNo(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Student Full Name</label>
                <input
                  className="input"
                  placeholder="e.g., Bhargav Rao"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Section</label>
                <select
                  className="select"
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>
              </div>
            </div>
          )}

          <div className="form-grid-3">
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label>Quiz / Exam Title</label>
              <input
                className="input"
                list="subject-assessments-list"
                value={assessmentTitle}
                onChange={(e) => setAssessmentTitle(e.target.value)}
              />
              <datalist id="subject-assessments-list">
                {assessments.map((a) => (
                  <option key={a.id} value={a.title} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label>Type</label>
              <select
                className="select"
                value={attemptType}
                onChange={(e) => setAttemptType(e.target.value as 'quiz' | 'exam')}
              >
                <option value="quiz">Active Quiz</option>
                <option value="exam">Subject Exam</option>
              </select>
            </div>
          </div>

          <div className="surface-card" style={{ padding: 14, background: 'var(--bg-surface-soft)' }}>
            <div className="section-label" style={{ marginBottom: 10 }}>
              Unit-wise Marks Breakdown (Units I – V)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((u, idx) => (
                <div key={u} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Unit {u}
                  </span>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    style={{ padding: '6px 8px', fontSize: 13 }}
                    value={unitScores[idx]}
                    onChange={(e) => {
                      const next = [...unitScores] as [number, number, number, number, number];
                      next[idx] = Number(e.target.value);
                      setUnitScores(next);
                    }}
                    title={`Unit ${u} scored marks`}
                  />
                  <input
                    type="number"
                    min={0}
                    className="input"
                    style={{ padding: '4px 8px', fontSize: 11.5, color: 'var(--text-muted)' }}
                    value={unitMax[idx]}
                    onChange={(e) => {
                      const next = [...unitMax] as [number, number, number, number, number];
                      next[idx] = Number(e.target.value);
                      setUnitMax(next);
                    }}
                    title={`Unit ${u} max marks`}
                  />
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>scored / max</span>
                </div>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Time Taken (Minutes)</label>
              <input
                type="number"
                min={1}
                className="input"
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(Number(e.target.value))}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
              <span className="badge badge-amber" style={{ fontSize: 13, padding: '8px 14px' }}>
                Total: {totalScore} / {maxScore} ({pct}%) · Grade {gradeInfo.grade}
              </span>
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-amber">
              Record Student Score
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
