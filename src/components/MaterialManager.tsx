import React, { useEffect, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Download,
  Eye,
  Trash2,
  ExternalLink,
  Plus,
  Edit3,
  BookOpen,
  X,
  Check,
  Globe,
  FileCheck2,
} from 'lucide-react';
import { MaterialCategory, StudyMaterial, SyllabusUnit } from '../types';
import { SubjectMeta } from '../data/catalogData';
import {
  deleteMaterialBlob,
  downloadMaterialFile,
  getMaterialBlob,
  saveMaterialBlob,
} from '../services/blobStore';
import { formatBytes, formatDateShort, safeId } from '../utils/grading';

interface MaterialManagerProps {
  mode: 'syllabus' | 'note';
  subject: SubjectMeta;
  collegeCode: string;
  facultyName: string;
  units: SyllabusUnit[];
  textbooks: string[];
  materials: StudyMaterial[];
  onSaveMaterial: (m: StudyMaterial) => void;
  onDeleteMaterial: (id: string) => void;
  onTogglePublish: (id: string) => void;
  onIncrementDownload: (id: string) => void;
  onUpdateUnits: (units: SyllabusUnit[], textbooks: string[]) => void;
  notify: (msg: string) => void;
}

const NOTE_CATEGORIES: MaterialCategory[] = [
  'Lecture Notes',
  'Slide Deck',
  'Lab Manual',
  'Solved Paper',
  'Formula Sheet',
  'Assignment',
  'Reference Link',
];

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file in IndexedDB

