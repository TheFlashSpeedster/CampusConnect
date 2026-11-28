import crypto from 'crypto';
import { getDb, closeDb } from './connection.js';
import { hashPassword } from '../utils/password.js';
import { runMigrations } from './migrate.js';
export async function seedDatabase() {
    console.log('Seeding CampusConnect database with rich demo data...');
    runMigrations();
    const db = getDb();
    const commonPasswordHash = await hashPassword('password123');
    db.transaction(() => {
        // Clear existing data to ensure clean idempotency
        db.exec(`
      DELETE FROM event_tag_relations;
      DELETE FROM event_tags;
      DELETE FROM event_conflicts;
      DELETE FROM event_approvals;
      DELETE FROM event_attendance;
      DELETE FROM event_registrations;
      DELETE FROM event_waitlist;
      DELETE FROM saved_events;
      DELETE FROM user_interests;
      DELETE FROM club_follows;
      DELETE FROM notifications;
      DELETE FROM notification_preferences;
      DELETE FROM venue_availability;
      DELETE FROM events;
      DELETE FROM club_members;
      DELETE FROM clubs;
      DELETE FROM venues;
      DELETE FROM event_categories;
      DELETE FROM user_profiles;
      DELETE FROM password_reset_tokens;
      DELETE FROM email_verification_tokens;
      DELETE FROM user_sessions;
      DELETE FROM design_thinking_records;
      DELETE FROM audit_logs;
      DELETE FROM users;
    `);
        // 1. Insert Event Categories
        const categories = [
            { id: 'cat-tech', name: 'Technical & Hackathons', slug: 'tech-hackathons', color: '#3b82f6', description: 'Coding competitions, hackathons, robotics, and developer jams' },
            { id: 'cat-workshops', name: 'Workshops & Bootcamps', slug: 'workshops-bootcamps', color: '#10b981', description: 'Hands-on skill building, masterclasses, and interactive labs' },
            { id: 'cat-cultural', name: 'Cultural & Performing Arts', slug: 'cultural-music', color: '#ec4899', description: 'Music concerts, dance showcases, theater, and fine arts' },
            { id: 'cat-design', name: 'Design & Creative', slug: 'design-creative', color: '#8b5cf6', description: 'UI/UX design sprints, poster making, photography, and film' },
            { id: 'cat-talks', name: 'Talks & Seminars', slug: 'talks-seminars', color: '#f59e0b', description: 'Guest lectures, industry keynotes, and alumni panels' },
            { id: 'cat-quizzes', name: 'Competitions & Quizzes', slug: 'competitions-quizzes', color: '#6366f1', description: 'Campus trivia, case study challenges, and debates' },
        ];
        const insertCat = db.prepare('INSERT INTO event_categories (id, name, slug, color, description) VALUES (?, ?, ?, ?, ?)');
        for (const c of categories) {
            insertCat.run(c.id, c.name, c.slug, c.color, c.description);
        }
        // 2. Insert Users & Profiles
        const users = [
            {
                id: 'user-superadmin',
                email: 'superadmin@campusconnect.internal',
                role: 'super_admin',
                fullName: 'Prof. Ramesh Verma',
                rollNumber: 'FAC-001',
                department: 'Dean of Student Affairs',
                year: 0,
            },
            {
                id: 'user-venueadmin',
                email: 'venueadmin@campusconnect.internal',
                role: 'venue_admin',
                fullName: 'Dr. Sunita Rao',
                rollNumber: 'FAC-014',
                department: 'Estate & Venue Office',
                year: 0,
            },
            {
                id: 'user-clubadmin',
                email: 'clubadmin@campusconnect.internal',
                role: 'club_admin',
                fullName: 'Ananya Deshmukh',
                rollNumber: '22BCS1045',
                department: 'Computer Science & Engineering',
                year: 3,
            },
            {
                id: 'user-organiser',
                email: 'organiser@campusconnect.internal',
                role: 'organiser',
                fullName: 'Kabir Mehta',
                rollNumber: '22ECE089',
                department: 'Electronics & Communication',
                year: 3,
            },
            {
                id: 'user-student',
                email: 'student@campusconnect.internal',
                role: 'student',
                fullName: 'Priya Sharma',
                rollNumber: '23BCS210',
                department: 'Computer Science & Engineering',
                year: 2,
            },
            {
                id: 'user-student2',
                email: 'rohan@campusconnect.internal',
                role: 'student',
                fullName: 'Rohan Gupta',
                rollNumber: '24MEC055',
                department: 'Mechanical Engineering',
                year: 1,
            },
            {
                id: 'user-student3',
                email: 'neha@campusconnect.internal',
                role: 'student',
                fullName: 'Neha Kapoor',
                rollNumber: '23DES012',
                department: 'Design & Visual Arts',
                year: 2,
            },
        ];
        const insertUser = db.prepare('INSERT INTO users (id, email, password_hash, role, is_verified) VALUES (?, ?, ?, ?, 1)');
        const insertProfile = db.prepare('INSERT INTO user_profiles (user_id, full_name, roll_number, department, year_of_study) VALUES (?, ?, ?, ?, ?)');
        const insertPrefs = db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)');
        for (const u of users) {
            insertUser.run(u.id, u.email, commonPasswordHash, u.role);
            insertProfile.run(u.id, u.fullName, u.rollNumber, u.department, u.year || null);
            insertPrefs.run(u.id);
        }
        // 3. User Interests for Priya
        db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)').run('user-student', 'cat-tech');
        db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)').run('user-student', 'cat-design');
        // 4. Insert Clubs
        const clubs = [
            {
                id: 'club-gdsc',
                name: 'Google Developer Student Club',
                slug: 'gdsc',
                description: 'Empowering campus students with cloud computing, mobile dev, AI/ML, and open-source software solutions.',
                category: 'Technology',
                leadUserId: 'user-clubadmin',
                contactEmail: 'gdsc@campusconnect.internal',
            },
            {
                id: 'club-design',
                name: 'Design & UX Guild',
                slug: 'design-guild',
                description: 'Campus creative community focused on UI/UX product design, typography, Figma jams, and visual systems.',
                category: 'Design',
                leadUserId: 'user-organiser',
                contactEmail: 'design@campusconnect.internal',
            },
            {
                id: 'club-robotics',
                name: 'Robotics & Automation Society',
                slug: 'robotics-society',
                description: 'Building autonomous bots, drone systems, IoT hardware, and participating in national robowars.',
                category: 'Engineering',
                leadUserId: 'user-clubadmin',
                contactEmail: 'robotics@campusconnect.internal',
            },
            {
                id: 'club-cultural',
                name: 'Sargam Cultural Club',
                slug: 'sargam-cultural',
                description: 'The heartbeat of campus cultural life, showcasing fusion music, classical dance, and band battles.',
                category: 'Cultural',
                leadUserId: 'user-organiser',
                contactEmail: 'sargam@campusconnect.internal',
            },
            {
                id: 'club-ecell',
                name: 'Entrepreneurship Cell (E-Cell)',
                slug: 'ecell',
                description: 'Nurturing student startup founders through venture pitch nights, angel investor connects, and incubators.',
                category: 'Business',
                leadUserId: 'user-clubadmin',
                contactEmail: 'ecell@campusconnect.internal',
            },
        ];
        const insertClub = db.prepare('INSERT INTO clubs (id, name, slug, description, category, lead_user_id, contact_email) VALUES (?, ?, ?, ?, ?, ?, ?)');
        const insertMember = db.prepare('INSERT INTO club_members (club_id, user_id, role) VALUES (?, ?, ?)');
        for (const cl of clubs) {
            insertClub.run(cl.id, cl.name, cl.slug, cl.description, cl.category, cl.leadUserId, cl.contactEmail);
            insertMember.run(cl.id, cl.leadUserId, 'admin');
        }
        // Follow GDSC and Design Guild for student Priya
        db.prepare('INSERT INTO club_follows (user_id, club_id) VALUES (?, ?)').run('user-student', 'club-gdsc');
        db.prepare('INSERT INTO club_follows (user_id, club_id) VALUES (?, ?)').run('user-student', 'club-design');
        // 5. Insert Venues
        const venues = [
            {
                id: 'venue-audi',
                name: 'APJ Abdul Kalam Auditorium',
                building: 'Academic Block A',
                roomNumber: 'Audi-1',
                capacity: 450,
                facilities: ['Surround Sound', 'Dual 4K Projector', 'Stage Lighting', 'Central AC', 'Green Rooms'],
            },
            {
                id: 'venue-seminar-1',
                name: 'CS Seminar Hall 101',
                building: 'Computer Science Building',
                roomNumber: 'CS-101',
                capacity: 120,
                facilities: ['HD Projector', 'Podium Mic', 'AC', 'Gigabit WiFi', 'Recording Camera'],
            },
            {
                id: 'venue-design-studio',
                name: 'Creative Prototyping Studio',
                building: 'Design & Architecture Wing',
                roomNumber: 'DA-302',
                capacity: 60,
                facilities: ['Whiteboards', 'Drafting Tables', 'Short Throw Projector', 'Movable Seating'],
            },
            {
                id: 'venue-amphi',
                name: 'Open Air Amphitheatre',
                building: 'Campus Central Gardens',
                roomNumber: 'OAT-Stage',
                capacity: 800,
                facilities: ['Outdoor Floodlights', 'Open Stage', 'Tiered Lawn Seating', 'High Power Audio Line'],
            },
            {
                id: 'venue-incubator',
                name: 'Venture Incubation Hub',
                building: 'Innovation & Research Park',
                roomNumber: 'IRP-204',
                capacity: 50,
                facilities: ['Smart Board', 'Video Conferencing Suite', 'Modular Desks'],
            },
        ];
        const insertVenue = db.prepare('INSERT INTO venues (id, name, building, room_number, capacity, facilities, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)');
        for (const v of venues) {
            insertVenue.run(v.id, v.name, v.building, v.roomNumber, v.capacity, JSON.stringify(v.facilities));
        }
        // 6. Venue Blackout Slot (Maintenance)
        db.prepare(`
      INSERT INTO venue_availability (id, venue_id, title, start_time, end_time, reason, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('avail-blackout-1', 'venue-audi', 'Annual Stage Lighting Rigging & Sound Calibration', new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), new Date(Date.now() + (5 * 24 + 6) * 60 * 60 * 1000).toISOString(), 'Electrical safety inspection and overhead rig maintenance', 'user-venueadmin');
        // 7. Events (Dates relative to now for dynamic testability)
        const now = Date.now();
        const day = 24 * 60 * 60 * 1000;
        const eventsList = [
            {
                id: 'event-hackathon-2026',
                title: 'HackCampus 2026: 24-Hour AI & Web Sprint',
                slug: 'hackcampus-2026',
                description: 'The flagship annual 24-hour hackathon hosted by GDSC. Build solutions addressing campus life, climate, and productivity using modern AI tools and web APIs. Mentors from top tech firms will be present.',
                shortDescription: 'Flagship 24-hour campus hackathon with over ₹50,000 in prizes.',
                categoryId: 'cat-tech',
                clubId: 'club-gdsc',
                venueId: 'venue-audi',
                isOnline: 0,
                meetingLink: null,
                startTime: new Date(now + 2 * day).toISOString(),
                endTime: new Date(now + 3 * day).toISOString(),
                registrationDeadline: new Date(now + 1.5 * day).toISOString(),
                capacity: 250,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'All registered B.Tech / BCA / MCA students',
                targetAudience: 'Coders, Developers & Problem Solvers',
                contactEmail: 'hack@campusconnect.internal',
                contactPhone: '+91 98765 43210',
                posterUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
                status: 'approved',
                createdBy: 'user-clubadmin',
                approvedBy: 'user-venueadmin',
                isFeatured: 1,
                tags: ['Hackathon', 'AI', 'FullStack', 'Prizes'],
            },
            {
                id: 'event-figma-masterclass',
                title: 'Design Systems & Micro-Interactions in Figma',
                slug: 'figma-masterclass',
                description: 'An intensive hands-on workshop guiding students through atomic design principles, token systems, auto-layout mastery, and interactive prototyping with component states.',
                shortDescription: 'Master modern design tokens and UI prototyping with Design Guild.',
                categoryId: 'cat-design',
                clubId: 'club-design',
                venueId: 'venue-design-studio',
                isOnline: 0,
                meetingLink: null,
                startTime: new Date(now + 1 * day).toISOString(),
                endTime: new Date(now + (1 * day + 3 * 3600 * 1000)).toISOString(),
                registrationDeadline: new Date(now + 0.8 * day).toISOString(),
                capacity: 45,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'Open to all design enthusiasts',
                targetAudience: 'UI/UX Designers & Frontend Developers',
                contactEmail: 'design@campusconnect.internal',
                contactPhone: '+91 98765 12345',
                posterUrl: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=1200&q=80',
                status: 'approved',
                createdBy: 'user-organiser',
                approvedBy: 'user-venueadmin',
                isFeatured: 1,
                tags: ['Figma', 'UIUX', 'DesignSystems'],
            },
            {
                id: 'event-clash-seminar-a',
                title: 'Web3 & Decentralized Identity Workshop',
                slug: 'web3-identity-workshop',
                description: 'Explore cryptographic keys, decentralized identifiers, and verifiable credentials. Hands-on coding session.',
                shortDescription: 'Hands-on blockchain and decentralized identity workshop.',
                categoryId: 'cat-tech',
                clubId: 'club-gdsc',
                venueId: 'venue-seminar-1',
                isOnline: 0,
                meetingLink: null,
                // Overlaps with event-clash-seminar-b at the exact same venue!
                startTime: new Date(now + 4 * day).toISOString(),
                endTime: new Date(now + (4 * day + 4 * 3600 * 1000)).toISOString(),
                registrationDeadline: new Date(now + 3 * day).toISOString(),
                capacity: 100,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'All students',
                targetAudience: 'Computer Science Students',
                contactEmail: 'gdsc@campusconnect.internal',
                contactPhone: null,
                posterUrl: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80',
                status: 'approved',
                createdBy: 'user-clubadmin',
                approvedBy: 'user-venueadmin',
                isFeatured: 0,
                tags: ['Web3', 'Security'],
            },
            {
                // INTENTIONAL HARD VENUE CONFLICT WITH event-clash-seminar-a
                id: 'event-clash-seminar-b',
                title: 'Competitive Coding Sprint: Trees & Graphs',
                slug: 'competitive-coding-trees-graphs',
                description: 'Deep dive into advanced graph algorithms, BFS/DFS optimizations, and dynamic programming on trees for placement prep.',
                shortDescription: 'Placement DSA preparation workshop covering graphs and DP.',
                categoryId: 'cat-tech',
                clubId: 'club-ecell',
                venueId: 'venue-seminar-1', // Same venue as Web3 workshop!
                isOnline: 0,
                meetingLink: null,
                // Overlapping time window!
                startTime: new Date(now + (4 * day + 1 * 3600 * 1000)).toISOString(),
                endTime: new Date(now + (4 * day + 5 * 3600 * 1000)).toISOString(),
                registrationDeadline: new Date(now + 3 * day).toISOString(),
                capacity: 100,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'Pre-final and Final year students',
                targetAudience: 'Computer Science Students',
                contactEmail: 'prep@campusconnect.internal',
                contactPhone: null,
                posterUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
                status: 'pending_approval', // Pending review, venue admin will see hard conflict badge!
                createdBy: 'user-organiser',
                approvedBy: null,
                isFeatured: 0,
                tags: ['DSA', 'Algorithms', 'Placement'],
            },
            {
                id: 'event-cultural-unplugged',
                title: 'Sargam Acoustic Night: Under the Stars',
                slug: 'sargam-acoustic-night',
                description: 'An evening of live unplugged acoustic music, poetry recitations, and campus band collaborations under the open skies.',
                shortDescription: 'Open air musical evening with live acoustic performances.',
                categoryId: 'cat-cultural',
                clubId: 'club-cultural',
                venueId: 'venue-amphi',
                isOnline: 0,
                meetingLink: null,
                startTime: new Date(now + 3 * day + 18 * 3600 * 1000).toISOString(),
                endTime: new Date(now + 3 * day + 22 * 3600 * 1000).toISOString(),
                registrationDeadline: new Date(now + 3 * day + 12 * 3600 * 1000).toISOString(),
                capacity: 500,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'All students & faculty',
                targetAudience: 'All Campus Community',
                contactEmail: 'sargam@campusconnect.internal',
                contactPhone: '+91 99887 76655',
                posterUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
                status: 'approved',
                createdBy: 'user-organiser',
                approvedBy: 'user-venueadmin',
                isFeatured: 1,
                tags: ['Music', 'Acoustic', 'NightLive'],
            },
            {
                id: 'event-startup-pitch',
                title: 'Campus Pitch Day: Seed Funding & VC Connect',
                slug: 'campus-pitch-day',
                description: 'Ten selected student startup teams present their minimum viable products to angel investors and industry operators for pilot funding.',
                shortDescription: 'Student startup demo day with angel investors.',
                categoryId: 'cat-talks',
                clubId: 'club-ecell',
                venueId: 'venue-incubator',
                isOnline: 0,
                meetingLink: null,
                startTime: new Date(now + 6 * day).toISOString(),
                endTime: new Date(now + (6 * day + 4 * 3600 * 1000)).toISOString(),
                registrationDeadline: new Date(now + 5 * day).toISOString(),
                capacity: 50,
                isFree: 1,
                ticketPrice: 0,
                eligibility: 'All aspiring student founders',
                targetAudience: 'Entrepreneurs & Innovators',
                contactEmail: 'ecell@campusconnect.internal',
                contactPhone: null,
                posterUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1200&q=80',
                status: 'approved',
                createdBy: 'user-clubadmin',
                approvedBy: 'user-venueadmin',
                isFeatured: 0,
                tags: ['Startup', 'Pitch', 'Venture'],
            },
        ];
        const insertEvent = db.prepare(`
      INSERT INTO events (
        id, title, slug, description, short_description, category_id, club_id, venue_id,
        is_online, meeting_link, start_time, end_time, registration_deadline, capacity,
        is_free, ticket_price, eligibility, target_audience, contact_email, contact_phone,
        poster_url, status, created_by, approved_by, approved_at, is_featured
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?
      )
    `);
        for (const ev of eventsList) {
            insertEvent.run(ev.id, ev.title, ev.slug, ev.description, ev.shortDescription, ev.categoryId, ev.clubId, ev.venueId, ev.isOnline, ev.meetingLink, ev.startTime, ev.endTime, ev.registrationDeadline, ev.capacity, ev.isFree, ev.ticketPrice, ev.eligibility, ev.targetAudience, ev.contactEmail, ev.contactPhone, ev.posterUrl, ev.status, ev.createdBy, ev.approvedBy || null, ev.approvedBy ? new Date().toISOString() : null, ev.isFeatured);
            // Tags
            for (const t of ev.tags) {
                let tagRecord = db.prepare('SELECT id FROM event_tags WHERE name = ?').get(t);
                let tagId = tagRecord?.id;
                if (!tagId) {
                    tagId = crypto.randomUUID();
                    db.prepare('INSERT INTO event_tags (id, name) VALUES (?, ?)').run(tagId, t);
                }
                db.prepare('INSERT INTO event_tag_relations (event_id, tag_id) VALUES (?, ?)').run(ev.id, tagId);
            }
        }
        // Record the intentional conflict between event-clash-seminar-b and event-clash-seminar-a
        db.prepare(`
      INSERT INTO event_conflicts (id, event_id, conflicting_event_id, conflict_type, severity, description)
      VALUES (?, ?, ?, 'venue', 'hard', 'Hard venue clash: CS Seminar Hall 101 is already booked by Web3 & Decentralized Identity Workshop')
    `).run(crypto.randomUUID(), 'event-clash-seminar-b', 'event-clash-seminar-a');
        // 8. Event Registrations for Priya Sharma
        db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-HACK-PR01')
    `).run(crypto.randomUUID(), 'event-hackathon-2026', 'user-student');
        db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-FIGMA-PR02')
    `).run(crypto.randomUUID(), 'event-figma-masterclass', 'user-student');
        // Saved event for Priya
        db.prepare('INSERT INTO saved_events (user_id, event_id) VALUES (?, ?)').run('user-student', 'event-cultural-unplugged');
        // 9. Notifications for Priya
        db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(crypto.randomUUID(), 'user-student', 'Ticket Confirmed: HackCampus 2026', 'Your registration for HackCampus 2026 is confirmed. Ticket: TKT-HACK-PR01.', 'registration', '/events/event-hackathon-2026');
        db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(crypto.randomUUID(), 'user-student', 'New Event from GDSC', 'Google Developer Student Club published "Web3 & Decentralized Identity Workshop".', 'announcement', '/events/event-clash-seminar-a');
        // 10. Notifications for Venue Admin
        db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(crypto.randomUUID(), 'user-venueadmin', 'Hard Conflict Detected: CS Seminar Hall 101', '"Competitive Coding Sprint" was submitted for a venue slot already occupied by "Web3 Workshop".', 'clash', '/admin/approvals');
        // 11. INT335 Design Thinking Project Deliverable Records
        const designThinkingDeliverables = [
            {
                id: 'dt-interview-1',
                category: 'research_interview',
                title: 'Student Interview 01: Third Year CS Student (Poster Blindness)',
                participantRole: 'student',
                data: {
                    participant: 'Student #1 (3rd Year CSE)',
                    date: '2026-10-12',
                    context: 'Missed Hackathon registration because poster was covered by a fest banner in Block B',
                    painPoints: [
                        'Over 40 posters on a single bulletin board; updates get buried within 24 hours',
                        'Forwarded WhatsApp messages contain broken links or dead Google Forms',
                        'Cannot tell which club has official hall approvals vs informal meetups',
                    ],
                    keyQuote: 'I literally saw the poster for the IoT hackathon the day after it ended because someone put an inter-hostel cricket poster directly over it.',
                    attendancePattern: 'Attended 3 events this semester, missed 5 due to late discovery.',
                },
            },
            {
                id: 'dt-interview-2',
                category: 'research_interview',
                title: 'Student Interview 02: First Year ECE Student (Information Fragmentation)',
                participantRole: 'student',
                data: {
                    participant: 'Student #2 (1st Year ECE)',
                    date: '2026-10-14',
                    context: 'Struggles to find beginner-friendly workshops among 20+ disparate WhatsApp groups',
                    painPoints: [
                        'WhatsApp group fatigue: 15+ student groups mute notifications constantly',
                        'No way to filter events by skill level or department interest',
                        'Clashes between club orientations on Friday evening forced a blind choice',
                    ],
                    keyQuote: 'There is so much noise in college group chats that everyone just mutes them. Genuine workshops get lost.',
                },
            },
            {
                id: 'dt-interview-3',
                category: 'research_interview',
                title: 'Club Organiser Interview 01: GDSC Tech Lead (Uncoordinated Schedules)',
                participantRole: 'organiser',
                data: {
                    participant: 'Organiser #1 (GDSC Core Team)',
                    date: '2026-10-18',
                    context: 'Low turnout at cloud workshop due to same-day robotics hackathon across the street',
                    painPoints: [
                        'No centralized campus calendar to check if other clubs are scheduling on the same date',
                        'Only 25 attendees showed up when 90 registered, because a major cultural fest clash occurred',
                        'Manual Google Form registrations lead to 40% no-show rates without automated reminders',
                    ],
                    keyQuote: 'We spent two weeks preparing a Flutter bootcamp only to realize the Robotics society was running their RoboRace at the exact same hour.',
                },
            },
            {
                id: 'dt-interview-4',
                category: 'research_interview',
                title: 'Venue Admin Interview: Estate Office Booking Officer (Double Booking Crises)',
                participantRole: 'admin',
                data: {
                    participant: 'Venue Officer (Estate Management)',
                    date: '2026-10-20',
                    context: 'Managing 12 campus venues with paper approval slips and sporadic emails',
                    painPoints: [
                        'Double-booked CS Seminar Hall twice last month due to parallel approvals',
                        'No visibility into event audience capacity vs hall seating capacity',
                        'Clubs book prime halls for 6 hours but only use them for 90 minutes',
                    ],
                    keyQuote: 'If two societies turn up at Kalam Audi with signed paper slips at 4 PM, it becomes an administrative nightmare.',
                },
            },
            {
                id: 'dt-persona-1',
                category: 'persona',
                title: 'Persona 1: Overwhelmed Priya (The Eager Campus Learner)',
                participantRole: 'student',
                data: {
                    name: 'Priya Sharma',
                    year: '2nd Year B.Tech CSE',
                    goals: ['Attend high-signal tech workshops', 'Build hackathon portfolio', 'Find design sessions without noise'],
                    frustrations: ['Too many WhatsApp forwards', 'Clashing event schedules force painful compromises', 'No unified calendar to sync with Google or phone'],
                    quote: 'I want to build things with other clubs, not spend hours scrolling through messy group chats.',
                },
            },
            {
                id: 'dt-persona-2',
                category: 'persona',
                title: 'Persona 2: Event Lead Ananya (The Stressed Club Organiser)',
                participantRole: 'organiser',
                data: {
                    name: 'Ananya Deshmukh',
                    year: '3rd Year Lead Organiser',
                    goals: ['Reach genuine student attendees', 'Prevent conflicting event clashes', 'Track real attendance without paper sign-in sheets'],
                    frustrations: ['No centralized schedule visibility', '40% no-shows with uncommitted Google forms', 'Lengthy paper venue approval cycles'],
                    quote: 'We need a system that warns us if another major event is targeting the same students before we print posters.',
                },
            },
            {
                id: 'dt-pov-1',
                category: 'pov_hmw',
                title: 'POV Statement & How Might We (HMW) Questions',
                participantRole: 'team',
                data: {
                    pov: 'Active campus students and dedicated club organisers need a unified, conflict-aware event platform because information is scattered across 50+ chaotic physical posters and chat groups, resulting in empty halls, high no-show rates, and frustrating schedule clashes.',
                    hmwQuestions: [
                        'HMW make event discovery personalized so students only see high-signal events matching their interests?',
                        'HMW detect and prevent venue and audience clashes BEFORE an event is publicized?',
                        'HMW make registration and waitlists transparent so student seats are not wasted?',
                        'HMW streamline venue approvals into a single audit-ready dashboard for university administration?',
                    ],
                },
            },
            {
                id: 'dt-ideation-1',
                category: 'ideation_idea',
                title: 'Ideation Screening Matrix & 30+ Solution Concepts',
                participantRole: 'team',
                data: {
                    selectedConcepts: [
                        'Unified Mobile-First Discovery Feed with rule-based recommendations',
                        'Automated 3-Tier Clash Detection Engine (Hard Venue + Schedule + Audience overlap)',
                        'Dynamic Waitlist Promotion (auto-promotes next in queue upon cancellation)',
                        'Role-Based Approval Workflows with real-time clash alerts for administrators',
                        'Full-width interactive campus calendar with Day/Week/Month and My-Events filtering',
                    ],
                    rejectedAlternatives: [
                        'Physical QR code stands only (Does not solve clash prevention)',
                        'WhatsApp Bot only (Fragile, easily rate-limited, no calendar view)',
                        'Generic Google Sheets registration (No concurrency control, duplicate signups, no waitlist)',
                    ],
                },
            },
        ];
        const insertDT = db.prepare(`
      INSERT INTO design_thinking_records (id, category, title, participant_role, data, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
        for (const dt of designThinkingDeliverables) {
            insertDT.run(dt.id, dt.category, dt.title, dt.participantRole, JSON.stringify(dt.data), 'user-superadmin');
        }
    })();
    console.log('CampusConnect database seeded successfully with realistic data!');
}
// Allow direct CLI invocation
if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
    seedDatabase().then(() => closeDb());
}
