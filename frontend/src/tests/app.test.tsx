import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EventItem } from '../api/types';
import { AuthProvider } from '../context/AuthContext';

const mockEvent: EventItem = {
  id: 'ev-test-1',
  title: 'Annual Campus Hackathon 2026',
  slug: 'annual-hackathon-2026',
  description: 'A 24 hour coding sprint for all students.',
  category_id: 'cat-tech',
  category_name: 'Technical',
  category_color: '#3b82f6',
  club_id: 'club-gdsc',
  club_name: 'GDSC Campus',
  venue_id: 'v-1',
  venue_name: 'Main Auditorium',
  venue_building: 'Block A',
  is_online: 0,
  start_time: '2026-11-28T10:00:00Z',
  end_time: '2026-11-29T10:00:00Z',
  registration_deadline: '2026-11-27T10:00:00Z',
  capacity: 200,
  is_free: 1,
  ticket_price: 0,
  eligibility: 'All students',
  target_audience: 'Developers',
  status: 'approved',
  created_by: 'u-1',
  is_featured: 1,
  registration_count: 50,
  available_seats: 150,
  is_registered: false,
  is_saved: false,
};

describe('Frontend UI Components', () => {
  it('renders EventCard with title, venue, and available seats', () => {
    render(
      <AuthProvider>
        <BrowserRouter>
          <EventCard event={mockEvent} />
        </BrowserRouter>
      </AuthProvider>
    );

    expect(screen.getByText('Annual Campus Hackathon 2026')).toBeInTheDocument();
    expect(screen.getByText('Main Auditorium')).toBeInTheDocument();
    expect(screen.getByText('150 seats left')).toBeInTheDocument();
    expect(screen.getByText('by GDSC Campus')).toBeInTheDocument();
  });

  it('renders Badges with proper variant styles', () => {
    render(<Badge variant="success">Confirmed Pass</Badge>);
    expect(screen.getByText('Confirmed Pass')).toBeInTheDocument();
  });

  it('renders Button with text and triggers click events', () => {
    let clicked = false;
    render(
      <Button variant="primary" onClick={() => (clicked = true)}>
        Register Now
      </Button>
    );

    const btn = screen.getByText('Register Now');
    btn.click();
    expect(clicked).toBe(true);
  });
});
