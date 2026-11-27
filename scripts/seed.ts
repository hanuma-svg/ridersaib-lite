import { loadLocalEnv } from './load-env';
import { getSupabaseAdmin } from '../src/lib/supabase/admin';
import type { DeliveryApp, ReportType } from '../src/lib/types/database';

loadLocalEnv();

const ZONES = [
  { name: 'Koramangala', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'HSR Layout', city: 'Bengaluru', lat: 12.9121, lng: 77.6446 },
  { name: 'Indiranagar', city: 'Bengaluru', lat: 12.9784, lng: 77.6408 },
] as const;

const RESTAURANTS_BY_ZONE: Record<string, Array<{ name: string; dLat: number; dLng: number }>> = {
  Koramangala: [
    { name: 'Truffles Koramangala', dLat: 0.0018, dLng: -0.0021 },
    { name: 'Meghana Foods 5th Block', dLat: -0.0012, dLng: -0.0034 },
    { name: 'Empire Restaurant 80ft Rd', dLat: 0.0029, dLng: 0.0019 },
    { name: 'Third Wave Coffee 4th Block', dLat: 0.0007, dLng: 0.0028 },
    { name: 'Leons Burgers & Wings', dLat: -0.0024, dLng: -0.0011 },
    { name: 'A2B Veg Koramangala', dLat: 0.0035, dLng: -0.0015 },
    { name: 'Brik Oven Koramangala', dLat: -0.0005, dLng: -0.0042 },
    { name: 'China Pearl 6th Block', dLat: 0.0041, dLng: 0.0004 },
    { name: 'Corner House Ice Cream', dLat: -0.0031, dLng: 0.0025 },
  ],
  'HSR Layout': [
    { name: 'Rameshwaram Cafe HSR', dLat: 0.0021, dLng: -0.0018 },
    { name: 'Asha Tiffins Sector 2', dLat: -0.0019, dLng: 0.0026 },
    { name: 'Nandhana Palace HSR', dLat: 0.0034, dLng: 0.0014 },
    { name: 'Chai Point 27th Main', dLat: -0.0008, dLng: -0.0029 },
    { name: 'Polar Bear 19th Main', dLat: 0.0011, dLng: 0.0037 },
    { name: 'California Burrito HSR', dLat: -0.0028, dLng: -0.0012 },
    { name: 'Biryani Blues 14th Main', dLat: 0.0042, dLng: -0.0022 },
    { name: 'Subway 27th Main', dLat: -0.0035, dLng: 0.0009 },
  ],
  Indiranagar: [
    { name: 'Toit Brewpub 100ft Rd', dLat: 0.0014, dLng: -0.0006 },
    { name: 'MTR 100 Feet Road', dLat: -0.0023, dLng: 0.0018 },
    { name: 'Rameshwaram Cafe Indiranagar', dLat: 0.0031, dLng: -0.0024 },
    { name: 'Sendhoor Coffee 12th Main', dLat: -0.0011, dLng: -0.0033 },
    { name: 'Bologna 12th Main', dLat: 0.0009, dLng: 0.0029 },
    { name: 'Chinita Real Mexican', dLat: -0.0032, dLng: 0.0005 },
    { name: 'Phobidden Fruit 12th Main', dLat: 0.0025, dLng: 0.0031 },
    { name: 'Umesh Refreshments', dLat: -0.0006, dLng: 0.0041 },
  ],
};

const FIRST_NAMES = [
  'Karthik',
  'Suresh',
  'Manjunath',
  'Darshan',
  'Praveen',
  'Naveen',
  'Ramesh',
  'Vinod',
  'Harish',
  'Deepak',
  'Kiran',
  'Santosh',
  'Mahesh',
  'Lokesh',
  'Girish',
  'Vikram',
  'Sanjay',
  'Rajesh',
  'Ashok',
  'Chetan',
];

const LAST_INITIALS = ['R', 'K', 'M', 'S', 'B', 'G', 'N', 'P', 'V', 'H'];

