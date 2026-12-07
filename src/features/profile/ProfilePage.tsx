import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageCard } from '@/components/common/PageCard';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { useAuth } from '@/features/auth/context';
import type { ProfileRow } from '@/lib/database.types';
import { isLanguage } from '@/lib/language';
import { fetchProfile, saveProfile } from './api';
import { ProfileForm } from './ProfileForm';
import { toFormValues, toProfileWrite, type ProfileValues } from './schema';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; profile: ProfileRow | null };

function ProfileEditor({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoad({ status: 'loading' });
    fetchProfile(userId).then(
      (profile) => { if (active) setLoad({ status: 'ready', profile }); },
      () => { if (active) setLoad({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [userId, attempt]);

  const exists = load.status === 'ready' && load.profile !== null;
  const onSave = useCallback(async (values: ProfileValues) => {
    const profile = await saveProfile(userId, toProfileWrite(values), exists);
    setLoad({ status: 'ready', profile });
    await i18n.changeLanguage(profile.preferred_language);
  }, [userId, exists, i18n]);

  return (
    <PageCard title={t('profile.title')}>
      {load.status === 'loading' && <LoadingState />}
      {load.status === 'error' && <ErrorState message={t('profile.loadError')} onRetry={() => setAttempt((n) => n + 1)} />}
      {load.status === 'ready' && (
        <>
          {!load.profile && <Notice tone="info">{t('profile.empty')}</Notice>}
          <ProfileForm
            initialValues={toFormValues(load.profile, isLanguage(i18n.language) ? i18n.language : 'hi')}
            onSave={onSave}
          />
        </>
      )}
    </PageCard>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  // Keyed by user so one account's data is never shown to the next.
  return user ? <ProfileEditor key={user.id} userId={user.id} /> : null;
}
