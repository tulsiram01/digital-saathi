import { requireSupabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
type Tables = Database['public']['Tables'];
type Owned = 'tasks'|'reminders'|'expenses'|'budgets'|'documents'|'study_sessions'|'study_plans'|'subjects'|'study_notes'|'exams'|'timetable_entries'|'bookmarks'|'feedback';
async function all<K extends Owned>(table: K, id: string): Promise<Tables[K]['Row'][]> {
  const db = requireSupabase();
  const rows: Tables[K]['Row'][] = [];
  for (let offset=0;;offset+=500) {
    const {data,error}=await db.from(table).select('*').filter('user_id','eq',id).order('id').range(offset,offset+499);
    if(error) throw error;
    rows.push(...(data as unknown as Tables[K]['Row'][]));
    if(data.length<500) return rows;
  }
}
export async function loadDashboard(id:string) {
 const db=requireSupabase();
 const [profile,tasks,reminders,expenses,documents,sessions,bookmarks]=await Promise.all([
 db.from('profiles').select('*').eq('id',id).maybeSingle(),all('tasks',id),all('reminders',id),all('expenses',id),all('documents',id),all('study_sessions',id),all('bookmarks',id)]);
 if(profile.error) throw profile.error;
 const serviceIds=bookmarks.flatMap(b=>b.service_id?[b.service_id]:[]);
 const articleIds=bookmarks.flatMap(b=>b.article_id?[b.article_id]:[]);
 const services: Pick<Tables['services']['Row'],'id'|'name_hi'|'name_en'>[]=[];
 const articles: Pick<Tables['knowledge_articles']['Row'],'id'|'slug'|'title_hi'|'title_en'>[]=[];
 for(let i=0;i<serviceIds.length;i+=100){const r=await db.from('services').select('id,name_hi,name_en').in('id',serviceIds.slice(i,i+100)).eq('is_published',true);if(r.error)throw r.error;services.push(...r.data);}
 for(let i=0;i<articleIds.length;i+=100){const r=await db.from('knowledge_articles').select('id,slug,title_hi,title_en').in('id',articleIds.slice(i,i+100)).eq('is_published',true);if(r.error)throw r.error;articles.push(...r.data);}
 return {profile:profile.data,tasks,reminders,expenses,documents,sessions,bookmarks,services,articles};
}
export async function exportData(id:string){
 const db=requireSupabase(); const profile=await db.from('profiles').select('*').eq('id',id).maybeSingle();if(profile.error)throw profile.error;
 const tables:Owned[]=['tasks','reminders','expenses','budgets','documents','study_sessions','study_plans','subjects','study_notes','exams','timetable_entries','bookmarks','feedback'];
 const entries=await Promise.all(tables.map(async table=>[table,await all(table,id)] as const));
 return {exported_at:new Date().toISOString(),profile:profile.data,...Object.fromEntries(entries)};
}
export async function requestDeletion(id:string){
 const db=requireSupabase(); const existing=await all('feedback',id);
 if(existing.some(r=>r.message==='Account deletion request'&&r.status!=='closed'))return;
 const {error}=await db.from('feedback').insert({category:'other',message:'Account deletion request'});if(error)throw error;
}
