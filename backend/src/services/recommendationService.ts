import { getDb } from '../db/connection.js';
import { EventItem } from '../types/index.js';

export function getPersonalizedRecommendations(userId?: string, limit = 8): EventItem[] {
  const db = getDb();
  const now = new Date().toISOString();

  // If unauthenticated or no userId provided, return upcoming popular approved events
  if (!userId) {
    return db.prepare(`
      SELECT e.*, c.name as club_name, c.logo_url as club_logo,
             cat.name as category_name, cat.color as category_color,
             v.name as venue_name, v.building as venue_building,
             (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
      FROM events e
      JOIN clubs c ON e.club_id = c.id
      JOIN event_categories cat ON e.category_id = cat.id
      LEFT JOIN venues v ON e.venue_id = v.id
      WHERE e.status = 'approved' AND e.end_time > ?
      ORDER BY e.is_featured DESC, registration_count DESC, e.start_time ASC
      LIMIT ?
    `).all(now, limit) as EventItem[];
  }

  // 1. Fetch user's interests (categories)
  const interests = db.prepare(`
    SELECT category_id FROM user_interests WHERE user_id = ?
  `).all(userId) as Array<{ category_id: string }>;
  const userCategoryIds = new Set(interests.map((i) => i.category_id));

  // 2. Fetch clubs followed by user
  const follows = db.prepare(`
    SELECT club_id FROM club_follows WHERE user_id = ?
  `).all(userId) as Array<{ club_id: string }>;
  const userClubIds = new Set(follows.map((f) => f.club_id));

  // 3. Fetch past registered categories
  const pastRegistrations = db.prepare(`
    SELECT DISTINCT e.category_id
    FROM event_registrations r
    JOIN events e ON r.event_id = e.id
    WHERE r.user_id = ?
  `).all(userId) as Array<{ category_id: string }>;
  const pastCategoryIds = new Set(pastRegistrations.map((p) => p.category_id));

  // 4. Fetch all upcoming approved events
  const events = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count,
           (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = ? AND r.status = 'confirmed') as is_registered,
           (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = ?) as is_saved
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE e.status = 'approved' AND e.end_time > ?
  `).all(userId, userId, now) as Array<EventItem & { is_registered?: number; is_saved?: number }>;

  const nowDate = new Date();
  const nextWeekDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // Compute recommendation score for each event
  const scoredEvents = events.map((ev) => {
    let score = 0;

    // A. User selected category interests: +35 points
    if (userCategoryIds.has(ev.category_id)) {
      score += 35;
    }

    // B. Followed club: +30 points
    if (userClubIds.has(ev.club_id)) {
      score += 30;
    }

    // C. Past registered event in same category: +20 points
    if (pastCategoryIds.has(ev.category_id)) {
      score += 20;
    }

    // D. Saved event: +15 points
    if (ev.is_saved) {
      score += 15;
    }

    // E. Featured: +15 points
    if (ev.is_featured) {
      score += 15;
    }

    // F. Happening within next 7 days: +10 points
    const evStart = new Date(ev.start_time);
    if (evStart >= nowDate && evStart <= nextWeekDate) {
      score += 10;
    }

    // G. Popularity ratio (0 to 15 points)
    const capacity = ev.capacity || 100;
    const regCount = ev.registration_count || 0;
    score += Math.min(15, Math.round((regCount / capacity) * 15));

    return {
      ...ev,
      is_registered: Boolean(ev.is_registered),
      is_saved: Boolean(ev.is_saved),
      available_seats: Math.max(0, ev.capacity - (ev.registration_count || 0)),
      recommendation_score: score,
    };
  });

  // Sort descending by recommendation score, then by start_time
  scoredEvents.sort((a, b) => {
    if (b.recommendation_score !== a.recommendation_score) {
      return b.recommendation_score - a.recommendation_score;
    }
    return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
  });

  return scoredEvents.slice(0, limit);
}
