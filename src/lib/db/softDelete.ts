// src/lib/db/softDelete.ts
import { supabase } from './supabase';

export async function softDelete(table: string, id: string): Promise<void> {
  await supabase
    .from(table)
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);
}

export async function restore(table: string, id: string): Promise<void> {
  await supabase
    .from(table)
    .update({ deleted_at: null })
    .eq('id', id);
}
