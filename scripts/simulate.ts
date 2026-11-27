import { loadLocalEnv } from './load-env';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import type { ReportType } from '../src/lib/types/database';

loadLocalEnv();

const TRAFFIC_NOTES: Record<string, string[]> = {
  Koramangala: [
    'Sony World signal jammed toward 100ft Rd.',
    'Waterlogging slowing 80ft Road near Indoor Stadium.',
    '5th Block lane blocked by unloading truck.',
  ],
  'HSR Layout': [
    '27th Main signal taking two cycles near Sector 2.',
    'Slow traffic approaching Silk Board flyover ramp.',
    '19th Main bottleneck near BDA Complex.',
  ],
  Indiranagar: [
    'Metro barricade narrowing CMH Road near 100ft turn.',
    '12th Main double-parked cars slowing bikes.',
    'Domlur flyover ramp moving slow.',
  ],
};

const DEMAND_NOTES: Record<string, string[]> = {
  Koramangala: [
    'Light rain starting near 5th Block, orders stacking up.',
    'Zepto and Blinkit pings steady around 4th Block.',
    'Dinner rush building on 80ft Road.',
  ],
  'HSR Layout': [
    'Grocery surge around Sector 2 apartments.',
    'Steady Swiggy and Zomato payouts near 27th Main.',
    'Evening snack orders picking up on 14th Main.',
  ],
  Indiranagar: [
    'High order volume along 100 Feet Road.',
    'Stacked grocery pickups near 12th Main.',
    'Late evening dinner rush starting early.',
  ],
};

// Skewed toward realistic 6-14 min waits with occasional 25+ min spikes
const SIMULATED_WAIT_MINUTES = [6, 7, 8, 9, 10, 12, 13, 14, 18, 25, 29];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function isPeakIstHour(): boolean {
  const istHour = Number(
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(new Date()),
  );
  return (istHour >= 12 && istHour <= 14) || (istHour >= 19 && istHour <= 22);
}

function randomDelayMs(): number {
  // Slightly faster ticks during Bengaluru lunch/dinner peaks
  return isPeakIstHour()
    ? 3000 + Math.floor(Math.random() * 2000)
    : 4000 + Math.floor(Math.random() * 2000);
}

async function tick() {
  const supabase = getSupabaseAdmin();

  const [{ data: zones }, { data: restaurants }, { data: riders }] = await Promise.all([
    supabase.from('zones').select('id, name'),
    supabase.from('restaurants').select('id, name, zone_id'),
    supabase.from('users').select('id, name, zone_id').eq('role', 'rider'),
  ]);

  if (!zones?.length || !restaurants?.length || !riders?.length) {
    console.warn('Database looks empty. Run `npm run seed` first.');
    return;
  }

  const zone = randomItem(zones);
  const zoneRests = restaurants.filter((r) => r.zone_id === zone.id);
  const zoneRiders = riders.filter((r) => r.zone_id === zone.id);
  const rider = randomItem(zoneRiders.length ? zoneRiders : riders);

  const roll = Math.random();
  let type: ReportType = 'wait_time';
  let restaurantId: string | null = null;
  let valueMinutes: number | null = null;
  let note = '';

  if (roll < 0.65 && zoneRests.length > 0) {
    const rest = randomItem(zoneRests);
    type = 'wait_time';
    restaurantId = rest.id;
    valueMinutes = randomItem(SIMULATED_WAIT_MINUTES);
    note =
      valueMinutes >= 20
        ? randomItem([
            'Gate closed, use side entrance. Kitchen backed up.',
            `Long counter queue, ${valueMinutes} min wait.`,
          ])
        : valueMinutes >= 10
          ? `Steady queue, about ${valueMinutes} min pickup.`
          : `Ready on shelf, ${valueMinutes} min handoff.`;
  } else if (roll < 0.83) {
    type = 'traffic';
    note = randomItem(TRAFFIC_NOTES[zone.name] ?? ['Slow moving traffic at main junction.']);
  } else {
    type = 'high_demand';
    note = randomItem(DEMAND_NOTES[zone.name] ?? ['Orders picking up across the zone.']);
  }

  const { error: insertError } = await supabase.from('zone_reports').insert({
    zone_id: zone.id,
    restaurant_id: restaurantId,
    rider_id: rider.id,
    type,
    value_minutes: valueMinutes,
    note,
  });

  if (insertError) {
    console.error('[sim] Failed to insert zone_report:', insertError.message);
  } else {
    console.log(
      `[sim] ${zone.name} | ${type}${valueMinutes !== null ? ` (${valueMinutes}m)` : ''} - ${note}`,
    );
  }

  // Keep demo rider's pending invite untouched so live shift demos remain predictable
  if (Math.random() < 0.3) {
    const { data: demoRider } = await supabase
      .from('users')
      .select('id')
      .eq('phone', '+919876543210')
      .maybeSingle();

    let invitedQuery = supabase
      .from('shift_responses')
      .select('id, shift_request_id, rider_id')
      .eq('status', 'invited')
      .limit(10);

    if (demoRider?.id) {
      invitedQuery = invitedQuery.neq('rider_id', demoRider.id);
    }

    const { data: invited } = await invitedQuery;

    if (invited && invited.length > 0) {
      const target = randomItem(invited);

      const { error: acceptErr } = await supabase
        .from('shift_responses')
        .update({ status: 'accepted', responded_at: new Date().toISOString() })
        .eq('id', target.id);

      if (!acceptErr) {
        const { data: shift } = await supabase
          .from('shift_requests')
          .select('id, riders_needed, status')
          .eq('id', target.shift_request_id)
          .single();

        if (shift && shift.status === 'open') {
          const { count } = await supabase
            .from('shift_responses')
            .select('id', { count: 'exact', head: true })
            .eq('shift_request_id', shift.id)
            .eq('status', 'accepted');

          if ((count ?? 0) >= shift.riders_needed) {
            await supabase
              .from('shift_requests')
              .update({ status: 'filled' })
              .eq('id', shift.id);
          }
        }
        console.log(`[sim] Shift response ${target.id} accepted.`);
      }
    }
  }
}

async function run() {
  console.log('Starting RiderSaib Lite live simulator (Ctrl+C to stop)...');
  let running = true;
  process.on('SIGINT', () => {
    running = false;
    console.log('\nSimulator stopped.');
    process.exit(0);
  });

  while (running) {
    try {
      await tick();
    } catch (err) {
      console.error('[sim] Unexpected error:', err);
    }
    await new Promise((resolve) => setTimeout(resolve, randomDelayMs()));
  }
}

run();
