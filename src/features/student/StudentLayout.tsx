import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { cn } from '@/lib/utils';

export const STUDENT_TABS = [
  { to: '/students', key: 'dashboard', end: true },
  { to: '/students/timetable', key: 'timetable', end: false },
  { to: '/students/assignments', key: 'assignments', end: false },
  { to: '/students/exams', key: 'exams', end: false },
  { to: '/students/subjects', key: 'subjects', end: false },
  { to: '/students/notes', key: 'notes', end: false },
  { to: '/students/progress', key: 'progress', end: false },
  { to: '/students/calculators', key: 'calculators', end: false },
] as const;

export function StudentLayout() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <PageHeading title={t('audience.students.title')} intro={t('audience.students.intro')} />
      <nav aria-label={t('student.navLabel')}>
        <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {STUDENT_TABS.map((tab) => (
            <li key={tab.to} className="shrink-0">
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) => cn(
                  'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
                  isActive ? 'border-teal bg-teal text-card' : 'border-border bg-card text-fg hover:border-teal',
                )}
              >
                {t(`student.nav.${tab.key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  );
}
