import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { Zone } from '@/lib/types/database';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('zones')
      .select('*')
      .order('name', { ascending: true })
      .returns<Zone[]>();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ zones: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load zones';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
