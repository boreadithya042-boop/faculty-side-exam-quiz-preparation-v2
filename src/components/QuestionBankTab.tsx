import React, { useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { BloomsLevel, Difficulty, QuestionBankItem } from '../types';
import { SubjectMeta } from '../data/catalogData';
import { safeId } from '../utils/grading';

interface QuestionBankTabProps {
  subject: SubjectMeta;
  items: QuestionBankItem[];
  onSaveItem: (item: QuestionBankItem) => void;
  onDeleteItem: (id: string) => void;
}

const BLOOMS: BloomsLevel[] = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

export const QuestionBankTab: React.FC<QuestionBankTabProps> = ({
  subject,
  items,
  onSaveItem,
  onDeleteItem,
}) => {
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const [kind, setKind] = useState<'descriptive' | 'mcq'>('descriptive');
  const [unitNumber, setUnitNumber] = useState(1);
  const [marksWeight, setMarksWeight] = useState('10 Marks');
  const [frequencyTag, setFrequencyTag] = useState<QuestionBankItem['frequencyTag']>('Repeated');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [bloomsLevel, setBloomsLevel] = useState<BloomsLevel>('Understand');
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [shortSummaryAnswer, setShortSummaryAnswer] = useState('');

  const filtered = items.filter((it) => {
    if (unitFilter !== 'all' && it.unitNumber !== Number(unitFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        it.questionText.toLowerCase().includes(q) ||
        it.shortSummaryAnswer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    onSaveItem({
      id: safeId('qb'),
      subjectId: subject.id,
      kind,
      unitNumber,
      marksWeight,
      frequencyTag,
      difficulty,
      bloomsLevel,
      questionText: questionText.trim(),
      options: kind === 'mcq' ? options : undefined,
      correctIndex: kind === 'mcq' ? correctIndex : undefined,
      shortSummaryAnswer: shortSummaryAnswer.trim(),
      createdAt: new Date().toISOString(),
    });
    setQuestionText('');
    setShortSummaryAnswer('');
    setOptions(['', '', '', '']);
    setShowAdd(false);
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={14} />
            <input
              className="input"
              style={{ paddingTop: 7, paddingBottom: 7, fontSize: 13 }}
              placeholder="Search question bank..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 'auto', padding: '7px 10px', fontSize: 12.5 }}
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          >
            <option value="all">All Units</option>
            {[1, 2, 3, 4, 5].map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-amber btn-sm" onClick={() => setShowAdd(true)}>
          <Plus size={14} /> Add Question
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="surface-card"
          style={{ marginBottom: 18, background: 'var(--bg-surface-soft)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 16 }}>
              Add Reusable Question ({subject.code})
            </h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setShowAdd(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="form-grid-3" style={{ marginBottom: 12 }}>
            <div className="field">
              <label>Type</label>
              <select
                className="select"
                value={kind}
                onChange={(e) => {
                  const v = e.target.value as 'mcq' | 'descriptive';
                  setKind(v);
                  setMarksWeight(v === 'mcq' ? '1 Mark' : '10 Marks');
                }}
              >
                <option value="descriptive">Descriptive (Part B)</option>
                <option value="mcq">Objective MCQ (Part A)</option>
              </select>
            </div>
            <div className="field">
              <label>Unit</label>
              <select
                className="select"
                value={unitNumber}
                onChange={(e) => setUnitNumber(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((u) => (
                  <option key={u} value={u}>
                    Unit {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Frequency Tag</label>
              <select
                className="select"
                value={frequencyTag}
                onChange={(e) =>
                  setFrequencyTag(e.target.value as QuestionBankItem['frequencyTag'])
                }
              >
                <option value="Repeated">Repeated</option>
                <option value="High Yield">High Yield</option>
                <option value="Model">Model</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div className="field">
              <label>Marks Weight</label>
              <input
                className="input"
                value={marksWeight}
                onChange={(e) => setMarksWeight(e.target.value)}
              />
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
              <label>Bloom&apos;s Level</label>
              <select
                className="select"
                value={bloomsLevel}
                onChange={(e) => setBloomsLevel(e.target.value as BloomsLevel)}
              >
                {BLOOMS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field" style={{ marginBottom: 10 }}>
            <label>Question Text</label>
            <textarea
              className="textarea"
              rows={2}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
            />
          </div>

          {kind === 'mcq' && (
            <div className="form-grid" style={{ marginBottom: 10 }}>
              {(['A', 'B', 'C', 'D'] as const).map((ltr, idx) => (
                <div key={ltr} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="radio"
                    name="qb-correct"
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx as 0 | 1 | 2 | 3)}
                  />
                  <strong>{ltr}</strong>
                  <input
                    className="input"
                    required
                    placeholder={`Option ${ltr}`}
                    value={options[idx]}
                    onChange={(e) => {
                      const next = [...options] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="field" style={{ marginBottom: 12 }}>
            <label>Concise Answer Key / AI Summary</label>
            <textarea
              className="textarea"
              rows={2}
              value={shortSummaryAnswer}
              onChange={(e) => setShortSummaryAnswer(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-amber btn-sm">
              Save to Question Bank
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="empty-card">
          <h3>No matching questions in the bank</h3>
          <p>Build a reusable bank of repeated JNTU R22 Part A MCQs &amp; Part B questions to pull into any quiz or exam.</p>
          <button type="button" className="btn btn-amber btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Add Question
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((item) => (
            <div key={item.id} className="surface-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span className={`badge ${item.kind === 'mcq' ? 'badge-blue' : 'badge-amber'}`}>
                      {item.kind === 'mcq' ? 'Part A · MCQ' : 'Part B · Descriptive'}
                    </span>
                    <span className="badge">Unit {item.unitNumber}</span>
                    <span className="badge badge-green">{item.marksWeight}</span>
                    <span className="badge badge-purple">{item.frequencyTag}</span>
                    <span className="badge">{item.bloomsLevel}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', marginBottom: 6 }}>
                    {item.questionText}
                  </div>
                  {item.options && (
                    <div className="form-grid" style={{ gap: 4, marginBottom: 8, fontSize: 12.5 }}>
                      {(['A', 'B', 'C', 'D'] as const).map((ltr, i) => (
                        <div
                          key={ltr}
                          style={{
                            color: item.correctIndex === i ? '#15803d' : 'var(--text-secondary)',
                            fontWeight: item.correctIndex === i ? 700 : 400,
                          }}
                        >
                          ({ltr}) {item.options![i]} {item.correctIndex === i ? '✓' : ''}
                        </div>
                      ))}
                    </div>
                  )}
                  {item.shortSummaryAnswer && (
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        background: 'var(--bg-amber-tint)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '8px 12px',
                        lineHeight: 1.5,
                      }}
                    >
                      <strong>Model Summary:</strong> {item.shortSummaryAnswer}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-xs"
                  onClick={() => onDeleteItem(item.id)}
                  title="Remove from question bank"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
