export type UserRole = 'student' | 'organiser' | 'club_admin' | 'venue_admin' | 'super_admin';

export type EventStatus = 
  | 'draft' 
  | 'pending_approval' 
  | 'approved' 
  | 'rejected' 
  | 'changes_requested' 
  | 'cancelled' 
  | 'completed';

export type RegistrationStatus = 'confirmed' | 'cancelled' | 'waitlisted' | 'attended';

export type ConflictType = 'venue' | 'schedule' | 'audience';
export type ConflictSeverity = 'hard' | 'advisory';

export interface User {
  id: string;
  email: string;
  password_hash?: string;
  role: UserRole;
  is_verified: number;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  user_id: string;
  full_name: string;
  roll_number?: string | null;
  department?: string | null;
  year_of_study?: number | null;
  phone?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Club {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  category: string;
  logo_url?: string | null;
  banner_url?: string | null;
  contact_email?: string | null;
  lead_user_id?: string | null;
  status: 'active' | 'suspended' | 'pending';
  created_at: string;
  updated_at: string;
}

export interface Venue {
  id: string;
  name: string;
  building: string;
  room_number?: string | null;
  capacity: number;
  facilities?: string | null; // JSON string
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface VenueAvailability {
  id: string;
  venue_id: string;
  title: string;
  start_time: string;
  end_time: string;
  reason?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface EventCategory {
  id: string;
  name: string;
  slug: string;
  color: string;
  description?: string | null;
  created_at?: string;
}

export interface EventTag {
  id: string;
  name: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description?: string | null;
  category_id: string;
  category_name?: string;
  category_color?: string;
  club_id: string;
  club_name?: string;
  club_logo?: string;
  venue_id?: string | null;
  venue_name?: string | null;
  venue_building?: string | null;
  is_online: number;
  meeting_link?: string | null;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  capacity: number;
  is_free: number;
  ticket_price: number;
  eligibility: string;
  target_audience: string;
  contact_email?: string | null;
  contact_phone?: string | null;
  poster_url?: string | null;
  status: EventStatus;
  rejection_reason?: string | null;
  approval_notes?: string | null;
  created_by: string;
  creator_name?: string;
  approved_by?: string | null;
  approved_at?: string | null;
  is_featured: number;
  created_at: string;
  updated_at: string;
  // Computed / aggregated
  registration_count?: number;
  available_seats?: number;
  is_registered?: boolean;
  is_saved?: boolean;
  registration_status?: RegistrationStatus | null;
  tags?: string[];
}

export interface ConflictReport {
  type: ConflictType;
  severity: ConflictSeverity;
  conflictingEventId?: string;
  conflictingEventTitle?: string;
  venueName?: string;
  startTime: string;
  endTime: string;
  description: string;
  reason?: string;
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
