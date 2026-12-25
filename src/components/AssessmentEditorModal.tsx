import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  X,
  Upload,
  BookmarkPlus,
  ArrowUp,
  ArrowDown,
  FileSpreadsheet,
} from 'lucide-react';
import {
  Assessment,
  AssessmentKind,
  BloomsLevel,
  DescriptiveQuestion,
  Difficulty,
  ExamType,
  McqQuestion,
  PublishStatus,
  QuestionBankItem,
} from '../types';
import { SubjectMeta } from '../data/catalogData';
import { downloadTextFile, safeId } from '../utils/grading';

interface AssessmentEditorModalProps {
  subject: SubjectMeta;
  collegeCode: string;
  facultyName: string;
  kind: AssessmentKind;
  initial?: Assessment | null;
  questionBank: QuestionBankItem[];
  onSave: (assessment: Assessment) => void;
  onClose: () => void;
}

const BLOOMS: BloomsLevel[] = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
const EXAM_TYPES: ExamType[] = ['Mid-1', 'Mid-2', 'Model Exam', 'Semester End Mock', 'Unit Test'];

export const AssessmentEditorModal: React.FC<AssessmentEditorModalProps> = ({
  subject,
  collegeCode,
  facultyName,
  kind,
  initial,
  questionBank,
  onSave,
  onClose,
}) => {
  const [section, setSection] = useState<'details' | 'partA' | 'partB'>('details');
  const [title, setTitle] = useState(
    initial?.title ||
      (kind === 'quiz'
        ? `${subject.name} — Active Concept Quiz`
        : `${subject.name} — Model Exam`),
  );
  const [description, setDescription] = useState(
    initial?.description ||
      (kind === 'quiz'
        ? `JNTU R22 syllabus-aligned active quiz for ${subject.name} with instant AI-summarized answers.`
        : `Part A objective MCQs + Part B descriptive exam questions for ${subject.name}.`),
  );
  const [examType, setExamType] = useState<ExamType>(initial?.examType || 'Model Exam');
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initial?.difficulty || (kind === 'quiz' ? 'Medium' : 'Hard'),
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initial?.durationMinutes || (kind === 'quiz' ? 12 : 45),
  );
  const [passingPercentage, setPassingPercentage] = useState(initial?.passingPercentage ?? 40);
  const [status, setStatus] = useState<PublishStatus>(initial?.status || 'draft');
  const [unitFilter, setUnitFilter] = useState<string>(
    initial?.unitFilter ? String(initial.unitFilter) : 'all',
  );
  const [scheduledFor, setScheduledFor] = useState(initial?.scheduledFor || '');
  const [shuffleQuestions, setShuffleQuestions] = useState(initial?.shuffleQuestions ?? false);
  const [showAiSummary, setShowAiSummary] = useState(initial?.showAiSummary ?? true);
  const [instructions, setInstructions] = useState(
    initial?.instructions ||
      (kind === 'quiz'
        ? 'Press keys A–D to answer quickly and arrow keys to navigate.'
        : 'Part A is compulsory objective MCQs. Part B carries descriptive long-answer questions with internal choice.'),
  );
  const [mcqs, setMcqs] = useState<McqQuestion[]>(initial?.mcqs || []);
  const [descriptive, setDescriptive] = useState<DescriptiveQuestion[]>(initial?.descriptive || []);
  const [error, setError] = useState<string | null>(null);
  const [showBankPicker, setShowBankPicker] = useState(false);

  const totalPartAMarks = mcqs.reduce((s, q) => s + Number(q.marks || 0), 0);
  const totalPartBMarks = descriptive.reduce((s, q) => s + Number(q.marks || 0), 0);
  const totalMarks = totalPartAMarks + totalPartBMarks;

  const addMcq = () => {
    setMcqs((prev) => [
      ...prev,
      {
        id: safeId('mcq'),
        unitNumber: unitFilter === 'all' ? 1 : Number(unitFilter),
        marks: 1,
        questionText: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: '',
        difficulty: 'Medium',
        bloomsLevel: 'Understand',
      },
    ]);
  };

  const updateMcq = (idx: number, patch: Partial<McqQuestion>) => {
    setMcqs((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateMcqOption = (qIdx: number, optIdx: number, val: string) => {
    setMcqs((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const next = [...q.options] as [string, string, string, string];
        next[optIdx] = val;
        return { ...q, options: next };
      }),
    );
  };

  const moveMcq = (idx: number, dir: -1 | 1) => {
    setMcqs((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const addDescriptive = () => {
    setDescriptive((prev) => [
      ...prev,
      {
        id: safeId('desc'),
        unitNumber: unitFilter === 'all' ? 1 : Number(unitFilter),
        marks: 10,
        questionText: '',
        orChoiceText: '',
        modelAnswer: '',
        rubricNotes: '',
        frequencyTag: 'Standard',
        difficulty: 'Medium',
        bloomsLevel: 'Analyze',
      },
    ]);
  };

  const updateDescriptive = (idx: number, patch: Partial<DescriptiveQuestion>) => {
    setDescriptive((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const importCsvTemplate = () => {
    const csv = [
      'unit,marks,difficulty,question,optionA,optionB,optionC,optionD,correctIndex(0-3),explanation',
      `1,1,Easy,"Sample question for ${subject.name}?","Option A","Option B","Option C","Option D",0,"Concise explanation shown after submission"`,
    ].join('\n');
    downloadTextFile(`${subject.code}_mcq_template.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleBulkCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const start = lines[0]?.toLowerCase().includes('question') ? 1 : 0;
        const parsed: McqQuestion[] = [];
        for (let i = start; i < lines.length; i++) {
          const cols: string[] = [];
          let cur = '';
          let inQ = false;
          for (let c = 0; c < lines[i].length; c++) {
            const ch = lines[i][c];
            if (ch === '"') {
              if (inQ && lines[i][c + 1] === '"') {
                cur += '"';
                c++;
              } else {
                inQ = !inQ;
              }
            } else if (ch === ',' && !inQ) {
              cols.push(cur.trim());
              cur = '';
            } else {
              cur += ch;
            }
          }
          cols.push(cur.trim());
          if (cols.length >= 9) {
            const cIdx = Math.min(3, Math.max(0, Number(cols[8]) || 0)) as 0 | 1 | 2 | 3;
            parsed.push({
              id: safeId('mcq-csv'),
              unitNumber: Math.min(5, Math.max(1, Number(cols[0]) || 1)),
              marks: Math.max(1, Number(cols[1]) || 1),
              difficulty: (['Easy', 'Medium', 'Hard'].includes(cols[2]) ? cols[2] : 'Medium') as Difficulty,
              questionText: cols[3],
              options: [cols[4], cols[5], cols[6], cols[7]],
              correctIndex: cIdx,
              explanation: cols[9] || '',
              bloomsLevel: 'Understand',
            });
          }
        }
        if (parsed.length === 0) {
          setError('No valid MCQ rows found in CSV. Use the downloadable CSV template.');
          return;
        }
        setMcqs((prev) => [...prev, ...parsed]);
        setError(null);
        setSection('partA');
      } catch {
        setError('Failed to parse CSV file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const pullFromBank = (item: QuestionBankItem) => {
    if (item.kind === 'mcq' && item.options) {
      setMcqs((prev) => [
        ...prev,
        {
          id: safeId('mcq-qb'),
          unitNumber: item.unitNumber,
          marks: parseInt(item.marksWeight, 10) || 1,
          questionText: item.questionText,
          options: [...item.options!] as [string, string, string, string],
          correctIndex: item.correctIndex ?? 0,
          explanation: item.shortSummaryAnswer,
          difficulty: item.difficulty,
          bloomsLevel: item.bloomsLevel,
        },
      ]);
      setSection('partA');
    } else if (kind === 'exam') {
      setDescriptive((prev) => [
        ...prev,
        {
          id: safeId('desc-qb'),
          unitNumber: item.unitNumber,
          marks: parseInt(item.marksWeight, 10) || 10,
          questionText: item.questionText,
          modelAnswer: item.shortSummaryAnswer,
          frequencyTag: item.frequencyTag,
          difficulty: item.difficulty,
          bloomsLevel: item.bloomsLevel,
        },
      ]);
      setSection('partB');
    }
    setShowBankPicker(false);
  };

  const handleSave = () => {
    if (!title.trim()) {
      setError('Please enter a title.');
      setSection('details');
      return;
    }
    if (mcqs.length === 0 && (kind === 'quiz' || descriptive.length === 0)) {
      setError(
        kind === 'quiz'
          ? 'Add at least 1 MCQ question before saving this quiz.'
          : 'Add at least 1 Part A MCQ or Part B descriptive question.',
      );
      setSection('partA');
      return;
    }
    const invalidMcq = mcqs.findIndex(
      (q) => !q.questionText.trim() || q.options.some((o) => !o.trim()),
    );
    if (invalidMcq !== -1) {
      setError(`Part A Question #${invalidMcq + 1} is missing question text or an option.`);
      setSection('partA');
      return;
    }
    if (kind === 'exam') {
      const invalidDesc = descriptive.findIndex((q) => !q.questionText.trim());
      if (invalidDesc !== -1) {
        setError(`Part B Question #${invalidDesc + 1} is missing question text.`);
        setSection('partB');
        return;
      }
    }

    const now = new Date().toISOString();
    onSave({
      id: initial?.id || safeId(kind),
      subjectId: subject.id,
      collegeCode,
      kind,
      examType: kind === 'exam' ? examType : undefined,
      title: title.trim(),
      description: description.trim(),
      unitFilter: unitFilter === 'all' ? null : Number(unitFilter),
      difficulty,
      durationMinutes: Math.max(1, Number(durationMinutes) || 10),
      passingPercentage: Math.min(100, Math.max(1, Number(passingPercentage) || 40)),
      status,
      shuffleQuestions,
      showAiSummary,
      scheduledFor: scheduledFor || undefined,
      instructions: instructions.trim(),
      mcqs,
      descriptive: kind === 'exam' ? descriptive : [],
      createdBy: initial?.createdBy || facultyName,
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-card--xl">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="badge badge-amber">{subject.code}</span>
              <span className="badge badge-blue">
                {kind === 'quiz' ? 'Active Quiz Builder' : 'Subject Examination Builder'}
              </span>
              <span className="badge badge-green">Total: {totalMarks} Marks</span>
            </div>
            <h2 className="modal-title">
              {initial
                ? `Edit ${kind === 'quiz' ? 'Quiz' : 'Examination'}`
                : `Create New ${kind === 'quiz' ? 'Active Quiz' : 'Subject Examination'}`}
            </h2>
            <p className="modal-sub">
              Locked to <strong>{subject.name}</strong> · Authored by {facultyName}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="tabs-bar" style={{ marginTop: 0 }}>
          <button
            type="button"
            className={`tab-btn ${section === 'details' ? 'tab-btn--active' : ''}`}
            onClick={() => setSection('details')}
          >
            1. Details &amp; Settings
          </button>
          <button
            type="button"
            className={`tab-btn ${section === 'partA' ? 'tab-btn--active' : ''}`}
            onClick={() => setSection('partA')}
          >
            2. Part A · MCQs <span className="tab-count">{mcqs.length}</span>
          </button>
          {kind === 'exam' && (
            <button
              type="button"
              className={`tab-btn ${section === 'partB' ? 'tab-btn--active' : ''}`}
              onClick={() => setSection('partB')}
            >
              3. Part B · Descriptive <span className="tab-count">{descriptive.length}</span>
            </button>
          )}
        </div>

        {error && (
          <div className="error-banner" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        {section === 'details' && (
          <div className="form-grid">
            <div className="field field--full">
              <label>{kind === 'quiz' ? 'Quiz Title' : 'Examination Title'}</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Software Engineering — Unit 1 & 2 Active Quiz"
              />
            </div>

            <div className="field field--full">
              <label>Description</label>
              <textarea
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            {kind === 'exam' && (
              <div className="field">
                <label>Examination Category</label>
                <select
                  className="select"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value as ExamType)}
                >
                  {EXAM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label>Syllabus Unit Scope</label>
              <select
                className="select"
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
              >
                <option value="all">All Units (I – V)</option>
                {[1, 2, 3, 4, 5].map((u) => (
                  <option key={u} value={u}>
                    Unit {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Difficulty</label>
              <select
                className="select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="field">
              <label>Duration (Minutes)</label>
              <input
                type="number"
                min={1}
                max={240}
                className="input"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>Passing Percentage (R22 Default: 40%)</label>
              <input
                type="number"
                min={1}
                max={100}
                className="input"
                value={passingPercentage}
                onChange={(e) => setPassingPercentage(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>Publish Status</label>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as PublishStatus)}
              >
                <option value="draft">Draft (Faculty Only)</option>
                <option value="published">Published (Live for Students)</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

            <div className="field">
              <label>Scheduled Date/Time (Optional)</label>
              <input
                type="datetime-local"
                className="input"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
              />
            </div>

            <div className="field field--full">
              <label>Student Instructions</label>
              <textarea
                className="textarea"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>

            <div className="field field--full" style={{ flexDirection: 'row', gap: 20, flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                />
                Shuffle question order for students
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showAiSummary}
                  onChange={(e) => setShowAiSummary(e.target.checked)}
                />
                Show AI-style summarized answer explanations after submit
              </label>
            </div>
          </div>
        )}

        {section === 'partA' && (
          <div>
            <div className="toolbar">
              <div className="toolbar-group">
                <button type="button" className="btn btn-amber btn-sm" onClick={addMcq}>
                  <Plus size={14} /> Add MCQ Question
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowBankPicker((v) => !v)}
                  disabled={questionBank.filter((q) => q.kind === 'mcq').length === 0}
                >
                  <BookmarkPlus size={14} /> Pull from Question Bank
                </button>
              </div>
              <div className="toolbar-group">
                <button type="button" className="btn btn-ghost btn-sm" onClick={importCsvTemplate}>
                  <FileSpreadsheet size={14} /> CSV Template
                </button>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Import CSV
                  <input type="file" accept=".csv" onChange={handleBulkCsvUpload} hidden />
                </label>
              </div>
            </div>

            {showBankPicker && (
              <div className="surface-card" style={{ marginBottom: 14, padding: 14, background: 'var(--bg-amber-tint)' }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                  Pick an MCQ from {subject.code} Question Bank:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {questionBank
                    .filter((q) => q.kind === 'mcq')
                    .map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          background: '#fff',
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '1px solid var(--border-card)',
                        }}
                      >
                        <div style={{ fontSize: 13 }}>
                          <span className="badge badge-amber" style={{ marginRight: 6 }}>
                            Unit {item.unitNumber}
                          </span>
                          {item.questionText}
                        </div>
                        <button
                          type="button"
                          className="btn btn-xs btn-amber"
                          onClick={() => pullFromBank(item)}
                        >
                          Add
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {mcqs.length === 0 ? (
              <div className="empty-card" style={{ padding: 28 }}>
                <h3>No Part A MCQ questions yet</h3>
                <p>Click &ldquo;Add MCQ Question&rdquo; or import a CSV spreadsheet to populate this assessment.</p>
                <button type="button" className="btn btn-amber btn-sm" onClick={addMcq}>
                  <Plus size={14} /> Add First MCQ
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {mcqs.map((q, idx) => (
                  <div
                    key={q.id}
                    className="surface-card"
                    style={{ padding: 16, background: 'var(--bg-surface-soft)' }}
                  >
                    <div className="toolbar" style={{ marginBottom: 10 }}>
                      <div className="toolbar-group">
                        <span className="badge badge-blue">Part A · Q{idx + 1}</span>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                          value={q.unitNumber}
                          onChange={(e) => updateMcq(idx, { unitNumber: Number(e.target.value) })}
                        >
                          {[1, 2, 3, 4, 5].map((u) => (
                            <option key={u} value={u}>
                              Unit {u}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          className="input"
                          style={{ width: 68, padding: '5px 8px', fontSize: 12 }}
                          value={q.marks}
                          onChange={(e) => updateMcq(idx, { marks: Math.max(1, Number(e.target.value)) })}
                          title="Marks"
                        />
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>marks</span>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                          value={q.difficulty}
                          onChange={(e) => updateMcq(idx, { difficulty: e.target.value as Difficulty })}
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => moveMcq(idx, -1)}
                          disabled={idx === 0}
                          title="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => moveMcq(idx, 1)}
                          disabled={idx === mcqs.length - 1}
                          title="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => setMcqs((prev) => prev.filter((_, i) => i !== idx))}
                          title="Delete question"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="field" style={{ marginBottom: 10 }}>
                      <textarea
                        className="textarea"
                        rows={2}
                        placeholder="Enter MCQ question stem..."
                        value={q.questionText}
                        onChange={(e) => updateMcq(idx, { questionText: e.target.value })}
                      />
                    </div>

                    <div className="form-grid" style={{ marginBottom: 10 }}>
                      {(['A', 'B', 'C', 'D'] as const).map((letter, optIdx) => (
                        <div
                          key={letter}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: 6,
                            borderRadius: 10,
                            border:
                              q.correctIndex === optIdx
                                ? '1px solid var(--status-green)'
                                : '1px solid var(--border-subtle)',
                            background:
                              q.correctIndex === optIdx ? 'var(--status-green-bg)' : '#fff',
                          }}
                        >
                          <input
                            type="radio"
                            name={`correct-${q.id}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() => updateMcq(idx, { correctIndex: optIdx as 0 | 1 | 2 | 3 })}
                            title={`Mark Option ${letter} as correct`}
                          />
                          <strong style={{ fontSize: 12, width: 16 }}>{letter}</strong>
                          <input
                            className="input"
                            style={{ padding: '6px 9px', fontSize: 13, border: 'none', background: 'transparent' }}
                            placeholder={`Option ${letter}`}
                            value={q.options[optIdx]}
                            onChange={(e) => updateMcqOption(idx, optIdx, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="field">
                      <input
                        className="input"
                        placeholder="Answer rationale / AI explanation summary (shown after quiz submit)"
                        value={q.explanation}
                        onChange={(e) => updateMcq(idx, { explanation: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'partB' && kind === 'exam' && (
          <div>
            <div className="toolbar">
              <div className="toolbar-group">
                <button type="button" className="btn btn-amber btn-sm" onClick={addDescriptive}>
                  <Plus size={14} /> Add Descriptive Question (Part B)
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowBankPicker((v) => !v)}
                  disabled={questionBank.filter((q) => q.kind === 'descriptive').length === 0}
                >
                  <BookmarkPlus size={14} /> Pull from Question Bank
                </button>
              </div>
              <span className="badge badge-amber">Part B Total: {totalPartBMarks} marks</span>
            </div>

            {showBankPicker && (
              <div className="surface-card" style={{ marginBottom: 14, padding: 14, background: 'var(--bg-amber-tint)' }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                  Pick a Descriptive Question from {subject.code} Question Bank:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {questionBank
                    .filter((q) => q.kind === 'descriptive')
                    .map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          background: '#fff',
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '1px solid var(--border-card)',
                        }}
                      >
                        <div style={{ fontSize: 13 }}>
                          <span className="badge badge-amber" style={{ marginRight: 6 }}>
                            Unit {item.unitNumber}
                          </span>
                          {item.questionText}
                        </div>
                        <button
                          type="button"
                          className="btn btn-xs btn-amber"
                          onClick={() => pullFromBank(item)}
                        >
                          Add
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {descriptive.length === 0 ? (
              <div className="empty-card" style={{ padding: 28 }}>
                <h3>No Part B descriptive questions yet</h3>
                <p>Add long-answer JNTU R22 questions with optional Either-Or internal choice and model answer rubrics.</p>
                <button type="button" className="btn btn-amber btn-sm" onClick={addDescriptive}>
                  <Plus size={14} /> Add Descriptive Question
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {descriptive.map((q, idx) => (
                  <div
                    key={q.id}
                    className="surface-card"
                    style={{ padding: 16, background: 'var(--bg-surface-soft)' }}
                  >
                    <div className="toolbar" style={{ marginBottom: 10 }}>
                      <div className="toolbar-group">
                        <span className="badge badge-amber">Part B · Q{idx + 1}</span>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                          value={q.unitNumber}
                          onChange={(e) =>
                            updateDescriptive(idx, { unitNumber: Number(e.target.value) })
                          }
                        >
                          {[1, 2, 3, 4, 5].map((u) => (
                            <option key={u} value={u}>
                              Unit {u}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={2}
                          max={25}
                          className="input"
                          style={{ width: 68, padding: '5px 8px', fontSize: 12 }}
                          value={q.marks}
                          onChange={(e) =>
                            updateDescriptive(idx, { marks: Math.max(1, Number(e.target.value)) })
                          }
                        />
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>marks</span>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                          value={q.bloomsLevel || 'Analyze'}
                          onChange={(e) =>
                            updateDescriptive(idx, { bloomsLevel: e.target.value as BloomsLevel })
                          }
                        >
                          {BLOOMS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-xs"
                        onClick={() => setDescriptive((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>

                    <div className="form-grid">
                      <div className="field field--full">
                        <label>Question Stem</label>
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="Enter descriptive long-answer question..."
                          value={q.questionText}
                          onChange={(e) => updateDescriptive(idx, { questionText: e.target.value })}
                        />
                      </div>
                      <div className="field field--full">
                        <label>Optional Internal Choice (OR)</label>
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="Optional alternative question for JNTU R22 Either-Or format..."
                          value={q.orChoiceText || ''}
                          onChange={(e) => updateDescriptive(idx, { orChoiceText: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Model Answer Key / Summary</label>
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="Expected points, diagrams, formulas..."
                          value={q.modelAnswer}
                          onChange={(e) => updateDescriptive(idx, { modelAnswer: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Evaluation Rubric Notes</label>
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="e.g., 4M diagram, 4M comparison, 2M example"
                          value={q.rubricNotes || ''}
                          onChange={(e) => updateDescriptive(idx, { rubricNotes: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="modal-footer">
          <div style={{ marginRight: 'auto', fontSize: 12.5, color: 'var(--text-muted)' }}>
            {mcqs.length} MCQs ({totalPartAMarks}M)
            {kind === 'exam' ? ` · ${descriptive.length} Descriptive (${totalPartBMarks}M)` : ''} ·{' '}
            <strong>Total {totalMarks} Marks</strong>
          </div>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-amber" onClick={handleSave}>
            {status === 'published' ? 'Save & Publish' : 'Save Draft'}
          </button>
        </div>
      </div>
    </div>
  );
};
