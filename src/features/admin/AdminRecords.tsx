import { useEffect, useState } from 'react';
import { requireSupabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';
import { useTranslation } from 'react-i18next';
const size = 20;
function Pager({ page, setPage, total }: { page: number; setPage: (n: number) => void; total: number }) {
  return (
    <div className="flex gap-3 items-center">
      <button className="border p-2" disabled={!page} onClick={() => setPage(page - 1)}>
        Previous / पिछला
      </button>
      <span>
        {page + 1} / {Math.max(1, Math.ceil(total / size))}
      </span>
      <button className="border p-2" disabled={(page + 1) * size >= total} onClick={() => setPage(page + 1)}>
        Next / अगला
      </button>
    </div>
  );
}
export function AdminAuditPage() {
  const [rows, R] = useState<Tables<'audit_logs'>[]>([]);
  const [page, P] = useState(0);
  const [total, T] = useState(0);
  const [filter, F] = useState('');
  const [error, E] = useState('');
  useEffect(() => {
    let active = true;
    let q = requireSupabase()
      .from('audit_logs')
      .select('id,actor_id,action,table_name,record_id,created_at', { count: 'exact' })
      .order('id', { ascending: false })
      .range(page * size, (page + 1) * size - 1);
    if (filter) q = q.eq('table_name', filter);
    void q.then((r) => {
      if (!active) return;
      if (r.error) {
        E(r.error.message);
        R([]);
      } else {
        E('');
        R(r.data.map((x) => ({ ...x, old_data: null, new_data: null })));
        T(r.count ?? 0);
      }
    });
    return () => {
      active = false;
    };
  }, [page, filter]);
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Audit logs / ऑडिट लॉग</h1>
      <label>
        Table / तालिका
        <input
          className="border p-2 block"
          value={filter}
          onChange={(e) => {
            F(e.target.value);
            P(0);
          }}
        />
      </label>
      <p role="status">{error}</p>
      {rows.map((r) => (
        <article className="border rounded p-3 break-all" key={r.id}>
          <strong>
            {r.action} · {r.table_name}
          </strong>
          <p>{r.created_at}</p>
          <p>
            Actor: {r.actor_id ?? 'system'} · Record: {r.record_id}
          </p>
        </article>
      ))}
      <Pager page={page} setPage={P} total={total} />
    </section>
  );
}
export function AdminFeedbackPage() {
  const [rows, R] = useState<Tables<'feedback'>[]>([]);
  const [page, P] = useState(0);
  const [total, T] = useState(0);
  const [filter, F] = useState('');
  const [rev, V] = useState(0);
  const [error, E] = useState('');
  const [busy, B] = useState(false);
  useEffect(() => {
    let active = true;
    let q = requireSupabase()
      .from('feedback')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('id')
      .range(page * size, (page + 1) * size - 1);
    if (filter === 'new' || filter === 'in_review' || filter === 'closed') {
      q = q.eq('status', filter);
    }
    void q.then((r) => {
      if (!active) return;
      if (r.error) {
        E(r.error.message);
        R([]);
      } else {
        R(r.data);
        T(r.count ?? 0);
      }
    });
    return () => {
      active = false;
    };
  }, [page, filter, rev]);
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Feedback / प्रतिक्रिया</h1>
      <label>
        Status / स्थिति
        <select
          className="border p-2 block"
          value={filter}
          onChange={(e) => {
            F(e.target.value);
            P(0);
          }}
        >
          {['', 'new', 'in_review', 'closed'].map((s) => (
            <option key={s} value={s}>
              {s || 'All'}
            </option>
          ))}
        </select>
      </label>
      <p role="status">{error}</p>
      {rows.map((r) => (
        <form
          key={r.id}
          className="border rounded p-3 space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (!window.confirm('Save feedback response? / प्रतिक्रिया सहेजें?')) return;
            B(true);
            try {
              const result = await requireSupabase()
                .from('feedback')
                .update({
                  status: String(f.get('status')) as Tables<'feedback'>['status'],
                  staff_reply: String(f.get('reply')),
                })
                .eq('id', r.id)
                .select('id')
                .single();
              if (result.error) throw result.error;
              E('Saved / सहेजा गया');
              V((v) => v + 1);
            } catch (err) {
              E(String((err as Error).message ?? err));
            } finally {
              B(false);
            }
          }}
        >
          <p className="font-semibold">
            {r.category} · {r.status}
          </p>
          <p className="whitespace-pre-wrap break-words">{r.message}</p>
          <label>
            Status
            <select name="status" defaultValue={r.status} className="block border p-2">
              {['new', 'in_review', 'closed'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Reply / उत्तर
            <textarea
              name="reply"
              maxLength={2000}
              defaultValue={r.staff_reply ?? ''}
              className="block border p-2 w-full"
            />
          </label>
          <button disabled={busy} className="border p-2">
            Save / सहेजें
          </button>
        </form>
      ))}
      <Pager page={page} setPage={P} total={total} />
    </section>
  );
}
export function AdminAnnouncementsPage() {
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith('en');
  const [rows, R] = useState<Tables<'announcements'>[]>([]);
  const [page, P] = useState(0);
  const [total, T] = useState(0);
  const [rev, V] = useState(0);
  const [filter, F] = useState('');
  const [search, S] = useState('');
  const [error, E] = useState('');
  const [busy, B] = useState(false);
  const [edit, D] = useState<Tables<'announcements'> | null>(null);
  useEffect(() => {
    let active = true;
    let q = requireSupabase()
      .from('announcements')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('id')
      .range(page * size, (page + 1) * size - 1);
    if (filter) q = q.eq('is_published', filter === 'published');
    if (search) q = q.ilike(en ? 'title_en' : 'title_hi', `%${search}%`);
    void q.then((r) => {
      if (!active) return;
      if (r.error) {
        E(r.error.message);
        R([]);
      } else {
        R(r.data);
        T(r.count ?? 0);
      }
    });
    return () => {
      active = false;
    };
  }, [page, rev, filter, search, en]);
  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    B(true);
    try {
      const r = await fn();
      if (r.error) throw r.error;
      E('Saved / सहेजा गया');
      V((v) => v + 1);
      D(null);
    } catch (err) {
      E(String((err as Error).message ?? err));
    } finally {
      B(false);
    }
  }
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Announcements / घोषणाएँ</h1>
      <p role="status">{error}</p>
      <form
        key={edit?.id ?? 'new'}
        className="border rounded p-4 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const get = (k: string) => String(f.get(k) ?? '').trim();
          const data = {
            title_en: get('title_en'),
            title_hi: get('title_hi'),
            body_en: get('body_en'),
            body_hi: get('body_hi'),
            source_url: get('source_url') || null,
            is_published: false,
          };
          if (
            !data.title_en ||
            !data.title_hi ||
            !data.body_en ||
            !data.body_hi ||
            (data.source_url && !/^https:\/\/\S+$/.test(data.source_url))
          ) {
            E('Invalid fields / अमान्य जानकारी');
            return;
          }
          void run(() =>
            edit
              ? requireSupabase().from('announcements').update(data).eq('id', edit.id).select('id').single()
              : requireSupabase().from('announcements').insert(data).select('id').single(),
          );
        }}
      >
        {(['title_hi', 'title_en', 'body_hi', 'body_en', 'source_url'] as const).map((k) => (
          <label className="block" key={k}>
            {k}
            <textarea
              className="block border p-2 w-full"
              name={k}
              required={k !== 'source_url'}
              maxLength={k.startsWith('title') ? 160 : k === 'source_url' ? 500 : 4000}
              defaultValue={edit?.[k] ?? ''}
            />
          </label>
        ))}
        <button disabled={busy} className="border p-2">
          Save draft / ड्राफ्ट सहेजें
        </button>
        <button type="button" className="border p-2" onClick={() => D(null)}>
          New / नया
        </button>
      </form>
      <input
        aria-label="Search announcements"
        className="border p-2"
        value={search}
        onChange={(e) => {
          S(e.target.value);
          P(0);
        }}
      />
      <select
        aria-label="Publication status"
        className="border p-2"
        value={filter}
        onChange={(e) => {
          F(e.target.value);
          P(0);
        }}
      >
        <option value="">All</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
      </select>
      {rows.map((r) => (
        <article key={r.id} className="border rounded p-3 space-y-2">
          <strong>{en ? r.title_en : r.title_hi}</strong>
          <p>{r.is_published ? 'Published' : 'Draft'}</p>
          <button className="border p-2" onClick={() => D(r)}>
            Edit
          </button>
          <button
            disabled={busy}
            className="border p-2"
            onClick={() => {
              if (window.confirm('Confirm publication change?'))
                void run(() =>
                  requireSupabase()
                    .from('announcements')
                    .update({ is_published: !r.is_published })
                    .eq('id', r.id)
                    .select('id')
                    .single(),
                );
            }}
          >
            {r.is_published ? 'Unpublish' : 'Approve & publish'}
          </button>
          <button
            disabled={busy}
            className="border p-2"
            onClick={() => {
              if (window.confirm('Delete announcement?'))
                void run(() => requireSupabase().from('announcements').delete().eq('id', r.id).select('id').single());
            }}
          >
            Delete
          </button>
        </article>
      ))}
      <Pager page={page} setPage={P} total={total} />
    </section>
  );
}
