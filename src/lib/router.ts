import { useEffect, useState } from 'react';

export type AppRoute =
  | '/'
  // Student portal
  | '/student/login'
  | '/student/register'
  | '/student/dashboard'
  | '/student/profile'
  | '/student/attendance'
  | '/student/courses'
  | '/student/results'
  | '/student/report-card'
  | '/student/notifications'
  // Teacher portal
  | '/teacher/login'
  | '/teacher/register'
  | '/teacher/dashboard'
  | '/teacher/profile'
  | '/teacher/classes'
  | '/teacher/attendance'
  | '/teacher/tests'
  | '/teacher/marks'
  | '/teacher/syllabus'
  | '/teacher/question-bank'
  | '/teacher/paper-generator'
  | '/teacher/paper-checking'
  // Admin panel
  | '/admin/login'
  | '/admin/dashboard'
  | '/admin/students'
  | '/admin/teachers'
  | '/admin/registrations'
  | '/admin/classes'
  | '/admin/courses'
  | '/admin/attendance'
  | '/admin/examinations'
  | '/admin/results'
  | '/admin/reports'
  | '/admin/settings';

const NAV_EVENT = 'jamia:navigate';

export function normalizePathname(raw: string): string {
  const path = raw.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

export function getCurrentPath(): string {
  if (typeof window === 'undefined') return '/';
  return normalizePathname(window.location.pathname);
}

export function navigate(to: AppRoute | string, replace = false): void {
  if (typeof window === 'undefined') return;
  const target = normalizePathname(to);
  if (normalizePathname(window.location.pathname) === target) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }
  if (replace) {
    window.history.replaceState({}, '', target);
  } else {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new Event(NAV_EVENT));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useRoute(): { path: string; navigate: typeof navigate } {
  const [path, setPath] = useState<string>(() => getCurrentPath());

  useEffect(() => {
    const sync = () => setPath(getCurrentPath());
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return { path, navigate };
}
