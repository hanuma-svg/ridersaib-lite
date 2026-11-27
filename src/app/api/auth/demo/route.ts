import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getSessionCookieOptions, signSessionToken } from '@/lib/auth/session';
import { demoLoginSchema } from '@/lib/validation/schemas';
import type { User } from '@/lib/types/database';

const DEMO_PHONES = {
  rider: '+919876543210',
  store_manager: '+919876543211',
} as const;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = demoLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const { role } = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: demoUser } = await supabase
      .from('users')
      .select('*')
      .eq('phone', DEMO_PHONES[role])
      .maybeSingle<User>();

    let user = demoUser;

    if (!user) {
      const { data: fallbackUser } = await supabase
        .from('users')
        .select('*')
        .eq('role', role)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle<User>();

      user = fallbackUser ?? null;
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Demo user not found. Run database migrations and `npm run seed` first.' },
        { status: 503 },
      );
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
    const message = err instanceof Error ? err.message : 'Demo login failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
