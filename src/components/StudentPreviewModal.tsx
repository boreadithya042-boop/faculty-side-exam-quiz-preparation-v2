import React, { useEffect, useState } from 'react';
import {
  Clock,
  Flag,
  Printer,
  X,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { Assessment } from '../types';
import { SubjectMeta } from '../data/catalogData';
import { computeR22Grade } from '../utils/grading';

interface StudentPreviewModalProps {
  assessment: Assessment;
  subject: SubjectMeta;
  initialMode?: 'interactive' | 'paper';
  onClose: () => void;
}

export const StudentPreviewModal: React.FC<StudentPreviewModalProps> = ({
  assessment,
  subject,
  initialMode = 'interactive',
  onClose,
}) => {
  const [mode, setMode] = useState<'interactive' | 'paper'>(initialMode);
  const items = [
    ...assessment.mcqs.map((m) => ({ kind: 'mcq' as const, data: m })),
    ...assessment.descriptive.map((d) => ({ kind: 'descriptive' as const, data: d })),
  ];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [remainingSecs, setRemainingSecs] = useState(assessment.durationMinutes * 60);

  useEffect(() => {
    if (submitted || mode !== 'interactive') return;
    const id = window.setInterval(() => {
      setRemainingSecs((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [submitted, mode]);

  useEffect(() => {
    if (submitted || mode !== 'interactive') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      const cur = items[currentIdx];
      if (!cur) return;
      if (e.key === 'ArrowRight') {
        setCurrentIdx((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (cur.kind === 'mcq') {
        const idx = ['a', 'b', 'c', 'd'].indexOf(e.key.toLowerCase());
        if (idx >= 0) {
          setSelectedOptions((p) => ({ ...p, [cur.data.id]: idx }));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIdx, submitted, mode, items]);

  const mm = String(Math.floor(remainingSecs / 60)).padStart(2, '0');
  const ss = String(remainingSecs % 60).padStart(2, '0');

  const answeredCount = items.filter((it) =>
    it.kind === 'mcq'
      ? selectedOptions[it.data.id] !== undefined
      : (writtenAnswers[it.data.id] || '').trim().length > 0,
  ).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  const mcqScore = assessment.mcqs.reduce(
    (sum, q) => sum + (selectedOptions[q.id] === q.correctIndex ? q.marks : 0),
    0,
  );
  const mcqMax = assessment.mcqs.reduce((sum, q) => sum + q.marks, 0);
  const descMax = assessment.descriptive.reduce((sum, q) => sum + q.marks, 0);
  const pct = mcqMax > 0 ? Math.round((mcqScore / mcqMax) * 1000) / 10 : 0;
  const grade = computeR22Grade(pct);

  const resetPreview = () => {
    setSelectedOptions({});
    setWrittenAnswers({});
    setFlagged({});
    setSubmitted(false);
    setCurrentIdx(0);
    setRemainingSecs(assessment.durationMinutes * 60);
  };

  const current = items[currentIdx];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-card--xl" style={{ background: 'var(--bg-page)' }}>
        <div className="modal-header no-print">
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="badge badge-amber">Student Preview Mode</span>
              <span className="badge badge-neutral">
                {subject.name} ({subject.code})
              </span>
            </div>
            <h2 className="modal-title">{assessment.title}</h2>
            <p className="modal-sub">
              {answeredCount} of {items.length} answered · Preview does not alter real student records.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="badge badge-amber" style={{ fontSize: 13, padding: '6px 12px' }}>
              <Clock size={14} /> {mm}:{ss}
            </div>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'paper' ? 'btn-amber' : 'btn-outline'}`}
              onClick={() => setMode((m) => (m === 'interactive' ? 'paper' : 'interactive'))}
            >
              <Printer size={14} /> {mode === 'paper' ? 'Interactive View' : 'Question Paper'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              <X size={15} /> Exit
            </button>
          </div>
        </div>

        {mode === 'paper' ? (
          <div className="surface-card" style={{ padding: 32, background: '#fff' }}>
            <div style={{ textAlign: 'center', borderBottom: '2px solid #1a1714', paddingBottom: 14, marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Guru Nanak Institutions Technical Campus (Autonomous)
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                JNTU Hyderabad R22 Regulation · {subject.branchCode} · Semester {subject.semesterNumber}
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: '8px 0 4px' }}>
                {subject.name} ({subject.code})
              </h2>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{assessment.title}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12.5, fontWeight: 600 }}>
                <span>Time: {assessment.durationMinutes} Minutes</span>
                <span>Max. Marks: {mcqMax + descMax}</span>
              </div>
            </div>

            {assessment.instructions && (
              <p style={{ fontSize: 12.5, fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: 18 }}>
                <strong>Instructions:</strong> {assessment.instructions}
              </p>
            )}

            {assessment.mcqs.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 14, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 6 }}>
                  PART – A (Objective MCQs) — {mcqMax} Marks
                </h3>
                <ol style={{ paddingLeft: 20, lineHeight: 1.6, fontSize: 13.5 }}>
                  {assessment.mcqs.map((q) => (
                    <li key={q.id} style={{ marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span>{q.questionText}</span>
                        <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>[{q.marks}M · U{q.unitNumber}]</span>
                      </div>
                      <div className="form-grid" style={{ marginTop: 6, gap: 4, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        {(['A', 'B', 'C', 'D'] as const).map((ltr, i) => (
                          <div key={ltr}>
                            ({ltr}) {q.options[i]}
                          </div>
                        ))}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {assessment.descriptive.length > 0 && (
              <div>
                <h3 style={{ fontSize: 14, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 6 }}>
                  PART – B (Descriptive Long Answers) — {descMax} Marks
                </h3>
                <ol style={{ paddingLeft: 20, lineHeight: 1.6, fontSize: 13.5 }}>
                  {assessment.descriptive.map((q) => (
                    <li key={q.id} style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span>{q.questionText}</span>
                        <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>[{q.marks}M · U{q.unitNumber}]</span>
                      </div>
                      {q.orChoiceText && (
                        <>
                          <div style={{ textAlign: 'center', fontWeight: 700, margin: '6px 0', fontSize: 12 }}>
                            — OR —
                          </div>
                          <div>{q.orChoiceText}</div>
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="no-print" style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-amber btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print Question Paper
              </button>
            </div>
          </div>
        ) : submitted ? (
          <div className="surface-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <span className="badge badge-green" style={{ marginBottom: 6 }}>
                  <Sparkles size={12} /> Preview Summary
                </span>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>
                  Part A Score: {mcqScore} / {mcqMax} ({pct}%) · Grade {grade.grade}
                </h3>
                {descMax > 0 && (
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                    Part B Descriptive ({descMax} marks) is manually/rubric evaluated by faculty.
                  </p>
                )}
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={resetPreview}>
                <RotateCcw size={14} /> Retake Preview
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {assessment.mcqs.map((q, idx) => {
                const chosen = selectedOptions[q.id];
                const ok = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: `1px solid ${ok ? 'var(--status-green-border)' : 'var(--status-red-border)'}`,
                      background: ok ? 'var(--status-green-bg)' : 'var(--status-red-bg)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}>
                      {ok ? <CheckCircle2 size={16} color="#16a34a" /> : <XCircle size={16} color="#dc2626" />}
                      <span>
                        Q{idx + 1}. {q.questionText}
                      </span>
                    </div>
                    <div style={{ marginTop: 6, fontSize: 12.5, color: 'var(--text-primary)' }}>
                      Your answer:{' '}
                      <strong>
                        {chosen !== undefined ? `${['A', 'B', 'C', 'D'][chosen]}. ${q.options[chosen]}` : 'Not answered'}
                      </strong>{' '}
                      · Correct:{' '}
                      <strong>
                        {['A', 'B', 'C', 'D'][q.correctIndex]}. {q.options[q.correctIndex]}
                      </strong>
                    </div>
                    {q.explanation && (
                      <div style={{ marginTop: 4, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        💡 {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="preview-layout">
            <div className="surface-card">
              {current ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${current.kind === 'mcq' ? 'badge-blue' : 'badge-amber'}`}>
                        {current.kind === 'mcq' ? 'Part A · MCQ' : 'Part B · Descriptive'}
                      </span>
                      <span className="badge">Unit {current.data.unitNumber}</span>
                      <span className="badge badge-green">
                        {current.data.marks} {current.data.marks === 1 ? 'mark' : 'marks'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-xs ${flagged[current.data.id] ? 'btn-amber-soft' : 'btn-ghost'}`}
                      onClick={() =>
                        setFlagged((p) => ({ ...p, [current.data.id]: !p[current.data.id] }))
                      }
                    >
                      <Flag size={13} /> {flagged[current.data.id] ? 'Flagged' : 'Flag for Review'}
                    </button>
                  </div>

                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.4, margin: '0 0 18px' }}>
                    {currentIdx + 1}. {current.data.questionText}
                  </h3>

                  {current.kind === 'mcq' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {(['A', 'B', 'C', 'D'] as const).map((letter, optIdx) => {
                        const sel = selectedOptions[current.data.id] === optIdx;
                        return (
                          <button
                            key={letter}
                            type="button"
                            className={`option-btn ${sel ? 'option-btn--selected' : ''}`}
                            onClick={() =>
                              setSelectedOptions((p) => ({ ...p, [current.data.id]: optIdx }))
                            }
                          >
                            <span className="option-letter">{letter}</span>
                            <span>{current.data.options[optIdx]}</span>
                          </button>
                        );
                      })}
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                        Tip: Press keys <strong>A–D</strong> to answer quickly and arrows to navigate.
                      </p>
                    </div>
                  ) : (
                    <div>
                      {current.data.orChoiceText && (
                        <div className="info-banner" style={{ marginBottom: 12 }}>
                          <div>
                            <strong>OR Choice:</strong> {current.data.orChoiceText}
                          </div>
                        </div>
                      )}
                      <textarea
                        className="textarea"
                        rows={7}
                        placeholder="Student writes descriptive response here..."
                        value={writtenAnswers[current.data.id] || ''}
                        onChange={(e) =>
                          setWrittenAnswers((p) => ({ ...p, [current.data.id]: e.target.value }))
                        }
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    >
                      ‹ Previous
                    </button>
                    {currentIdx < items.length - 1 ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setCurrentIdx((i) => Math.min(items.length - 1, i + 1))}
                      >
                        Next Question ›
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-amber btn-sm"
                        onClick={() => setSubmitted(true)}
                      >
                        Submit &amp; Summary
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="empty-card">
                  <h3>No questions added yet</h3>
                </div>
              )}
            </div>

            <div className="surface-card" style={{ padding: 18 }}>
              <div className="section-label" style={{ marginBottom: 12 }}>
                Question Palette
              </div>
              <div className="palette-grid">
                {items.map((it, idx) => {
                  const ans =
                    it.kind === 'mcq'
                      ? selectedOptions[it.data.id] !== undefined
                      : (writtenAnswers[it.data.id] || '').trim().length > 0;
                  const flg = !!flagged[it.data.id];
                  return (
                    <button
                      key={it.data.id}
                      type="button"
                      className={`palette-num ${idx === currentIdx ? 'palette-num--active' : ''} ${
                        flg ? 'palette-num--flagged' : ans ? 'palette-num--answered' : ''
                      }`}
                      onClick={() => setCurrentIdx(idx)}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
                <div>🟢 Answered: <strong>{answeredCount}</strong></div>
                <div>🟠 Flagged: <strong>{flaggedCount}</strong></div>
                <div>⚪ Remaining: <strong>{items.length - answeredCount}</strong></div>
              </div>
              <button
                type="button"
                className="btn btn-amber"
                style={{ width: '100%' }}
                onClick={() => setSubmitted(true)}
              >
                Submit &amp; AI Summary
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
