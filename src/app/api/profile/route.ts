import { NextResponse } from 'next/server';
import { getSession, getSessionCookieOptions, signSessionToken } from '@/lib/auth/session';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { updateProfileSchema } from '@/lib/validation/schemas';
import type { User } from '@/lib/types/database';

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid profile update' },
        { status: 400 },
      );
    }

    const updates: Partial<Pick<User, 'available' | 'zone_id'>> = {};
    if (typeof parsed.data.available === 'boolean') {
      updates.available = parsed.data.available;
    }
    if (parsed.data.zone_id) {
      updates.zone_id = parsed.data.zone_id;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', session.id)
      .select('*')
      .single<User>();

    if (error || !user) {
      return NextResponse.json({ error: error?.message ?? 'Update failed' }, { status: 500 });
    }

    const token = await signSessionToken({
      id: user.id,
      role: user.role,
      name: user.name,
      phone: user.phone,
      zone_id: user.zone_id,
    });

    const response = NextResponse.json({ user });
    response.cookies.set({ ...getSessionCookieOptions(), value: token });
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update profile';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
