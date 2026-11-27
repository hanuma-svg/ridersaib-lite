import { z } from 'zod';

export const userRoleSchema = z.enum(['rider', 'store_manager']);
export const reportTypeSchema = z.enum(['wait_time', 'traffic', 'high_demand', 'other']);
export const deliveryAppSchema = z.enum([
  'swiggy',
  'zomato',
  'zepto',
  'blinkit',
  'rapido',
  'other',
]);
export const shiftResponseStatusSchema = z.enum(['accepted', 'declined']);

export const loginSchema = z.object({
  role: userRoleSchema,
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,13}$/, 'Enter a valid 10–13 digit phone number'),
  otp: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, 'Enter a 4-digit OTP (use 1234 for demo)'),
  name: z.string().trim().min(2).max(60).optional(),
  zoneId: z.string().uuid().optional(),
});

export const demoLoginSchema = z.object({
  role: userRoleSchema,
});

export const createZoneReportSchema = z.object({
  zone_id: z.string().uuid(),
  restaurant_id: z.string().uuid().nullable().optional(),
  type: reportTypeSchema,
  value_minutes: z.number().int().min(0).max(180).nullable().optional(),
  note: z.string().trim().max(240).default(''),
});

export const createWaitLogSchema = z.object({
  restaurant_id: z.string().uuid(),
  app: deliveryAppSchema.default('swiggy'),
  arrived_at: z.string().datetime(),
  picked_up_at: z.string().datetime(),
  wait_minutes: z.number().int().min(0).max(360),
});

export const createOrderLogSchema = z.object({
  app: deliveryAppSchema,
  pickup: z.string().trim().min(2, 'Pickup is required').max(120),
  drop: z.string().trim().min(2, 'Drop is required').max(120),
  distance_km: z.number().positive('Distance must be > 0').max(100),
  payout_inr: z.number().min(0, 'Payout must be >= 0').max(10000),
  wait_minutes: z.number().int().min(0).max(180).default(0),
});

export const createShiftRequestSchema = z
  .object({
    store_id: z.string().uuid().optional(),
    zone_id: z.string().uuid(),
    riders_needed: z.number().int().min(1).max(50),
    start_time: z.string().datetime(),
    end_time: z.string().datetime(),
    hourly_rate_inr: z.number().int().min(50).max(2000),
  })
  .refine((data) => new Date(data.end_time) > new Date(data.start_time), {
    message: 'End time must be after start time',
    path: ['end_time'],
  });

export const inviteRidersSchema = z.object({
  topN: z.number().int().min(1).max(50).optional(),
  riderIds: z.array(z.string().uuid()).min(1).max(50).optional(),
});

export const respondShiftSchema = z.object({
  status: shiftResponseStatusSchema,
});

export const updateProfileSchema = z.object({
  available: z.boolean().optional(),
  zone_id: z.string().uuid().optional(),
});
