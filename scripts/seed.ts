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
    { name: 'Udupi Sagar 5th Block', dLat: 0.0018, dLng: -0.0021 },
    { name: 'Dakhni Biryani House', dLat: -0.0012, dLng: -0.0034 },
    { name: 'Kaveri Filter Coffee 80ft Rd', dLat: 0.0029, dLng: 0.0019 },
    { name: 'Banyan Leaf Kitchen 4th Block', dLat: 0.0007, dLng: 0.0028 },
    { name: 'South Gate Rolls & Grill', dLat: -0.0024, dLng: -0.0011 },
    { name: 'Namma Dosa Corner 6th Block', dLat: 0.0035, dLng: -0.0015 },
    { name: '80ft Road Wok', dLat: -0.0005, dLng: -0.0042 },
    { name: 'Garam Masala Express', dLat: 0.0041, dLng: 0.0004 },
    { name: 'Madiwala Cross Bakery', dLat: -0.0031, dLng: 0.0025 },
  ],
  'HSR Layout': [
    { name: 'Sector 2 Idli House', dLat: 0.0021, dLng: -0.0018 },
    { name: '27th Main Darshini', dLat: -0.0019, dLng: 0.0026 },
    { name: 'Agara Spice Route', dLat: 0.0034, dLng: 0.0014 },
    { name: 'Malnad Kitchen HSR', dLat: -0.0008, dLng: -0.0029 },
    { name: '19th Main Bakehouse', dLat: 0.0011, dLng: 0.0037 },
    { name: 'Deccan Tandoor Express', dLat: -0.0028, dLng: -0.0012 },
    { name: '14th Main Rice Bowl Co.', dLat: 0.0042, dLng: -0.0022 },
    { name: 'HSR Courtyard Tiffins', dLat: -0.0035, dLng: 0.0009 },
  ],
  Indiranagar: [
    { name: '100ft Road Darshini', dLat: 0.0014, dLng: -0.0006 },
    { name: '12th Main Brew & Bake', dLat: -0.0023, dLng: 0.0018 },
    { name: 'Halasuru Biryani Co.', dLat: 0.0031, dLng: -0.0024 },
    { name: 'Domlur Tiffin Room', dLat: -0.0011, dLng: -0.0033 },
    { name: 'CMH Road Shawarma', dLat: 0.0009, dLng: 0.0029 },
    { name: 'Indiranagar Curry Pot', dLat: -0.0032, dLng: 0.0005 },
    { name: 'East End Noodle Bar', dLat: 0.0025, dLng: 0.0031 },
    { name: '80ft Road Meals & Curries', dLat: -0.0006, dLng: 0.0041 },
  ],
};

const RIDER_NAMES = [
  'Karthik R',
  'Imran S',
  'Praveen Gowda',
  'Deepak Verma',
  'Senthil N',
  'Harish Kulkarni',
  'Gaurav Mishra',
  'Faizal Khan',
  'Vivek Menon',
  'Rakesh Yadav',
  'Manjunath B',
  'Darshan Shetty',
  'Naveen Reddy',
  'Salman Pasha',
  'Vinod Nair',
  'Kiran Patil',
  'Santosh Das',
  'Mahesh Hegde',
  'Lokesh Kumar',
  'Girish Acharya',
  'Vikram Chauhan',
  'Sanjay Joshi',
  'Ashok Murthy',
  'Chetan Deshmukh',
  'Tarun Bose',
  'Wasim Ahmed',
  'Nitin Tiwari',
  'Raghu Prasad',
  'Arvind Iyer',
  'Bharath Chandra',
];

// Skewed realistic ratings: most between 4.1 and 4.85, with a tail down to 3.6
const SKEWED_RATINGS = [
  4.91, 4.86, 4.82, 4.78, 4.74, 4.71, 4.68, 4.63, 4.59, 4.55,
  4.52, 4.48, 4.44, 4.39, 4.35, 4.28, 4.21, 4.14, 3.92, 3.64,
];

// Skewed tenure in months: most riders under 8 months, a few veterans up to 40 months
const SKEWED_TENURE_MONTHS = [
  2, 3, 4, 5, 6, 7, 3, 5, 8, 11,
  4, 6, 2, 14, 19, 7, 1, 28, 36, 40,
];

