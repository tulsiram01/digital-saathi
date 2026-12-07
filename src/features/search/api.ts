import { supabase } from '@/lib/supabase';
import { searchPages, toHit, type SearchHit } from './logic';

export type SearchResult = { hits: SearchHit[]; databaseFailed: boolean };

export async function search(term: string, limit: number): Promise<SearchResult> {
  const pages = searchPages(term);
  if (!supabase) return { hits: pages.slice(0, limit), databaseFailed: true };
  try {
    const { data, error } = await supabase.rpc('search_content', { term, max_results: limit });
    if (error) throw error;
    const found = data.map(toHit).filter((hit): hit is SearchHit => hit !== null);
    return { hits: [...pages, ...found].slice(0, limit), databaseFailed: false };
  } catch {
    return { hits: pages.slice(0, limit), databaseFailed: true };
  }
}
