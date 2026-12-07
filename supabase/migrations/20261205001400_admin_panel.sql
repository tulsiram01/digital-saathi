-- Admin-only publishing for announcements and knowledge articles; moderators retain government draft workflow and feedback.
drop policy announcements_insert on public.announcements;
drop policy announcements_update on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated with check ((select private.is_admin()));
create policy announcements_update on public.announcements for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy knowledge_articles_insert on public.knowledge_articles;
drop policy knowledge_articles_update on public.knowledge_articles;
create policy knowledge_articles_insert on public.knowledge_articles for insert to authenticated with check ((select private.is_admin()));
create policy knowledge_articles_update on public.knowledge_articles for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
-- Keep audit records read-only to API roles.
revoke insert, update, delete, truncate on public.audit_logs from anon, authenticated;
-- Prevent a content edit from retaining publication without a separate review action.
create function private.admin_reset_publication() returns trigger language plpgsql set search_path = '' as $$
begin
 if tg_op = 'UPDATE' then
  if (to_jsonb(new) - 'is_published' - 'updated_at') is distinct from (to_jsonb(old) - 'is_published' - 'updated_at') then new.is_published := false; end if;
 end if;
 return new;
end $$;
create trigger admin_reset_announcement before update on public.announcements for each row execute function private.admin_reset_publication();
create trigger admin_reset_article before update on public.knowledge_articles for each row execute function private.admin_reset_publication();
