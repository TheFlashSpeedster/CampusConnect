export type UserRole = 'student' | 'organiser' | 'club_admin' | 'venue_admin' | 'super_admin';

export type EventStatus = 
  | 'draft' 
  | 'pending_approval' 
  | 'approved' 
  | 'rejected' 
  | 'changes_requested' 
  | 'cancelled' 
  | 'completed';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  rollNumber?: string;
  department?: string;
  yearOfStudy?: number;
  avatarUrl?: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description?: string;
  category_id: string;
  category_name: string;
  category_color: string;
  category_slug?: string;
  club_id: string;
  club_name: string;
  club_logo?: string;
  club_slug?: string;
  venue_id?: string;
  venue_name?: string;
  venue_building?: string;
  venue_room?: string;
  is_online: number | boolean;
  meeting_link?: string;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  capacity: number;
  is_free: number | boolean;
  ticket_price: number;
  eligibility: string;
  target_audience: string;
  contact_email?: string;
  contact_phone?: string;
  poster_url?: string;
  status: EventStatus;
  rejection_reason?: string;
  approval_notes?: string;
  created_by: string;
  creator_name?: string;
  is_featured: number | boolean;
  registration_count: number;
  available_seats: number;
  is_registered?: boolean;
  is_saved?: boolean;
  registration_status?: 'confirmed' | 'cancelled' | 'waitlisted' | 'attended';
  ticket_code?: string;
  waitlist_position?: number;
  tags?: string[];
  conflicts?: Array<{
    id: string;
    conflict_type: string;
    severity: string;
    description: string;
  }>;
}

export interface ConflictReport {
  type: 'venue' | 'schedule' | 'audience';
  severity: 'hard' | 'advisory';
  conflictingEventId?: string;
  conflictingEventTitle?: string;
  venueName?: string;
  startTime: string;
  endTime: string;
  description: string;
}

export interface ClashCheckResult {
  hasHardConflict: boolean;
  hasAdvisoryConflict: boolean;
  conflicts: ConflictReport[];
}

export interface Club {
  id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
  logo_url?: string;
  banner_url?: string;
  contact_email?: string;
  status?: 'active' | 'suspended' | 'pending';
  member_count?: number;
  event_count?: number;
  follower_count?: number;
  is_followed?: boolean;
}

export interface Venue {
  id: string;
  name: string;
  building: string;
  room_number?: string;
  capacity: number;
  facilities: string[];
  isActive: boolean;
  total_events_hosted?: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'registration' | 'reminder' | 'approval' | 'clash' | 'announcement' | 'waitlist';
  link?: string;
  is_read: number;
  created_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
  error?: {
    message: string;
    code?: string;
    details?: any;
  };
}
