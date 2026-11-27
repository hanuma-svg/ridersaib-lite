export type UserRole = 'rider' | 'store_manager';
export type ReportType = 'wait_time' | 'traffic' | 'high_demand' | 'other';
export type DeliveryApp = 'swiggy' | 'zomato' | 'zepto' | 'blinkit' | 'rapido' | 'other';
export type ShiftStatus = 'open' | 'filled' | 'cancelled' | 'completed';
export type ShiftResponseStatus = 'invited' | 'accepted' | 'declined';

export interface Zone {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  zone_id: string;
  rating: number;
  tenure_months: number;
  verified: boolean;
  available: boolean;
  created_at: string;
}

export interface Restaurant {
  id: string;
  name: string;
  zone_id: string;
  lat: number;
  lng: number;
}

export interface Store {
  id: string;
  name: string;
  brand: string;
  zone_id: string;
  lat: number;
  lng: number;
  manager_id: string | null;
}

export interface ZoneReport {
  id: string;
  zone_id: string;
  restaurant_id: string | null;
  rider_id: string;
  type: ReportType;
  value_minutes: number | null;
  note: string;
  created_at: string;
}

export interface WaitLog {
  id: string;
  rider_id: string;
  restaurant_id: string;
  app: DeliveryApp;
  arrived_at: string;
  picked_up_at: string;
  wait_minutes: number;
}

export interface OrderLog {
  id: string;
  rider_id: string;
  app: DeliveryApp;
  pickup: string;
  drop: string;
  distance_km: number;
  payout_inr: number;
  wait_minutes: number;
  created_at: string;
}

export interface ShiftRequest {
  id: string;
  store_id: string;
  zone_id: string;
  riders_needed: number;
  start_time: string;
  end_time: string;
  hourly_rate_inr: number;
  status: ShiftStatus;
  created_at: string;
}

export interface ShiftResponse {
  id: string;
  shift_request_id: string;
  rider_id: string;
  status: ShiftResponseStatus;
  responded_at: string | null;
}

export interface SessionUser {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  zone_id: string;
}