// Skewed wait distribution: mostly 6 to 14 min, occasional 25+ min bottlenecks
const SKEWED_WAIT_MINUTES = [
  6, 8, 9, 11, 12, 7, 14, 10, 27,
  8, 13, 6, 17, 9, 25, 11, 7, 31,
  12, 8, 10, 29, 6, 14, 9,
];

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

  console.log('Seeding 25 Bengaluru restaurants...');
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

  console.log('Seeding demo logins and 60 zone riders...');
  const demoUsersPayload = [
    {
      role: 'rider' as const,
      name: 'Arjun Kumar',
      phone: '+919876543210',
      zone_id: koramangala.id as string,
      rating: 4.84,
      tenure_months: 14,
      verified: true,
      available: true,
    },
    {
      role: 'store_manager' as const,
      name: 'Priya Nair',
      phone: '+919876543211',
      zone_id: koramangala.id as string,
      rating: 4.92,
      tenure_months: 22,
      verified: true,
      available: false,
    },
    {
      role: 'store_manager' as const,
      name: 'Rohan Shetty',
      phone: '+919876543212',
      zone_id: hsr.id as string,
      rating: 4.88,
      tenure_months: 17,
      verified: true,
      available: false,
    },
    {
      role: 'store_manager' as const,
      name: 'Ananya Rao',
      phone: '+919876543213',
      zone_id: indiranagar.id as string,
      rating: 4.9,
      tenure_months: 19,
      verified: true,
      available: false,
    },
  ];

  const riderPoolPayload = Array.from({ length: 60 }, (_, idx) => {
    const zone = insertedZones[idx % insertedZones.length];
    const baseName = RIDER_NAMES[idx % RIDER_NAMES.length];
    const suffix = idx >= RIDER_NAMES.length ? ` ${Math.floor(idx / RIDER_NAMES.length) + 1}` : '';
    const rating = SKEWED_RATINGS[(idx * 3) % SKEWED_RATINGS.length];
    const tenureMonths = SKEWED_TENURE_MONTHS[(idx * 7) % SKEWED_TENURE_MONTHS.length];
    const verified = idx % 4 !== 3;
    const available = idx % 5 !== 4;
    const phoneNum = 9012301000 + idx * 13;

    return {
      role: 'rider' as const,
      name: `${baseName}${suffix}`,
      phone: `+91${phoneNum}`,
      zone_id: zone.id as string,
      rating,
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

  console.log('Seeding 3 Bengaluru dark stores...');
  const { data: insertedStores, error: storesError } = await supabase
    .from('stores')
    .insert([
      {
        name: 'Koramangala 4th Block Hub',
        brand: 'Zepto',
        zone_id: koramangala.id,
        lat: 12.9344,
        lng: 77.6262,
        manager_id: korManager.id,
      },
      {
        name: 'HSR Sector 2 Store',
        brand: 'Blinkit',
        zone_id: hsr.id,
        lat: 12.9114,
        lng: 77.6461,
        manager_id: hsrManager.id,
      },
      {
        name: 'Indiranagar 100ft Hub',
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

  const RIDER_WAIT_NOTES_HIGH = [
    'Gate closed, use side entrance. Orders backed up.',
    '12 riders waiting outside counter.',
    'Kitchen running 25 min behind on Swiggy and Zomato.',
    'Packaging delayed, security holding pickups at gate.',
  ];
  const RIDER_WAIT_NOTES_MID = [
    'Counter busy, taking 10 to 14 min.',
    'Two bulk orders ahead at pickup desk.',
    'Moderate rush near 5th Block lane.',
  ];
  const RIDER_WAIT_NOTES_LOW = [
    'Packet ready on shelf, quick handoff.',
    'No queue right now.',
    'In and out in 6 min.',
  ];

  // Cluster recent reports within the past 55 min so map markers reflect live wait bands
  insertedRestaurants.forEach((rest, idx) => {
    const zoneRiders = allRiders.filter((r) => r.zone_id === rest.zone_id);
    const rider = zoneRiders[idx % zoneRiders.length];
    const waitVal = SKEWED_WAIT_MINUTES[idx % SKEWED_WAIT_MINUTES.length];
    const minsAgo = 4 + ((idx * 3) % 48);
    const note =
      waitVal >= 20
        ? RIDER_WAIT_NOTES_HIGH[idx % RIDER_WAIT_NOTES_HIGH.length]
        : waitVal >= 10
          ? RIDER_WAIT_NOTES_MID[idx % RIDER_WAIT_NOTES_MID.length]
          : RIDER_WAIT_NOTES_LOW[idx % RIDER_WAIT_NOTES_LOW.length];

    reportPayloads.push({
      zone_id: rest.zone_id as string,
      restaurant_id: rest.id as string,
      rider_id: rider.id as string,
      type: 'wait_time',
      value_minutes: waitVal,
      note,
      created_at: new Date(now - minsAgo * 60_000).toISOString(),
    });
  });

  // Add older 65-120 min traffic and demand notes across micro-areas
  const HISTORICAL_NOTES = [
    { type: 'traffic' as const, area: 'Koramangala', text: 'Sony World signal jammed toward Ejipura.' },
    { type: 'high_demand' as const, area: 'Koramangala', text: 'Lunch surge near 5th Block, stacks coming fast.' },
    { type: 'traffic' as const, area: 'HSR Layout', text: '27th Main dug up near Sector 2 turn.' },
    { type: 'high_demand' as const, area: 'HSR Layout', text: 'Evening grocery rush near Agara lake.' },
    { type: 'traffic' as const, area: 'Indiranagar', text: '100 Feet Road slow near 12th Main signal.' },
    { type: 'high_demand' as const, area: 'Indiranagar', text: 'Dinner orders picking up along CMH Road.' },
  ];

  for (let i = 0; i < 18; i++) {
    const sample = HISTORICAL_NOTES[i % HISTORICAL_NOTES.length];
    const zone = zoneByName.get(sample.area)!;
    const zoneRiders = allRiders.filter((r) => r.zone_id === zone.id);
    const rider = zoneRiders[(i + 3) % zoneRiders.length];
    const minsAgo = 65 + i * 3;
    reportPayloads.push({
      zone_id: zone.id as string,
      restaurant_id: null,
      rider_id: rider.id as string,
      type: sample.type,
      value_minutes: null,
      note: sample.text,
      created_at: new Date(now - minsAgo * 60_000).toISOString(),
    });
  }

  const { error: reportsError } = await supabase.from('zone_reports').insert(reportPayloads);
  if (reportsError) {
    throw new Error(`Failed to insert zone_reports: ${reportsError.message}`);
  }

  console.log('Seeding wait_logs and orders_log...');
  const apps: DeliveryApp[] = ['swiggy', 'zomato', 'zepto', 'blinkit', 'rapido'];
  const DEMO_WAIT_SERIES = [8, 12, 6, 26, 11, 9];
  const waitLogPayloads = Array.from({ length: 18 }, (_, i) => {
    const isDemo = i < 6;
    const rider = isDemo ? demoRider : allRiders[(i * 3) % allRiders.length];
    const zoneRests = insertedRestaurants.filter((r) => r.zone_id === rider.zone_id);
    const rest = zoneRests[i % zoneRests.length];
    const waitMin = isDemo ? DEMO_WAIT_SERIES[i] : SKEWED_WAIT_MINUTES[i % SKEWED_WAIT_MINUTES.length];
    // Cluster demo rider waits across recent lunch/dinner windows within the trailing 7 days
    const hoursAgo = isDemo ? [4, 19, 28, 43, 67, 92][i] : 1 + (i % 2);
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
      pickup: 'Koramangala 4th Block Hub',
      drop: 'Koramangala 1st Block',
      distance_km: 1.7,
      payout_inr: 61,
      wait_minutes: 3,
      created_at: new Date(now - 24 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'swiggy' as const,
      pickup: 'Udupi Sagar 5th Block',
      drop: 'Ejipura Signal',
      distance_km: 2.6,
      payout_inr: 73,
      wait_minutes: 14,
      created_at: new Date(now - 17 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'zomato' as const,
      pickup: 'Dakhni Biryani House',
      drop: 'HSR Sector 1',
      distance_km: 3.4,
      payout_inr: 87,
      wait_minutes: 9,
      created_at: new Date(now - 11 * 60_000).toISOString(),
    },
    {
      rider_id: demoRider.id,
      app: 'blinkit' as const,
      pickup: '80ft Road Hub',
      drop: 'Koramangala 6th Block',
      distance_km: 1.3,
      payout_inr: 43,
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
    // Keep demo rider invited so they see a pending shift offer immediately on login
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

  console.log('Seed completed.');
  console.log('Demo Rider: +91 98765 43210 (OTP: 1234)');
  console.log('Demo Store Manager: +91 98765 43211 (OTP: 1234)');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
