import { describe, it, expect, beforeAll } from 'vitest';
import { detectClashes } from '../services/clashDetectionService.js';
import { seedDatabase } from '../db/seed.js';

describe('Clash Detection Engine', () => {
  beforeAll(async () => {
    await seedDatabase();
  });

  it('should detect a hard venue conflict when two events occupy the same venue at the same time', () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    
    // Test parameters matching event-clash-seminar-a (venue-seminar-1, now + 4 days)
    const result = detectClashes({
      venueId: 'venue-seminar-1',
      startTime: new Date(now + 4 * day + 1 * 3600 * 1000).toISOString(),
      endTime: new Date(now + 4 * day + 3 * 3600 * 1000).toISOString(),
      categoryId: 'cat-tech',
      targetAudience: 'Computer Science Students',
    });

    expect(result.hasHardConflict).toBe(true);
    expect(result.conflicts.length).toBeGreaterThan(0);
    const hardConflict = result.conflicts.find((c) => c.severity === 'hard');
    expect(hardConflict).toBeDefined();
    expect(hardConflict?.type).toBe('venue');
  });

  it('should detect venue blackout maintenance periods', () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    // venue-audi has a blackout at now + 5 days
    const result = detectClashes({
      venueId: 'venue-audi',
      startTime: new Date(now + 5 * day + 1 * 3600 * 1000).toISOString(),
      endTime: new Date(now + 5 * day + 3 * 3600 * 1000).toISOString(),
    });

    expect(result.hasHardConflict).toBe(true);
    const blackoutConflict = result.conflicts.find((c) => c.description.includes('blacked out'));
    expect(blackoutConflict).toBeDefined();
  });

  it('should NOT report a hard conflict when times do not overlap', () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const result = detectClashes({
      venueId: 'venue-seminar-1',
      startTime: new Date(now + 20 * day).toISOString(),
      endTime: new Date(now + 20 * day + 2 * 3600 * 1000).toISOString(),
    });

    expect(result.hasHardConflict).toBe(false);
  });
});
