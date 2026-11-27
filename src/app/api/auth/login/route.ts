import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getSessionCookieOptions, signSessionToken } from '@/lib/auth/session';
import { loginSchema } from '@/lib/validation/schemas';
import type { User } from '@/lib/types/database';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid login input' },
        { status: 400 },
      );
    }

    const { role, phone, name, zoneId } = parsed.data;
    const normalizedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/^0+/, '')}`;
    const supabase = getSupabaseAdmin();

    const { data: existingUser, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .or(`phone.eq.${phone},phone.eq.${normalizedPhone}`)
      .limit(1)
      .maybeSingle<User>();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    let user = existingUser;

    if (user && user.role !== role) {
      return NextResponse.json(
        {
          error: `This phone number is registered as a ${
            user.role === 'rider' ? 'Rider' : 'Store Manager'
          }. Switch role or use another number.`,
        },
        { status: 400 },
      );
    }

    if (!user) {
      let resolvedZoneId = zoneId;
      if (!resolvedZoneId) {
        const { data: firstZone } = await supabase
          .from('zones')
          .select('id')
          .order('name')
          .limit(1)
          .maybeSingle<{ id: string }>();

        if (!firstZone) {
          return NextResponse.json(
            { error: 'No zones found. Please run database seed first.' },
            { status: 503 },
          );
        }
        resolvedZoneId = firstZone.id;
      }

      const { data: createdUser, error: insertError } = await supabase
        .from('users')
        .insert({
          role,
          name: name ?? (role === 'rider' ? 'Bengaluru Rider' : 'Dark Store Manager'),
          phone: normalizedPhone,
          zone_id: resolvedZoneId,
          rating: 4.75,
          tenure_months: 6,
          verified: true,
          available: role === 'rider',
        })
        .select('*')
        .single<User>();

      if (insertError || !createdUser) {
        return NextResponse.json(
          { error: insertError?.message ?? 'Could not create user' },
          { status: 500 },
        );
      }
      user = createdUser;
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
    const message = err instanceof Error ? err.message : 'Login failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