async function seed() {
  const supabase = getSupabaseAdmin();
  console.log('Clearing existing RiderSaib Lite demo data...');

  await supabase.from('shift_responses').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('shift_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('orders_log').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('wait_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('zone_reports').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('stores').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('restaurants').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('users').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('zones').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  console.log('Seeding 3 Bengaluru zones...');
  const { data: insertedZones, error: zonesError } = await supabase
    .from('zones')
    .insert(ZONES.map((z) => ({ ...z })))
    .select('*');

  if (zonesError || !insertedZones) {
    throw new Error(`Failed to insert zones: ${zonesError?.message}`);
  }

  const zoneByName = new Map(insertedZones.map((z) => [z.name as string, z]));
  const koramangala = zoneByName.get('Koramangala')!;
  const hsr = zoneByName.get('HSR Layout')!;
  const indiranagar = zoneByName.get('Indiranagar')!;

  console.log('Seeding 25 restaurants...');
  const restaurantRows = insertedZones.flatMap((zone) => {
    const items = RESTAURANTS_BY_ZONE[zone.name as string] ?? [];
    return items.map((r) => ({
      name: r.name,
      zone_id: zone.id as string,
      lat: Number((Number(zone.lat) + r.dLat).toFixed(6)),
      lng: Number((Number(zone.lng) + r.dLng).toFixed(6)),
    }));
  });

  const { data: insertedRestaurants, error: restError } = await supabase
    .from('restaurants')
    .insert(restaurantRows)
    .select('*');

  if (restError || !insertedRestaurants) {
    throw new Error(`Failed to insert restaurants: ${restError?.message}`);
  }

  console.log('Seeding demo users and 60 riders...');
  const demoUsersPayload = [
    {
      role: 'rider' as const,
      name: 'Arjun Kumar (Demo Rider)',
      phone: '+919876543210',
      zone_id: koramangala.id as string,
      rating: 4.88,
      tenure_months: 16,
      verified: true,
      available: true,
    },
    {
      role: 'store_manager' as const,
      name: 'Priya Nair (Demo Store Manager)',
      phone: '+919876543211',
      zone_id: koramangala.id as string,
      rating: 4.95,
      tenure_months: 24,
      verified: true,
      available: false,
    },
    {
      role: 'store_manager' as const,
      name: 'Rohan Shetty',
      phone: '+919876543212',
      zone_id: hsr.id as string,
      rating: 4.9,
      tenure_months: 18,
      verified: true,
      available: false,
    },
    {
      role: 'store_manager' as const,
      name: 'Ananya Rao',
      phone: '+919876543213',
      zone_id: indiranagar.id as string,
      rating: 4.92,
      tenure_months: 20,
      verified: true,
      available: false,
    },
  ];

  const riderPoolPayload = Array.from({ length: 60 }, (_, idx) => {
    const zone = insertedZones[idx % insertedZones.length];
    const first = FIRST_NAMES[idx % FIRST_NAMES.length];
    const last = LAST_INITIALS[Math.floor(idx / FIRST_NAMES.length) % LAST_INITIALS.length];
    const rating = Number((4.05 + ((idx * 17) % 93) / 100).toFixed(2));
    const tenureMonths = 2 + ((idx * 5) % 34);
    const verified = idx % 4 !== 3;
    const available = idx % 5 !== 4;
    const phoneNum = 9000001000 + idx;

    return {
      role: 'rider' as const,
      name: `${first} ${last}.`,
      phone: `+91${phoneNum}`,
      zone_id: zone.id as string,
      rating: Math.min(4.99, rating),
      tenure_months: tenureMonths,
      verified,
      available,
    };
  });

  const { data: insertedUsers, error: usersError } = await supabase
    .from('users')
    .insert([...demoUsersPayload, ...riderPoolPayload])
    .select('*');

  if (usersError || !insertedUsers) {
    throw new Error(`Failed to insert users: ${usersError?.message}`);
  }

  const demoRider = insertedUsers.find((u) => u.phone === '+919876543210')!;
  const korManager = insertedUsers.find((u) => u.phone === '+919876543211')!;
  const hsrManager = insertedUsers.find((u) => u.phone === '+919876543212')!;
  const indManager = insertedUsers.find((u) => u.phone === '+919876543213')!;
  const allRiders = insertedUsers.filter((u) => u.role === 'rider');

  console.log('Seeding 3 dark stores...');
  const { data: insertedStores, error: storesError } = await supabase
    .from('stores')
    .insert([
      {
        name: 'Zepto Koramangala 4th Block Hub',
        brand: 'Zepto',
        zone_id: koramangala.id,
        lat: 12.9344,
        lng: 77.6262,
        manager_id: korManager.id,
      },
      {
        name: 'Blinkit HSR Sector 2 Dark Store',
        brand: 'Blinkit',
        zone_id: hsr.id,
        lat: 12.9114,
        lng: 77.6461,
        manager_id: hsrManager.id,
      },
      {
        name: 'Swiggy Instamart Indiranagar 100ft',
        brand: 'Instamart',
        zone_id: indiranagar.id,
        lat: 12.9769,
        lng: 77.6401,
        manager_id: indManager.id,
      },
    ])
    .select('*');

  if (storesError || !insertedStores) {
    throw new Error(`Failed to insert stores: ${storesError?.message}`);
  }

  const now = Date.now();

  console.log('Seeding 2 hours of historical zone_reports...');
  const reportPayloads: Array<{
    zone_id: string;
    restaurant_id: string | null;
    rider_id: string;
    type: ReportType;
    value_minutes: number | null;
    note: string;
    created_at: string;
  }> = [];

  // Ensure every restaurant gets realistic wait_time reports in the last 55 mins (green/amber/red mix)
  insertedRestaurants.forEach((rest, idx) => {
    const zoneRiders = allRiders.filter((r) => r.zone_id === rest.zone_id);
    const rider = zoneRiders[idx % zoneRiders.length];
    const waitOptions = [6, 8, 12, 15, 22, 28, 7, 18, 25];
    const waitVal = waitOptions[idx % waitOptions.length];
    const minsAgo = 5 + (idx % 45);
    reportPayloads.push({
      zone_id: rest.zone_id as string,
      restaurant_id: rest.id as string,
      rider_id: rider.id as string,
      type: 'wait_time',
      value_minutes: waitVal,
      note:
        waitVal >= 20
          ? `${rest.name} kitchen backed up (${waitVal}m wait)`
          : waitVal >= 10
            ? `Moderate queue at ${rest.name}`
            : `Quick handoff at ${rest.name}`,
      created_at: new Date(now - minsAgo * 60_000).toISOString(),
    });
  });

  // Add older 60-120 min historical traffic & demand reports
  for (let i = 0; i < 18; i++) {
    const zone = insertedZones[i % insertedZones.length];
    const zoneRiders = allRiders.filter((r) => r.zone_id === zone.id);
    const rider = zoneRiders[(i + 3) % zoneRiders.length];
    const minsAgo = 65 + i * 3;
    const isTraffic = i % 2 === 0;
    reportPayloads.push({
      zone_id: zone.id as string,
      restaurant_id: null,
      rider_id: rider.id as string,
      type: isTraffic ? 'traffic' : 'high_demand',
      value_minutes: null,
      note: isTraffic
        ? `Slow signal junction in ${zone.name}`
        : `High order surge near ${zone.name} main road`,
      created_at: new Date(now - minsAgo * 60_000).toISOString(),
    });
  }

  const { error: reportsError } = await supabase.from('zone_reports').insert(reportPayloads);
  if (reportsError) {
    throw new Error(`Failed to insert zone_reports: ${reportsError.message}`);
  }

  console.log('Seeding wait_logs and orders_log...');
  const apps: DeliveryApp[] = ['swiggy', 'zomato', 'zepto', 'blinkit', 'rapido'];
  const waitLogPayloads = Array.from({ length: 18 }, (_, i) => {
    const isDemo = i < 6;
    const rider = isDemo ? demoRider : allRiders[(i * 3) % allRiders.length];
    const zoneRests = insertedRestaurants.filter((r) => r.zone_id === rider.zone_id);
    const rest = zoneRests[i % zoneRests.length];
    const waitMin = 6 + ((i * 5) % 21);
    const hoursAgo = isDemo ? (i + 1) * 8 : 1 + (i % 2);
    const arrivedAt = new Date(now - hoursAgo * 3600_000 - waitMin * 60_000);
    const pickedUpAt = new Date(arrivedAt.getTime() + waitMin * 60_000);

    return {
      rider_id: rider.id as string,
      restaurant_id: rest.id as string,
      app: apps[i % apps.length],
      arrived_at: arrivedAt.toISOString(),
      picked_up_at: pickedUpAt.toISOString(),
      wait_minutes: waitMin,
    };
  });

  const { error: waitError } = await supabase.from('wait_logs').insert(waitLogPayloads);
  if (waitError) {
    throw new Error(`Failed to insert wait_logs: ${waitError.message}`);
  }

  const ordersPayload = [
    {
      rider_id: demoRider.id,
      app: 'zepto' as const,
      pickup: 'Zepto Hub 4th Block',
      drop: 'Koramangala 1st Block',
      distance_km: 1.8,
      payout_inr: 68,
      wait_minutes: 3,
      created_at: new Date(now - 20 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'swiggy' as const,
      pickup: 'Truffles 5th Block',
      drop: 'Ejipura Signal',
      distance_km: 2.6,
      payout_inr: 74,
      wait_minutes: 14,
      created_at: new Date(now - 15 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'zomato' as const,
      pickup: 'Meghana Foods',
      drop: 'HSR Sector 1',
      distance_km: 3.4,
      payout_inr: 88,
      wait_minutes: 8,
      created_at: new Date(now - 10 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'blinkit' as const,
      pickup: 'Blinkit 80ft Rd',
      drop: 'Koramangala 6th Block',
      distance_km: 1.4,
      payout_inr: 56,
      wait_minutes: 2,
      created_at: new Date(now - 5 * 60_000).toISOString(),
    },
  ];

  const { error: ordersError } = await supabase.from('orders_log').insert(ordersPayload);
  if (ordersError) {
    throw new Error(`Failed to insert orders_log: ${ordersError.message}`);
  }

  console.log('Seeding shift_requests and shift_responses...');
  const korStore = insertedStores.find((s) => s.zone_id === koramangala.id)!;
  const hsrStore = insertedStores.find((s) => s.zone_id === hsr.id)!;

  const { data: insertedShifts, error: shiftsError } = await supabase
    .from('shift_requests')
    .insert([
      {
        store_id: korStore.id,
        zone_id: koramangala.id,
        riders_needed: 10,
        start_time: new Date(now + 60 * 60_000).toISOString(),
        end_time: new Date(now + 5 * 60 * 60_000).toISOString(),
        hourly_rate_inr: 165,
        status: 'open',
      },
      {
        store_id: hsrStore.id,
        zone_id: hsr.id,
        riders_needed: 6,
        start_time: new Date(now + 2 * 60 * 60_000).toISOString(),
        end_time: new Date(now + 6 * 60 * 60_000).toISOString(),
        hourly_rate_inr: 155,
        status: 'open',
      },
    ])
    .select('*');

  if (shiftsError || !insertedShifts) {
    throw new Error(`Failed to insert shift_requests: ${shiftsError?.message}`);
  }

  const korShift = insertedShifts[0];
  const korRiders = allRiders.filter(
    (r) => r.zone_id === koramangala.id && r.available && r.id !== demoRider.id,
  );

  const shiftResponsesPayload = [
    // Invite demo rider so they see a live invitation right away
    {
      shift_request_id: korShift.id,
      rider_id: demoRider.id,
      status: 'invited' as const,
      responded_at: null,
    },
    ...korRiders.slice(0, 4).map((r) => ({
      shift_request_id: korShift.id,
      rider_id: r.id as string,
      status: 'accepted' as const,
      responded_at: new Date(now - 10 * 60_000).toISOString(),
    })),
    ...korRiders.slice(4, 8).map((r) => ({
      shift_request_id: korShift.id,
      rider_id: r.id as string,
      status: 'invited' as const,
      responded_at: null,
    })),
  ];

  const { error: respError } = await supabase.from('shift_responses').insert(shiftResponsesPayload);
  if (respError) {
    throw new Error(`Failed to insert shift_responses: ${respError.message}`);
  }

  console.log('Seed completed successfully!');
  console.log('Demo Rider phone: +919876543210 (OTP: 1234)');
  console.log('Demo Store Manager phone: +919876543211 (OTP: 1234)');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
