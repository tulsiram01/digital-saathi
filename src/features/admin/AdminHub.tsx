
import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { requireSupabase } from '@/lib/supabase';
import { useRoles } from '@/features/auth/roles-context';

type AdminLink = readonly [string, string, string];

export function AdminHub() {
  const { roles } = useRoles();
  const { i18n } = useTranslation();

  const en = i18n.language.startsWith('en');
  const admin = roles.includes('admin');

  const commonLinks: AdminLink[] = [
    ['services', 'Government services', 'सरकारी सेवाएँ'],
    ['feedback', 'Feedback', 'प्रतिक्रिया'],
  ];

  const adminLinks: AdminLink[] = [
    ['users', 'Users and roles', 'यूजर और भूमिकाएँ'],
    ['announcements', 'Announcements', 'घोषणाएँ'],
    ['farmers', 'Farmer articles', 'कृषि लेख'],
    ['safety', 'Safety articles', 'सुरक्षा लेख'],
    ['emergency', 'Emergency contacts', 'आपात संपर्क'],
    ['local-help', 'Local services', 'स्थानीय सेवाएँ'],
    ['audit', 'Audit logs', 'ऑडिट लॉग'],
  ];

  const links = admin
    ? [...commonLinks, ...adminLinks]
    : commonLinks;

  return (
    <div className="space-y-5">
      <nav
        className="flex flex-wrap gap-2"
        aria-label={en ? 'Administration' : 'प्रशासन'}
      >
        <Link
          className="border rounded p-2"
          to="/admin"
        >
          {en ? 'Overview' : 'अवलोकन'}
        </Link>

        {links.map(([path, english, hindi]) => (
          <Link
            key={path}
            className="border rounded p-2"
            to={`/admin/${path}`}
          >
            {en ? english : hindi}
          </Link>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}

export function AdminOverview() {
  const { roles } = useRoles();
  const { i18n } = useTranslation();

  const en = i18n.language.startsWith('en');
  const admin = roles.includes('admin');

  const [stats, setStats] = useState<
    Record<string, number> | null
  >(null);

  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;

    async function load() {
      setError(false);
      setStats(null);

      try {
        const db = requireSupabase();

        const [
          servicesResult,
          articlesResult,
          farmersResult,
          pendingResult,
          feedbackResult,
        ] = await Promise.all([
          db
            .from('services')
            .select('id', {
              count: 'exact',
              head: true,
            }),

          db
            .from('knowledge_articles')
            .select('id', {
              count: 'exact',
              head: true,
            })
            .eq('is_published', true),

          db
            .from('farmer_articles')
            .select('id', {
              count: 'exact',
              head: true,
            })
            .not('published_at', 'is', null),

          db
            .from('services')
            .select('id', {
              count: 'exact',
              head: true,
            })
            .eq('status', 'in_review'),

          db
            .from('feedback')
            .select('id', {
              count: 'exact',
              head: true,
            })
            .neq('status', 'closed'),
        ] as const);

        const results = [
          servicesResult,
          articlesResult,
          farmersResult,
          pendingResult,
          feedbackResult,
        ];

        for (const result of results) {
          if (result.error) {
            throw result.error;
          }
        }

        const values: Record<string, number> = {
          services: servicesResult.count ?? 0,

          articles:
            (articlesResult.count ?? 0) +
            (farmersResult.count ?? 0),

          pending: pendingResult.count ?? 0,

          feedback: feedbackResult.count ?? 0,
        };

        if (admin) {
          const result = await db.rpc(
            'admin_list_users',
            {
              search: '',
              page_size: 1,
              page_offset: 0,
            }
          );

          if (result.error) {
            throw result.error;
          }

          values.users = Number(
            result.data?.[0]?.total ?? 0
          );
        }

        if (live) {
          setStats(values);
        }
      } catch {
        if (live) {
          setError(true);
        }
      }
    }

    void load();

    return () => {
      live = false;
    };
  }, [admin, attempt]);

  const labels: Record<string, string> = {
    services: en
      ? 'Services'
      : 'सेवाएँ',

    articles: en
      ? 'Published articles'
      : 'प्रकाशित लेख',

    pending: en
      ? 'Services awaiting approval'
      : 'लंबित सेवा अनुमोदन',

    feedback: en
      ? 'Open feedback'
      : 'लंबित प्रतिक्रिया',

    users: en
      ? 'Total users'
      : 'कुल यूजर',
  };

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">
        {en ? 'Administration' : 'प्रशासन'}
      </h1>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border p-4 space-y-3"
        >
          <p>
            {en
              ? 'Unable to load statistics'
              : 'आँकड़े उपलब्ध नहीं हैं'}
          </p>

          <button
            type="button"
            className="rounded-lg border px-4 py-2"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {en ? 'Try again' : 'पुनः प्रयास करें'}
          </button>
        </div>
      ) : !stats ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border p-5"
        >
          {en
            ? 'Loading statistics…'
            : 'आँकड़े लोड हो रहे हैं…'}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(stats).map(([key, value]) => (
            <div
              className="border rounded-xl p-5"
              key={key}
            >
              <p>{labels[key] ?? key}</p>

              <p className="text-3xl font-bold">
                {value.toLocaleString(
                  en ? 'en-IN' : 'hi-IN'
                )}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
