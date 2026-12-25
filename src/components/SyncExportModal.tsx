import React, { useState } from 'react';
import { DownloadCloud, UploadCloud, RotateCcw, X, CheckCircle2, Info } from 'lucide-react';
import { AppDatabase, FacultySession } from '../types';
import { buildSubjectSyncPayload } from '../services/storage';
import { downloadTextFile } from '../utils/grading';

interface SyncExportModalProps {
  db: AppDatabase;
  session: FacultySession | null;
  onImportDatabase: (next: AppDatabase) => void;
  onResetAll: () => Promise<void>;
  onClose: () => void;
  notify: (msg: string) => void;
}

export const SyncExportModal: React.FC<SyncExportModalProps> = ({
  db,
  session,
  onImportDatabase,
  onResetAll,
  onClose,
  notify,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleExportSubjectJson = () => {
    if (!session) return;
    const payload = buildSubjectSyncPayload(db, session.subjectId, session.collegeCode);
    downloadTextFile(
      `${session.subjectCode}_student_portal_sync.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    );
    setStatusMsg(`Exported ${session.subjectCode} quizzes, exams, syllabus & notes JSON.`);
    notify(`Exported ${session.subjectCode} sync bundle.`);
  };

  const handleExportFullBackup = () => {
    downloadTextFile(
      `gnitc_faculty_hub_backup_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(db, null, 2),
      'application/json',
    );
    setStatusMsg('Full workspace backup JSON downloaded.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as AppDatabase;
        if (!parsed.subjectsData || !Array.isArray(parsed.students)) {
          setErrMsg('Invalid backup file structure.');
          return;
        }
        onImportDatabase(parsed);
        setErrMsg(null);
        setStatusMsg('Workspace backup imported successfully!');
        notify('Workspace backup restored.');
      } catch {
        setErrMsg('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all local quizzes, exams, notes, and student scores back to GNITC sample data?')) {
      return;
    }
    await onResetAll();
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-card--lg">
        <div className="modal-header">
          <div>
            <span className="badge badge-amber" style={{ marginBottom: 6 }}>
              Student Portal Sync &amp; Backup
            </span>
            <h2 className="modal-title">Export / Import Portal Data</h2>
            <p className="modal-sub">
              Package published faculty content in a schema aligned with{' '}
              <code>quiz-examination-student-applicatio.vercel.app</code>.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="info-banner" style={{ marginBottom: 16 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Standalone Vercel Mode:</strong> All created exams, quizzes, syllabus units,
            student scores, and uploaded files persist locally in your browser (
            <code>localStorage</code> + <code>IndexedDB</code>) — zero external database required to
            deploy. For real-time multi-device publishing straight into the live student app, connect
            these JSON payloads to the student portal&apos;s Django/REST API or Supabase backend.
          </div>
        </div>

        {statusMsg && (
          <div className="success-banner" style={{ marginBottom: 14 }}>
            <CheckCircle2 size={16} /> <span>{statusMsg}</span>
          </div>
        )}
        {errMsg && (
          <div className="error-banner" style={{ marginBottom: 14 }}>
            <span>{errMsg}</span>
          </div>
        )}

        <div className="grid-2" style={{ marginBottom: 18 }}>
          <div className="surface-card" style={{ padding: 18, background: 'var(--bg-surface-soft)' }}>
            <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)' }}>
              1. Export Subject Sync JSON
            </h4>
            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Exports published quizzes, exams, syllabus units, notes metadata &amp; question bank for
              your currently unlocked subject.
            </p>
            <button
              type="button"
              className="btn btn-amber btn-sm"
              disabled={!session}
              onClick={handleExportSubjectJson}
            >
              <DownloadCloud size={14} />{' '}
              {session ? `Export ${session.subjectCode} JSON` : 'Unlock a subject first'}
            </button>
          </div>

          <div className="surface-card" style={{ padding: 18, background: 'var(--bg-surface-soft)' }}>
            <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)' }}>
              2. Full Workspace Backup
            </h4>
            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Save or restore all subjects, students, attempts, and remarks across browsers.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportFullBackup}>
                <DownloadCloud size={14} /> Backup JSON
              </button>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <UploadCloud size={14} /> Restore JSON
                <input type="file" accept=".json" hidden onChange={handleImportBackup} />
              </label>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ marginRight: 'auto' }}
            onClick={handleReset}
          >
            <RotateCcw size={14} /> Reset to Sample Data
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
