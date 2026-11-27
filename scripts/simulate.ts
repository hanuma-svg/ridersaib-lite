import { loadLocalEnv } from './load-env';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import type { ReportType } from '../src/lib/types/database';

loadLocalEnv();

const TRAFFIC_NOTES = [
  'Slow moving traffic near Sony World Signal',
  'Waterlogging slowing 80ft Road junction',
  'Heavy evening bottleneck on Outer Ring Road',
  'Metro barricade causing 10m detour near 100ft Rd',
];

const DEMAND_NOTES = [
  'Sudden rain surge — high Swiggy/Zomato orders',
  'Zepto & Blinkit 10-min surge near residential blocks',
  'Dinner rush starting early — strong payout multipliers',
  'Multiple stacked grocery orders available',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDelayMs(): number {
  return 3000 + Math.floor(Math.random() * 3000);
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
    valueMinutes = randomItem([5, 8, 10, 14, 18, 22, 28, 32]);
    note =
      valueMinutes >= 20
        ? `${rest.name}: ${valueMinutes}+ min kitchen delay`
        : valueMinutes >= 10
          ? `${rest.name}: ~${valueMinutes} min pickup queue`
          : `${rest.name}: Fast ${valueMinutes} min handoff`;
  } else if (roll < 0.83) {
    type = 'traffic';
    note = `${zone.name}: ${randomItem(TRAFFIC_NOTES)}`;
  } else {
    type = 'high_demand';
    note = `${zone.name}: ${randomItem(DEMAND_NOTES)}`;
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
    console.log(`[sim] ${zone.name} | ${type}${valueMinutes !== null ? ` (${valueMinutes}m)` : ''} — ${note}`);
  }

  // Occasionally accept an invited shift response so store dashboards fill in real time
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
        console.log(`[sim] Shift response ${target.id} accepted!`);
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
