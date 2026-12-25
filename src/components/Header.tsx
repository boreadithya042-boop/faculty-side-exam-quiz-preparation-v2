import React from 'react';
import {
  BarChart3,
  ExternalLink,
  Lock,
  ShieldCheck,
  DownloadCloud,
  ChevronRight,
} from 'lucide-react';
import { AppView, FacultySession } from '../types';
import { BRANCHES, SEMESTERS, SUBJECTS } from '../data/catalogData';

interface HeaderProps {
  view: AppView;
  session: FacultySession | null;
  onNavigate: (view: AppView) => void;
  onLockSession: () => void;
  onOpenSync: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  view,
  session,
  onNavigate,
  onLockSession,
  onOpenSync,
}) => {
  const collegeCode = 'collegeCode' in view ? view.collegeCode : undefined;
  const branchCode = 'branchCode' in view ? view.branchCode : undefined;
  const semesterNumber = 'semesterNumber' in view ? view.semesterNumber : undefined;
  const subjectId = 'subjectId' in view ? view.subjectId : undefined;

  const subject = subjectId ? SUBJECTS.find((s) => s.id === subjectId) : undefined;
  const sem = semesterNumber ? SEMESTERS.find((s) => s.number === semesterNumber) : undefined;
  const branch = branchCode ? BRANCHES.find((b) => b.code === branchCode) : undefined;

  return (
    <header className="site-header no-print">
      <div className="header-inner">
        <div className="header-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate({ name: 'colleges' })}
            title="Go to GNITC Faculty Hub Home"
          >
            <img src="/favicon.svg" alt="" className="brand-icon" />
            <div className="brand-text">
              <span className="brand-title">HOD : Dr. Geeta Tripathi</span>
              <span className="brand-sub">GNITC FACULTY HUB</span>
            </div>
          </button>

          <div className="header-divider" />

          <nav className="breadcrumbs" aria-label="Breadcrumb">
            {view.name === 'colleges' && (
              <span className="crumb-btn crumb-btn--active">Select College</span>
            )}

            {view.name === 'dashboard' && (
              <>
                <button
                  type="button"
                  className="crumb-btn"
                  onClick={() => onNavigate({ name: 'colleges' })}
                >
                  Home
                </button>
                <ChevronRight size={13} className="crumb-sep" />
                <span className="crumb-btn crumb-btn--active">Student Performance Dashboard</span>
              </>
            )}

            {collegeCode && (
              <button
                type="button"
                className={`crumb-btn ${view.name === 'branches' ? 'crumb-btn--active' : ''}`}
                onClick={() => onNavigate({ name: 'branches', collegeCode })}
              >
                {collegeCode}
              </button>
            )}

            {collegeCode && branchCode && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <button
                  type="button"
                  className={`crumb-btn ${view.name === 'semesters' ? 'crumb-btn--active' : ''}`}
                  onClick={() => onNavigate({ name: 'semesters', collegeCode, branchCode })}
                  title={branch?.name}
                >
                  {branchCode}
                </button>
              </>
            )}

            {collegeCode && branchCode && semesterNumber && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <button
                  type="button"
                  className={`crumb-btn ${view.name === 'subjects' ? 'crumb-btn--active' : ''}`}
                  onClick={() =>
                    onNavigate({ name: 'subjects', collegeCode, branchCode, semesterNumber })
                  }
                >
                  {sem?.label || `Semester ${semesterNumber}`}
                </button>
              </>
            )}

            {subject && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <span className="crumb-btn crumb-btn--active">{subject.name}</span>
              </>
            )}
          </nav>
        </div>

        <div className="header-right">
          {session && (
            <button
              type="button"
              className="btn btn-sm btn-green"
              onClick={() =>
                onNavigate({
                  name: 'subject_detail',
                  collegeCode: session.collegeCode,
                  branchCode: session.branchCode,
                  semesterNumber: session.semesterNumber,
                  subjectId: session.subjectId,
                })
              }
              title={`Unlocked for ${session.subjectName} (${session.subjectCode}) by ${session.facultyName}`}
            >
              <ShieldCheck size={14} />
              <span>{session.subjectCode}</span>
            </button>
          )}

          <button
            type="button"
            className={`btn btn-sm ${view.name === 'dashboard' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => onNavigate({ name: 'dashboard' })}
          >
            <BarChart3 size={14} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-amber-soft"
            onClick={onOpenSync}
            title="Export published quizzes, exams, syllabus & notes JSON for Student Portal"
          >
            <DownloadCloud size={14} />
            <span>Sync</span>
          </button>

          {session ? (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={onLockSession}
              title="Lock current subject and sign out"
            >
              <Lock size={14} />
              <span>Lock</span>
            </button>
          ) : (
            <a
              className="btn btn-sm btn-outline"
              href="https://quiz-examination-student-applicatio.vercel.app"
              target="_blank"
              rel="noreferrer"
              title="Open Student Portal in a new tab"
            >
              <ExternalLink size={14} />
              <span>Student Portal</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
};
