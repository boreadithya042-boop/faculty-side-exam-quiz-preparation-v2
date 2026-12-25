import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { SubjectMeta } from '../data/catalogData';
import { FacultySession } from '../types';
import { verifySubjectPassword } from '../utils/auth';

interface SubjectUnlockModalProps {
  subject: SubjectMeta;
  collegeCode: string;
  currentSession: FacultySession | null;
  onUnlock: (session: FacultySession) => void;
  onClose: () => void;
}

export const SubjectUnlockModal: React.FC<SubjectUnlockModalProps> = ({
  subject,
  collegeCode,
  currentSession,
  onUnlock,
  onClose,
}) => {
  const [facultyName, setFacultyName] = useState(currentSession?.facultyName || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setPassword('');
    setError(null);
  }, [subject.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = facultyName.trim() || `${subject.code} Subject Faculty`;
    setChecking(true);
    try {
      const res = await verifySubjectPassword(subject, password);
      if (!res.ok) {
        setError(res.reason || 'Invalid password.');
        return;
      }
      onUnlock({
        subjectId: subject.id,
        subjectCode: subject.code,
        subjectName: subject.name,
        collegeCode,
        branchCode: subject.branchCode,
        semesterNumber: subject.semesterNumber,
        facultyName: cleanName,
        unlockedAt: new Date().toISOString(),
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="unlock-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="badge badge-amber">
                <Lock size={12} /> Subject-Scoped Access
              </span>
              <span className="badge badge-blue">{subject.code}</span>
            </div>
            <h2 id="unlock-title" className="modal-title">
              Unlock {subject.name}
            </h2>
            <p className="modal-sub">
              {collegeCode} · {subject.branchCode} · Semester {subject.semesterNumber} · {subject.credits} Credits
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {currentSession && currentSession.subjectId !== subject.id && (
          <div className="info-banner" style={{ marginBottom: 14 }}>
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              You are currently signed in to{' '}
              <strong>
                {currentSession.subjectName} ({currentSession.subjectCode})
              </strong>
              . Unlocking <strong>{subject.code}</strong> will automatically lock the previous
              subject — faculty can only edit one authorized subject at a time.
            </div>
          </div>
        )}

        <div className="info-banner" style={{ marginBottom: 16 }}>
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Password Policy:</strong> Enter this subject&apos;s exact name in{' '}
            <strong>UPPERCASE letters with NO spaces</strong> (keep any punctuation such as{' '}
            <code>&amp;</code>, <code>-</code>, or <code>/</code>).
            <div style={{ marginTop: 4, fontSize: 12, opacity: 0.9 }}>
              Example format: <em>&ldquo;Data Structures&rdquo;</em> → <code>DATASTRUCTURES</code>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="faculty-name-input">Faculty Name</label>
            <input
              id="faculty-name-input"
              type="text"
              className="input"
              placeholder="e.g., Dr. Geeta Tripathi"
              value={facultyName}
              onChange={(e) => setFacultyName(e.target.value)}
            />
            <span className="field-hint">
              Shown as the author on created exams, quizzes, syllabus, and notes.
            </span>
          </div>

          <div className="field">
            <label htmlFor="subject-password-input">Subject Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="subject-password-input"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="UPPERCASE subject name without spaces"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoFocus
                style={{ paddingRight: 42, letterSpacing: showPassword ? '0.03em' : '0.1em' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  padding: 4,
                  display: 'flex',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div className="modal-footer" style={{ marginTop: 6 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-amber" disabled={checking}>
              <Lock size={14} />
              <span>{checking ? 'Verifying...' : `Unlock ${subject.code}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
