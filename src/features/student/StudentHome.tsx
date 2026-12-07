import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Section } from '@/components/common/Section';
import { LoadingState, Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context';
import { CategoryArticles, CategoryServices } from '@/features/pages/CategoryContent';
import { DashboardPage } from './DashboardPage';
import { WorkspaceProvider } from './workspace';

const FEATURES = ['timetable', 'assignments', 'exams', 'subjects', 'notes', 'progress'] as const;

/** Signed-in students get the dashboard; visitors get an introduction and the free calculators. */
export function StudentHome() {
  const { t } = useTranslation();
  const auth = useAuth();
  return (
    <div className="space-y-10">
      {auth.status === 'loading' && <LoadingState />}
      {auth.status === 'authenticated' && <WorkspaceProvider><DashboardPage /></WorkspaceProvider>}
      {(auth.status === 'anonymous' || auth.status === 'unconfigured') && (
        <Section title={t('student.guest.title')} intro={t('student.guest.intro')}>
          {auth.status === 'unconfigured' && <Notice tone="info">{t('common.notConfigured')}</Notice>}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => <li key={f}><Card className="h-full p-4"><h3 className="font-semibold">{t(`student.nav.${f}`)}</h3><p className="text-sm text-muted">{t(`student.guest.${f}`)}</p></Card></li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button asChild><Link to="/sign-in?from=%2Fstudents">{t('nav.signIn')}</Link></Button>
            <Button asChild variant="outline"><Link to="/sign-up">{t('home.createAccount')}</Link></Button>
            <Button asChild variant="outline"><Link to="/students/calculators">{t('student.nav.calculators')}</Link></Button>
          </div>
        </Section>
      )}
      <Section title={t('content.services')}><CategoryServices category="education" /></Section>
      <Section title={t('content.guides')}><CategoryArticles category="education" /></Section>
    </div>
  );
}
