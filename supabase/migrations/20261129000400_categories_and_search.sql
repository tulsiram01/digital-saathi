-- The nine service categories are site structure (editable by admins), not factual content.
insert into public.service_categories (slug, name_en, name_hi, sort_order, is_published) values
  ('government', 'Government Services', 'सरकारी सेवाएँ', 1, true),
  ('education', 'Education and Students', 'शिक्षा और विद्यार्थी', 2, true),
  ('farmers', 'Farming and Farmers', 'खेती और किसान', 3, true),
  ('health', 'Health', 'स्वास्थ्य', 4, true),
  ('money', 'Banking and Money', 'बैंकिंग और पैसा', 5, true),
  ('jobs', 'Jobs and Employment', 'नौकरी और रोज़गार', 6, true),
  ('utilities', 'Bills and Utilities', 'बिल और जन-सुविधाएँ', 7, true),
  ('transport', 'Transport and Travel', 'परिवहन और यात्रा', 8, true),
  ('digital-safety', 'Digital Safety', 'डिजिटल सुरक्षा', 9, true)
on conflict (slug) do nothing;

-- SECURITY INVOKER keeps RLS in force. is_published is also filtered explicitly so that
-- staff, who can read drafts, never see them in public search.
create function public.search_content(term text, max_results int default 10)
returns table (kind text, id uuid, slug text, title_en text, title_hi text)
language sql stable security invoker set search_path = '' as $$
  with q as (select lower(left(btrim(coalesce(term, '')), 80)) as t),
  found as (
    select 'category' as kind, c.id, c.slug, c.name_en as title_en, c.name_hi as title_hi,
           concat_ws(' ', c.name_en, c.name_hi) as body
    from public.service_categories c where c.is_published
    union all
    select 'service', s.id, null, s.name_en, s.name_hi,
           concat_ws(' ', s.name_en, s.name_hi, s.description_en, s.description_hi)
    from public.services s where s.is_published
    union all
    select 'article', a.id, a.slug, a.title_en, a.title_hi,
           concat_ws(' ', a.title_en, a.title_hi, a.body_en, a.body_hi)
    from public.knowledge_articles a where a.is_published
  )
  select f.kind, f.id, f.slug, f.title_en, f.title_hi
  from found f, q
  where char_length(q.t) >= 2 and strpos(lower(f.body), q.t) > 0
  order by (strpos(lower(f.title_en), q.t) > 0 or strpos(lower(f.title_hi), q.t) > 0) desc, f.title_en, f.id
  limit least(greatest(coalesce(max_results, 10), 1), 30)
$$;
revoke all on function public.search_content(text, int) from public;
grant execute on function public.search_content(text, int) to anon, authenticated;
