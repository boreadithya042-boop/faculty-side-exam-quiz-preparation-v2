export interface R22GradeInfo {
  grade: 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'F';
  points: number;
  label: string;
  color: string;
  bg: string;
  border: string;
}

export const R22_GRADE_SCALE: R22GradeInfo[] = [
  { grade: 'O', points: 10, label: 'Outstanding', color: '#15803d', bg: '#eefbf3', border: '#bbf7d0' },
  { grade: 'A+', points: 9, label: 'Excellent', color: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' },
  { grade: 'A', points: 8, label: 'Very Good', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
  { grade: 'B+', points: 7, label: 'Good', color: '#b86e18', bg: '#fbf3e2', border: '#e6d2ab' },
  { grade: 'B', points: 6, label: 'Above Average', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
  { grade: 'C', points: 5, label: 'Average (Pass)', color: '#a16207', bg: '#fefce8', border: '#fef08a' },
  { grade: 'F', points: 0, label: 'Fail / Back', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
];

export function computeR22Grade(percentage: number): R22GradeInfo {
  if (percentage >= 90) return R22_GRADE_SCALE[0];
  if (percentage >= 80) return R22_GRADE_SCALE[1];
  if (percentage >= 70) return R22_GRADE_SCALE[2];
  if (percentage >= 60) return R22_GRADE_SCALE[3];
  if (percentage >= 50) return R22_GRADE_SCALE[4];
  if (percentage >= 40) return R22_GRADE_SCALE[5];
  return R22_GRADE_SCALE[6];
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem}s`;
  if (rem === 0) return `${m}m`;
  return `${m}m ${rem}s`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function accuracyColor(pct: number): string {
  if (pct >= 75) return '#16a34a';
  if (pct >= 55) return '#d9912b';
  if (pct >= 40) return '#ea580c';
  return '#dc2626';
}

export function safeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