export const MaterialManager: React.FC<MaterialManagerProps> = ({
  mode,
  subject,
  collegeCode,
  facultyName,
  units,
  textbooks,
  materials,
  onSaveMaterial,
  onDeleteMaterial,
  onTogglePublish,
  onIncrementDownload,
  onUpdateUnits,
  notify,
}) => {
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MaterialCategory>(
    mode === 'syllabus' ? 'Syllabus PDF' : 'Lecture Notes',
  );
  const [unitNumber, setUnitNumber] = useState<string>(mode === 'syllabus' ? 'all' : '1');
  const [externalUrl, setExternalUrl] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Unit editor modal
  const [editingUnit, setEditingUnit] = useState<SyllabusUnit | null>(null);
  const [newTextbook, setNewTextbook] = useState('');

  // File preview modal
  const [previewItem, setPreviewItem] = useState<{
    mat: StudyMaterial;
    url: string | null;
    textContent: string | null;
  } | null>(null);

  useEffect(() => {
    setCategory(mode === 'syllabus' ? 'Syllabus PDF' : 'Lecture Notes');
    setUnitNumber(mode === 'syllabus' ? 'all' : '1');
  }, [mode]);

  useEffect(() => {
    return () => {
      if (previewItem?.url) URL.revokeObjectURL(previewItem.url);
    };
  }, [previewItem]);

  const filtered = materials.filter((m) => {
    if (m.kind !== mode) return false;
    if (unitFilter === 'all') return true;
    if (unitFilter === 'general') return m.unitNumber === null;
    return m.unitNumber === Number(unitFilter);
  });

  const handleFilePick = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setUploadError(`File exceeds 15 MB limit (${formatBytes(file.size)}). Share larger files via Drive/link.`);
      return;
    }
    setUploadError(null);
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!title.trim()) {
      setUploadError('Please enter a title for this resource.');
      return;
    }
    if (!selectedFile && !externalUrl.trim()) {
      setUploadError('Upload a file (PDF, DOCX, PPTX, TXT, Image) or paste an external resource URL.');
      return;
    }
    if (externalUrl.trim() && !/^https?:\/\//i.test(externalUrl.trim())) {
      setUploadError('External URL must start with http:// or https://');
      return;
    }

    setUploading(true);
    try {
      const id = safeId(mode === 'syllabus' ? 'syl' : 'note');
      let hasLocalBlob = false;
      if (selectedFile) {
        await saveMaterialBlob(id, selectedFile);
        hasLocalBlob = true;
      }

      onSaveMaterial({
        id,
        subjectId: subject.id,
        collegeCode,
        kind: mode,
        category: mode === 'syllabus' ? 'Syllabus PDF' : category,
        title: title.trim(),
        description: description.trim(),
        unitNumber: unitNumber === 'all' ? null : Number(unitNumber),
        status,
        fileName: selectedFile?.name,
        fileMimeType: selectedFile?.type || (selectedFile ? 'application/octet-stream' : undefined),
        fileSizeBytes: selectedFile?.size,
        hasLocalBlob,
        externalUrl: externalUrl.trim() || undefined,
        uploadedBy: facultyName,
        uploadedAt: new Date().toISOString(),
        downloadCount: 0,
      });

      setTitle('');
      setDescription('');
      setExternalUrl('');
      setSelectedFile(null);
      setShowUpload(false);
      notify(`${mode === 'syllabus' ? 'Syllabus' : 'Notes'} uploaded for ${subject.code}!`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to store uploaded file.');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenPreview = async (mat: StudyMaterial) => {
    if (mat.hasLocalBlob) {
      const rec = await getMaterialBlob(mat.id);
      if (!rec) {
        notify('Local file blob not found in this browser.');
        return;
      }
      const isText = rec.mimeType.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(rec.fileName);
      if (isText) {
        const txt = await rec.blob.text();
        setPreviewItem({ mat, url: null, textContent: txt });
      } else {
        const url = URL.createObjectURL(rec.blob);
        setPreviewItem({ mat, url, textContent: null });
      }
    } else if (mat.externalUrl) {
      window.open(mat.externalUrl, '_blank', 'noopener,noreferrer');
      onIncrementDownload(mat.id);
    }
  };

  const handleDownload = async (mat: StudyMaterial) => {
    if (mat.hasLocalBlob) {
      const ok = await downloadMaterialFile(mat.id, mat.fileName || `${mat.title}.pdf`);
      if (ok) {
        onIncrementDownload(mat.id);
        notify(`Downloaded ${mat.fileName || mat.title}`);
      } else {
        notify('Stored file unavailable on this device.');
      }
    } else if (mat.externalUrl) {
      window.open(mat.externalUrl, '_blank', 'noopener,noreferrer');
      onIncrementDownload(mat.id);
    }
  };

  const handleDelete = async (mat: StudyMaterial) => {
    if (!window.confirm(`Delete "${mat.title}"? This cannot be undone.`)) return;
    if (mat.hasLocalBlob) {
      try {
        await deleteMaterialBlob(mat.id);
      } catch {
        // ignore missing blob
      }
    }
    onDeleteMaterial(mat.id);
    notify('Resource deleted.');
  };

  const saveEditedUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit) return;
    const nextUnits = units.map((u) => (u.id === editingUnit.id ? editingUnit : u));
    onUpdateUnits(nextUnits, textbooks);
    setEditingUnit(null);
    notify(`Updated Unit ${editingUnit.unitNumber} syllabus.`);
  };

  const addTextbook = () => {
    const clean = newTextbook.trim();
    if (!clean) return;
    onUpdateUnits(units, [...textbooks, clean]);
    setNewTextbook('');
    notify('Added prescribed textbook.');
  };

  return (
    <div>
      {/* Header Toolbar */}
      <div className="toolbar">
        <div className="toolbar-group">
          <span className="section-label">
            {mode === 'syllabus'
              ? `JNTU R22 Syllabus Files & Units (${filtered.length} files)`
              : `Lecture Notes & Study Materials (${filtered.length})`}
          </span>
          <select
            className="select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          >
            <option value="all">All Units</option>
            <option value="general">General / Full Subject</option>
            {[1, 2, 3, 4, 5].map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-amber btn-sm"
          onClick={() => setShowUpload((v) => !v)}
        >
          <UploadCloud size={15} />
          <span>{mode === 'syllabus' ? 'Upload Syllabus' : 'Upload Notes / Resource'}</span>
        </button>
      </div>

      {/* Upload Form */}
      {showUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="surface-card"
          style={{ marginBottom: 20, background: 'var(--bg-surface-soft)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 16.5 }}>
              {mode === 'syllabus' ? 'Upload Official Subject Syllabus' : 'Upload Lecture Notes & Study Material'}
            </h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setShowUpload(false)}>
              <X size={16} />
            </button>
          </div>

          <div
            className={`dropzone ${dragActive ? 'dropzone--active' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFilePick(e.dataTransfer.files?.[0]);
            }}
            onClick={() => document.getElementById(`file-input-${mode}`)?.click()}
            style={{ marginBottom: 16 }}
          >
            <input
              id={`file-input-${mode}`}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
              hidden
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            {selectedFile ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <FileCheck2 size={24} color="#16a34a" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedFile.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatBytes(selectedFile.size)} · Ready to store locally in browser IndexedDB
                  </div>
                </div>
              </div>
            ) : (
              <>
                <UploadCloud size={28} color="#b86e18" style={{ marginBottom: 6 }} />
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                  Drag &amp; drop PDF, DOCX, PPTX, TXT, or Image — or click to browse
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Stored persistently in IndexedDB (up to 15 MB per file) with instant preview &amp; download
                </div>
              </>
            )}
          </div>

          <div className="form-grid">
            <div className="field field--full">
              <label>Resource Title</label>
              <input
                className="input"
                placeholder={
                  mode === 'syllabus'
                    ? `e.g., JNTU R22 Syllabus — ${subject.name} (${subject.code})`
                    : `e.g., Unit 1 — Complete Lecture Notes & Solved Problems`
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {mode === 'note' && (
              <div className="field">
                <label>Material Type</label>
                <select
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                >
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label>Applicable Unit</label>
              <select
                className="select"
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
              >
                <option value="all">Full Subject / General</option>
                {[1, 2, 3, 4, 5].map((u) => (
                  <option key={u} value={u}>
                    Unit {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Visibility Status</label>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
              >
                <option value="published">Published (Visible to Students)</option>
                <option value="draft">Draft (Faculty Only)</option>
              </select>
            </div>

            <div className="field field--full">
              <label>Optional External Link (Google Drive / NPTEL / YouTube)</label>
              <input
                className="input"
                placeholder="https://drive.google.com/..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
            </div>

            <div className="field field--full">
              <label>Description / Instructions for Students</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Key topics covered, exam importance, or page references..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {uploadError && (
            <div className="error-banner" style={{ marginTop: 12 }}>
              {uploadError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowUpload(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-amber btn-sm" disabled={uploading}>
              <UploadCloud size={14} /> {uploading ? 'Uploading...' : 'Save & Upload'}
            </button>
          </div>
        </form>
      )}

      {/* Uploaded Files / Notes List */}
      {filtered.length === 0 ? (
        <div className="empty-card" style={{ marginBottom: mode === 'syllabus' ? 24 : 0 }}>
          <FileText size={32} color="#b86e18" />
          <h3>No {mode === 'syllabus' ? 'syllabus documents' : 'lecture notes'} uploaded yet</h3>
          <p>
            Upload {mode === 'syllabus' ? 'the official JNTU R22 syllabus PDF' : 'Unit I–V lecture notes, slide decks, solved papers, or reference links'} for{' '}
            <strong>{subject.name}</strong> students.
          </p>
          <button type="button" className="btn btn-amber btn-sm" onClick={() => setShowUpload(true)}>
            <Plus size={14} /> Upload First {mode === 'syllabus' ? 'Syllabus' : 'Note'}
          </button>
        </div>
      ) : (
        <div className="grid-2" style={{ marginBottom: mode === 'syllabus' ? 28 : 0 }}>
          {filtered.map((mat) => (
            <div key={mat.id} className="assessment-card">
              <div className="assessment-card-top">
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`badge ${mat.status === 'published' ? 'badge-green' : 'badge-orange'}`}>
                    {mat.status === 'published' ? '• Published' : 'Draft'}
                  </span>
                  <span className="badge badge-amber">{mat.category}</span>
                  <span className="badge badge-blue">
                    {mat.unitNumber ? `Unit ${mat.unitNumber}` : 'Full Subject'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => onTogglePublish(mat.id)}
                  title="Toggle publish status"
                >
                  {mat.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
              </div>

              <h4 className="assessment-title">{mat.title}</h4>
              {mat.description && <p className="assessment-desc">{mat.description}</p>}

              <div className="assessment-meta">
                {mat.fileName && (
                  <span>
                    <FileText size={13} /> {mat.fileName} ({formatBytes(mat.fileSizeBytes)})
                  </span>
                )}
                {mat.externalUrl && (
                  <span>
                    <Globe size={13} /> External Link
                  </span>
                )}
                <span>By {mat.uploadedBy}</span>
                <span>{formatDateShort(mat.uploadedAt)}</span>
              </div>

              <div className="assessment-footer">
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {mat.downloadCount} views/downloads
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(mat.hasLocalBlob || mat.externalUrl) && (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => handleOpenPreview(mat)}
                    >
                      {mat.hasLocalBlob ? <Eye size={13} /> : <ExternalLink size={13} />}
                      {mat.hasLocalBlob ? 'Preview' : 'Open'}
                    </button>
                  )}
                  {(mat.hasLocalBlob || mat.externalUrl) && (
                    <button
                      type="button"
                      className="btn btn-amber-soft btn-xs"
                      onClick={() => handleDownload(mat)}
                    >
                      <Download size={13} /> Download
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-xs"
                    onClick={() => handleDelete(mat)}
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Structured Units I–V Editor (Syllabus Tab) */}
      {mode === 'syllabus' && (
        <div>
          <div className="section-bar" style={{ marginTop: 10 }}>
            <span className="section-label">Structured JNTU R22 Units (I – V)</span>
            <span className="badge badge-amber">
              <BookOpen size={12} /> {units.length} Units · {units.reduce((s, u) => s + u.hours, 0)} Teaching Hours
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {units.map((u) => (
              <div key={u.id} className="surface-card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span className="badge badge-amber">Unit {u.unitNumber}</span>
                      <span className="badge badge-blue">{u.coMapping}</span>
                      <span className="badge">{u.hours} Hours</span>
                    </div>
                    <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 16 }}>
                      {u.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {u.topics}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => setEditingUnit({ ...u })}
                  >
                    <Edit3 size={13} /> Edit Unit
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="surface-card" style={{ padding: 20 }}>
            <div className="section-label" style={{ marginBottom: 10 }}>
              Prescribed Textbooks &amp; References
            </div>
            <ul style={{ margin: '0 0 12px', paddingLeft: 20, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {textbooks.map((tb, i) => (
                <li key={i} style={{ marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-primary)' }}>{tb}</span>{' '}
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => onUpdateUnits(units, textbooks.filter((_, idx) => idx !== i))}
                    title="Remove textbook"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', gap: 8, maxWidth: 560 }}>
              <input
                className="input"
                placeholder="Add textbook citation (Author, Title, Edition, Publisher)"
                value={newTextbook}
                onChange={(e) => setNewTextbook(e.target.value)}
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={addTextbook}>
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Unit Modal */}
      {editingUnit && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">Edit Unit {editingUnit.unitNumber} Syllabus</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingUnit(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveEditedUnit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Unit Title</label>
                <input
                  className="input"
                  value={editingUnit.title}
                  onChange={(e) => setEditingUnit({ ...editingUnit, title: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>CO Mapping</label>
                  <input
                    className="input"
                    value={editingUnit.coMapping}
                    onChange={(e) => setEditingUnit({ ...editingUnit, coMapping: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Teaching Hours</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    className="input"
                    value={editingUnit.hours}
                    onChange={(e) =>
                      setEditingUnit({ ...editingUnit, hours: Math.max(1, Number(e.target.value)) })
                    }
                  />
                </div>
              </div>
              <div className="field">
                <label>Topics Covered (semicolon-separated)</label>
                <textarea
                  className="textarea"
                  rows={4}
                  value={editingUnit.topics}
                  onChange={(e) => setEditingUnit({ ...editingUnit, topics: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEditingUnit(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-amber">
                  <Check size={14} /> Save Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Local Blob Preview Modal */}
      {previewItem && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card--xl">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">{previewItem.mat.title}</h2>
                <p className="modal-sub">
                  {previewItem.mat.fileName} · {formatBytes(previewItem.mat.fileSizeBytes)}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-amber btn-sm"
                  onClick={() => handleDownload(previewItem.mat)}
                >
                  <Download size={14} /> Download
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    if (previewItem.url) URL.revokeObjectURL(previewItem.url);
                    setPreviewItem(null);
                  }}
                >
                  <X size={16} /> Close
                </button>
              </div>
            </div>
            {previewItem.textContent !== null ? (
              <pre
                style={{
                  background: 'var(--bg-surface-soft)',
                  border: '1px solid var(--border-card)',
                  borderRadius: 12,
                  padding: 16,
                  maxHeight: '62vh',
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  fontSize: 13,
                }}
              >
                {previewItem.textContent}
              </pre>
            ) : previewItem.mat.fileMimeType?.startsWith('image/') && previewItem.url ? (
              <img
                src={previewItem.url}
                alt={previewItem.mat.title}
                style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: 12, display: 'block', margin: '0 auto' }}
              />
            ) : previewItem.mat.fileMimeType === 'application/pdf' && previewItem.url ? (
              <iframe
                src={previewItem.url}
                title={previewItem.mat.title}
                style={{ width: '100%', height: '65vh', border: '1px solid var(--border-card)', borderRadius: 12 }}
              />
            ) : (
              <div className="empty-card">
                <FileText size={32} color="#b86e18" />
                <h3>Inline preview not supported for this file format</h3>
                <p>Click Download above to open {previewItem.mat.fileName} in Word/PowerPoint.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
