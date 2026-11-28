import crypto from 'crypto';
import { getDb, closeDb } from './connection.js';
import { hashPassword } from '../utils/password.js';
import { runMigrations } from './migrate.js';

export async function seedDatabase(): Promise<void> {
  console.log('Seeding CampusConnect database with rich LPU Phagwara demo data...');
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
      { id: 'cat-cultural', name: 'Cultural & Performing Arts', slug: 'cultural-music', color: '#ec4899', description: 'YouthVibe fests, One India, music concerts, and theater' },
      { id: 'cat-design', name: 'Design & Creative', slug: 'design-creative', color: '#8b5cf6', description: 'UI/UX design sprints, poster making, photography, and film' },
      { id: 'cat-talks', name: 'Talks & Seminars', slug: 'talks-seminars', color: '#f59e0b', description: 'Guest lectures, industry keynotes, and alumni panels' },
      { id: 'cat-quizzes', name: 'Competitions & Sports', slug: 'competitions-quizzes', color: '#6366f1', description: 'Campus sports meets, trivia, case challenges, and debates' },
    ];

    const insertCat = db.prepare('INSERT INTO event_categories (id, name, slug, color, description) VALUES (?, ?, ?, ?, ?)');
    for (const c of categories) {
      insertCat.run(c.id, c.name, c.slug, c.color, c.description);
    }

    // 2. Insert Users & Profiles (LPU, Phagwara Faculty & Students)
    const users = [
      {
        id: 'user-superadmin',
        email: 'superadmin@campusconnect.internal',
        role: 'super_admin',
        fullName: 'Prof. Ramesh Verma',
        rollNumber: 'FAC-LPU-001',
        department: 'Dean, Division of Student Affairs (DSW), LPU',
        year: 0,
      },
      {
        id: 'user-venueadmin',
        email: 'venueadmin@campusconnect.internal',
        role: 'venue_admin',
        fullName: 'Dr. Sunita Rao',
        rollNumber: 'FAC-LPU-014',
        department: 'Estate & Venue Clearance Office, LPU Phagwara',
        year: 0,
      },
      {
        id: 'user-clubadmin',
        email: 'clubadmin@campusconnect.internal',
        role: 'club_admin',
        fullName: 'Ananya Deshmukh',
        rollNumber: '12214045',
        department: 'School of Computer Science & Engineering, LPU',
        year: 3,
      },
      {
        id: 'user-organiser',
        email: 'organiser@campusconnect.internal',
        role: 'organiser',
        fullName: 'Kabir Mehta',
        rollNumber: '12208089',
        department: 'School of Electronics & Electrical Engg, LPU',
        year: 3,
      },
      {
        id: 'user-student',
        email: 'student@campusconnect.internal',
        role: 'student',
        fullName: 'Priya Sharma',
        rollNumber: '12304210',
        department: 'School of Computer Science & Engineering, LPU',
        year: 2,
      },
      {
        id: 'user-student2',
        email: 'rohan@campusconnect.internal',
        role: 'student',
        fullName: 'Rohan Gupta',
        rollNumber: '12401055',
        department: 'School of Mechanical Engineering, LPU',
        year: 1,
      },
      {
        id: 'user-student3',
        email: 'neha@campusconnect.internal',
        role: 'student',
        fullName: 'Neha Kapoor',
        rollNumber: '12312012',
        department: 'School of Design (Fashion & Multimedia), LPU',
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

    // 3. User Interests for Priya Sharma
    db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)').run('user-student', 'cat-tech');
    db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)').run('user-student', 'cat-design');
    db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)').run('user-student', 'cat-cultural');

    // 4. Insert Clubs (Authentic LPU Student Organizations & Societies)
    const clubs = [
      {
        id: 'club-gdsc',
        name: 'Google Developer Groups on Campus (GDG LPU)',
        slug: 'gdsc',
        description: 'LPU premier developer community empowering students with Cloud Computing, Flutter, Web3, and AI/ML solutions.',
        category: 'Technology',
        leadUserId: 'user-clubadmin',
        contactEmail: 'gdg@campusconnect.internal',
      },
      {
        id: 'club-mlsa',
        name: 'Microsoft Learn Student Ambassadors (MLSA LPU)',
        slug: 'mlsa-lpu',
        description: 'Student tech leaders spearheading Azure Cloud architectures, Copilot integrations, and modern DevOps masterclasses.',
        category: 'Technology',
        leadUserId: 'user-clubadmin',
        contactEmail: 'mlsa@campusconnect.internal',
      },
      {
        id: 'club-design',
        name: 'LPU Design & Media Guild',
        slug: 'design-guild',
        description: 'LPU creative collective specializing in UI/UX systems, Figma design jams, motion design, and university fests branding.',
        category: 'Design',
        leadUserId: 'user-organiser',
        contactEmail: 'design@campusconnect.internal',
      },
      {
        id: 'club-robotics',
        name: 'Robovolution Robotics & AI Society',
        slug: 'robotics-society',
        description: 'Building autonomous combat robots, FPV racing drones, embedded IoT hardware, and competing in national Robowars.',
        category: 'Engineering',
        leadUserId: 'user-clubadmin',
        contactEmail: 'robotics@campusconnect.internal',
      },
      {
        id: 'club-cultural',
        name: 'YouthVibe Cultural & Performing Arts Council',
        slug: 'sargam-cultural',
        description: 'The heartbeat of LPU cultural life, curating the global open fest YouthVibe, One India, battle of bands, and theater.',
        category: 'Cultural',
        leadUserId: 'user-organiser',
        contactEmail: 'youthvibe@campusconnect.internal',
      },
      {
        id: 'club-ecell',
        name: 'LPU Entrepreneurship Cell (E-Cell)',
        slug: 'ecell',
        description: 'Nurturing student startup founders through angel pitch nights, startup summits, and incubators at UniMall.',
        category: 'Business',
        leadUserId: 'user-clubadmin',
        contactEmail: 'ecell@campusconnect.internal',
      },
      {
        id: 'club-codechef',
        name: 'CodeChef & GfG Campus Chapter LPU',
        slug: 'codechef-lpu',
        description: 'Dedicated to competitive programming, algorithmic mastery, Dynamic Programming sprints, and placement preparation.',
        category: 'Technology',
        leadUserId: 'user-clubadmin',
        contactEmail: 'codechef@campusconnect.internal',
      },
      {
        id: 'club-cyber',
        name: 'CyberX & Null Chapter LPU',
        slug: 'cyberx-lpu',
        description: 'Offensive and defensive cybersecurity research, binary reverse engineering, ethical hacking bootcamps, and 24-hr CTFs.',
        category: 'Technology',
        leadUserId: 'user-clubadmin',
        contactEmail: 'cyberx@campusconnect.internal',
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
    db.prepare('INSERT INTO club_follows (user_id, club_id) VALUES (?, ?)').run('user-student', 'club-cultural');

    // 5. Insert Venues (Iconic LPU Phagwara Campus Venues)
    const venues = [
      {
        id: 'venue-sdm-audi',
        name: 'Shanti Devi Mittal Auditorium (SDM Audi)',
        building: 'Block 32 (Central Auditorium Wing)',
        roomNumber: 'SDM Main Hall',
        capacity: 2500,
        facilities: ['Surround Sound', 'Dual 4K Laser Projectors', 'Concert Stage Lighting', 'Central AC', 'VIP Green Rooms', 'Broadcast Deck'],
      },
      {
        id: 'venue-unipolis',
        name: 'Baldev Raj Mittal Unipolis',
        building: 'Central Campus Arena',
        roomNumber: 'Unipolis Stage',
        capacity: 10000,
        facilities: ['Mega Concert Stage', 'Line Array Sound Array', 'Gigantic LED Video Walls', 'Floodlight Towers', 'Crowd Barriers'],
      },
      {
        id: 'venue-block38-audi',
        name: 'Block 38 Computer Science Auditorium',
        building: 'School of Computer Science (Block 38)',
        roomNumber: 'Audi 38-101',
        capacity: 550,
        facilities: ['High-Density WiFi 6', 'Dual Projector System', 'Central AC', 'Acoustic Wall Paneling', 'Smart Podium'],
      },
      {
        id: 'venue-block34-lab',
        name: 'Turing Innovation & High Performance Lab',
        building: 'School of Computer Science (Block 34)',
        roomNumber: 'Lab 34-402',
        capacity: 120,
        facilities: ['High Spec Workstations', 'Gigabit Ethernet', 'Interactive Smart Board', 'Central AC'],
      },
      {
        id: 'venue-indoor-stadium',
        name: 'LPU Multi-Purpose Indoor Sports Complex',
        building: 'Indoor Stadium Complex',
        roomNumber: 'Main Arena',
        capacity: 2500,
        facilities: ['Synthetic Badminton & Basketball Courts', 'Digital LED Scoreboards', 'PA System', 'Locker Rooms'],
      },
      {
        id: 'venue-audi',
        name: 'APJ Abdul Kalam Conference Hall',
        building: 'Block 32',
        roomNumber: 'Audi-1',
        capacity: 450,
        facilities: ['Surround Sound', 'Dual 4K Projector', 'Stage Lighting', 'Central AC', 'Green Rooms'],
      },
      {
        id: 'venue-seminar-1',
        name: 'CS Seminar Hall 101',
        building: 'Block 38 (Computer Science)',
        roomNumber: 'CS-101',
        capacity: 120,
        facilities: ['HD Projector', 'Podium Mic', 'Central AC', 'Gigabit WiFi', 'Live Recording Setup'],
      },
      {
        id: 'venue-design-studio',
        name: 'Creative Prototyping Studio',
        building: 'Block 36 (School of Design)',
        roomNumber: 'SD-302',
        capacity: 60,
        facilities: ['Magnetic Whiteboards', 'Drafting Tables', 'Short-Throw 4K Projector', 'Ergonomic Modular Seating'],
      },
      {
        id: 'venue-amphi',
        name: 'DSW Open Air Amphitheatre',
        building: 'Block 13 (Division of Student Welfare)',
        roomNumber: 'DSW Stage',
        capacity: 800,
        facilities: ['Outdoor Floodlights', 'Open Amphitheatre Stage', 'Tiered Lawn Seating', 'High Power Audio Line'],
      },
      {
        id: 'venue-incubator',
        name: 'UniMall Startup Incubation Hub',
        building: 'UniMall Commercial Complex',
        roomNumber: 'Incubation Center 3rd Floor',
        capacity: 80,
        facilities: ['Interactive Smart Boards', 'VC Video Conferencing Suite', 'Modular Desks', 'Pitch Stage'],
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
    `).run(
      'avail-blackout-1',
      'venue-audi',
      'Annual Stage Lighting Rigging & Sound Calibration',
      new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      new Date(Date.now() + (5 * 24 + 6) * 60 * 60 * 1000).toISOString(),
      'Electrical safety inspection and overhead rig maintenance',
      'user-venueadmin'
    );

    // 7. Events (Dates relative to now for dynamic testability and calendar population)
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const eventsList = [
      {
        id: 'event-hackathon-2026',
        title: 'HackLPU 2026: 36-Hour National AI & Web Sprint',
        slug: 'hacklpu-2026',
        description: 'The flagship annual 36-hour hackathon hosted by GDG LPU at the Shanti Devi Mittal Auditorium. Build real-world solutions addressing campus life, AI agent workflows, and sustainability. Over ₹1,50,000 in cash prizes, developer kits, and fast-track recruitment opportunities.',
        shortDescription: 'Flagship 36-hour LPU campus hackathon with ₹1,50,000+ in prizes.',
        categoryId: 'cat-tech',
        clubId: 'club-gdsc',
        venueId: 'venue-sdm-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 2 * day).toISOString(),
        endTime: new Date(now + 3.5 * day).toISOString(),
        registrationDeadline: new Date(now + 1.5 * day).toISOString(),
        capacity: 600,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Open to all LPU students & invited university teams',
        targetAudience: 'Coders, AI Engineers & Full-Stack Developers',
        contactEmail: 'hacklpu@campusconnect.internal',
        contactPhone: '+91 98765 43210',
        posterUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['Hackathon', 'AI', 'LPU', 'FullStack', 'Prizes'],
      },
      {
        id: 'event-figma-masterclass',
        title: 'DesignSprint: UI/UX & Design Systems in Figma',
        slug: 'lpu-designsprint-figma',
        description: 'An intensive hands-on workshop guiding students through atomic design principles, token systems, auto-layout mastery, interactive prototyping, and component variables in Figma.',
        shortDescription: 'Master modern design tokens and UI prototyping with LPU Design Guild.',
        categoryId: 'cat-design',
        clubId: 'club-design',
        venueId: 'venue-design-studio',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 1 * day).toISOString(),
        endTime: new Date(now + (1 * day + 3 * 3600 * 1000)).toISOString(),
        registrationDeadline: new Date(now + 0.8 * day).toISOString(),
        capacity: 50,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Open to all design enthusiasts',
        targetAudience: 'UI/UX Designers & Product Enthusiasts',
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
        description: 'Explore cryptographic keys, decentralized identifiers, smart contracts, and verifiable credentials. Hands-on coding session.',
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
        contactEmail: 'gdg@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Web3', 'Security', 'Blockchain'],
      },
      {
        // INTENTIONAL HARD VENUE CONFLICT WITH event-clash-seminar-a
        id: 'event-clash-seminar-b',
        title: 'Competitive Coding Sprint: Trees & Graphs',
        slug: 'competitive-coding-trees-graphs',
        description: 'Deep dive into advanced graph algorithms, BFS/DFS optimizations, and dynamic programming on trees for placement prep.',
        shortDescription: 'Placement DSA preparation workshop covering graphs and DP.',
        categoryId: 'cat-tech',
        clubId: 'club-codechef',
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
        contactEmail: 'codechef@campusconnect.internal',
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
        title: 'YouthVibe Acoustic Night: Under the Stars',
        slug: 'youthvibe-acoustic-night',
        description: 'An evening of live unplugged acoustic music, soulful Punjabi folk fusion, poetry recitations, and campus band collaborations under the open skies at DSW Amphitheatre.',
        shortDescription: 'Open-air musical evening with live acoustic performances.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-amphi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 3 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 3 * day + 22 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 3 * day + 12 * 3600 * 1000).toISOString(),
        capacity: 800,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All LPU students & faculty',
        targetAudience: 'All Campus Community',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: '+91 99887 76655',
        posterUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['Music', 'Acoustic', 'NightLive', 'YouthVibe'],
      },
      {
        id: 'event-startup-pitch',
        title: 'LPU Startup Pitch Summit: Angel Seed Grants & VC Connect',
        slug: 'lpu-startup-pitch-summit',
        description: 'Ten selected student startup teams from across LPU pitch live to angel investors, venture capitalists, and alumni operators at UniMall Incubation Hub for ₹25 Lakhs equity-free incubation funding.',
        shortDescription: 'Student startup demo day with angel investors and seed funding.',
        categoryId: 'cat-talks',
        clubId: 'club-ecell',
        venueId: 'venue-incubator',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 14 * day).toISOString(),
        endTime: new Date(now + (14 * day + 4 * 3600 * 1000)).toISOString(),
        registrationDeadline: new Date(now + 13 * day).toISOString(),
        capacity: 80,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All aspiring student founders',
        targetAudience: 'Entrepreneurs, Innovators & Angel Investors',
        contactEmail: 'ecell@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Startup', 'Pitch', 'Venture', 'UniMall'],
      },
      {
        id: 'event-youthvibe-mega-fest',
        title: 'YouthVibe 2026: Mega Global Open Fest Star Night',
        slug: 'youthvibe-2026-mega-concert',
        description: 'LPU’s world-renowned flagship cultural festival reaches its grand finale at the Baldev Raj Mittal Unipolis. Featuring celebrity musical artists, international dance troupes, and visual laser orchestration in front of 10,000+ attendees.',
        shortDescription: 'LPU Global Open Fest grand concert at Baldev Raj Mittal Unipolis.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-unipolis',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 22 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 22 * day + 23 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 21 * day).toISOString(),
        capacity: 10000,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Registered university students with student pass',
        targetAudience: 'All University Students & Faculty',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: '+91 98888 11223',
        posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['YouthVibe', 'Concert', 'MegaFest', 'Unipolis', 'Music'],
      },
      {
        id: 'event-robowars-2026',
        title: 'RoboWars 2026 & Autonomous Drone Grand Prix',
        slug: 'robowars-drone-grand-prix-2026',
        description: 'Heavyweight combat robots clash in the reinforced steel arena while high-speed FPV racing drones navigate obstacle courses at Baldev Raj Mittal Unipolis. Hosted by Robovolution LPU.',
        shortDescription: 'Combat robotics and high-speed drone racing arena.',
        categoryId: 'cat-tech',
        clubId: 'club-robotics',
        venueId: 'venue-unipolis',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 11 * day + 10 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 11 * day + 18 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 10 * day).toISOString(),
        capacity: 1500,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All Engineering & Robotics Enthusiasts',
        targetAudience: 'Robotics Designers, Drone Pilots & Makers',
        contactEmail: 'robotics@campusconnect.internal',
        contactPhone: '+91 98765 99887',
        posterUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['Robotics', 'RoboWars', 'Drones', 'Hardware'],
      },
      {
        id: 'event-one-india-2026',
        title: 'One India 2026: Pan-India Cultural Parade & Street Carnival',
        slug: 'one-india-2026-parade',
        description: 'Celebrating India incredible diversity at LPU! 28 states and 8 union territories represented in vibrant ethnic attire, traditional folk performances, regional cuisine pavilions, and colorful street processions across the central lawns and DSW stage.',
        shortDescription: 'Pan-India diversity festival with 28 state cultural stalls & parade.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-amphi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 17 * day + 9 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 17 * day + 19 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 16 * day).toISOString(),
        capacity: 3500,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All LPU community members',
        targetAudience: 'All Campus Community',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['OneIndia', 'Cultural', 'Parade', 'Fest', 'LPU'],
      },
      {
        id: 'event-techtalk-today',
        title: 'LPU TechTalk: Future of Agentic AI & Foundation Models',
        slug: 'lpu-techtalk-agentic-ai',
        description: 'Distinguished lecture by leading AI researchers on multi-agent architectures, reasoning systems, tool execution, and building autonomous enterprise pipelines with modern LLMs.',
        shortDescription: 'Distinguished guest talk on Agentic AI and foundation models.',
        categoryId: 'cat-talks',
        clubId: 'club-mlsa',
        venueId: 'venue-block38-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 2 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 5 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 1 * 3600 * 1000).toISOString(),
        capacity: 450,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Open to all CSE, IT and AI students',
        targetAudience: 'AI Researchers & Software Engineers',
        contactEmail: 'mlsa@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['AI', 'AgenticAI', 'LLM', 'Block38'],
      },
      {
        id: 'event-cyberx-ctf',
        title: 'CyberX 24-Hour Capture The Flag (CTF) Prelims',
        slug: 'cyberx-ctf-prelims-2026',
        description: 'Hands-on offensive cybersecurity challenge hosted by Null Chapter LPU. Compete across web exploitation, cryptography, reverse engineering, forensics, and binary pwning in Turing Lab.',
        shortDescription: '24-hour ethical hacking & capture the flag competition.',
        categoryId: 'cat-tech',
        clubId: 'club-cyber',
        venueId: 'venue-block34-lab',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 6 * day + 10 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 7 * day + 10 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 5 * day).toISOString(),
        capacity: 120,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All student hackers and security enthusiasts',
        targetAudience: 'Cybersecurity Enthusiasts & Ethical Hackers',
        contactEmail: 'cyberx@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Cybersecurity', 'CTF', 'EthicalHacking', 'Block34'],
      },
      {
        id: 'event-flutter-bootcamp',
        title: 'Flutter Forward & Modern Mobile Architecture Bootcamp',
        slug: 'flutter-forward-bootcamp-lpu',
        description: 'Build enterprise-grade cross-platform apps using Flutter 3, Riverpod state management, offline caching with SQLite, and Cloud Functions integration.',
        shortDescription: 'Hands-on cross-platform Flutter application development lab.',
        categoryId: 'cat-workshops',
        clubId: 'club-gdsc',
        venueId: 'venue-block34-lab',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 8 * day + 14 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 8 * day + 18 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 7 * day).toISOString(),
        capacity: 100,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Basic programming knowledge in Dart/JS/Java',
        targetAudience: 'Mobile Developers & App Builders',
        contactEmail: 'gdg@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Flutter', 'Mobile', 'AppDev', 'GDG'],
      },
      {
        id: 'event-sports-athletics',
        title: 'LPU Annual Inter-School Track & Field Championships',
        slug: 'lpu-annual-athletics-meet-2026',
        description: 'The pinnacle of campus athletics! 100m/400m sprint finals, 4x100m relay, long jump, badminton tournaments, and inter-school volleyball finals at the LPU Multi-Purpose Indoor Sports Complex.',
        shortDescription: 'Inter-school athletic championships and track & field finals.',
        categoryId: 'cat-quizzes',
        clubId: 'club-cultural',
        venueId: 'venue-indoor-stadium',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 24 * day + 8 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 24 * day + 17 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 22 * day).toISOString(),
        capacity: 2500,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All LPU Schools & Registered Athletes',
        targetAudience: 'Athletes, Sports Fans & Campus Community',
        contactEmail: 'sports@campusconnect.internal',
        contactPhone: '+91 97799 55443',
        posterUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['Sports', 'Athletics', 'IndoorStadium', 'Fitness'],
      },
      {
        id: 'event-cloud-devops',
        title: 'Cloud DevOps & Kubernetes Orchestration Lab',
        slug: 'cloud-devops-k8s-terraform',
        description: 'Interactive workshop on containerizing microservices with Docker, writing declarative Helm charts, deploying on Kubernetes clusters, and automating zero-downtime CI/CD workflows.',
        shortDescription: 'Deploy production microservices with Docker, Kubernetes, and CI/CD.',
        categoryId: 'cat-workshops',
        clubId: 'club-mlsa',
        venueId: 'venue-block38-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 19 * day + 13 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 19 * day + 17 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 18 * day).toISOString(),
        capacity: 250,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Pre-final & final year computer science students',
        targetAudience: 'DevOps Engineers & Cloud Architects',
        contactEmail: 'mlsa@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['DevOps', 'Kubernetes', 'Cloud', 'Docker'],
      },
      {
        id: 'event-youth-parliament',
        title: 'National Youth Parliament & Tech Sovereignty Debate',
        slug: 'national-youth-parliament-lpu',
        description: 'Simulated parliamentary session discussing India AI data sovereignty regulations, semiconductor manufacturing initiatives, and algorithmic transparency bills.',
        shortDescription: 'Campus parliamentary debate on tech policy and AI governance.',
        categoryId: 'cat-quizzes',
        clubId: 'club-ecell',
        venueId: 'venue-block38-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 13 * day + 10 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 13 * day + 16 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 12 * day).toISOString(),
        capacity: 250,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Open to all students interested in debate and public policy',
        targetAudience: 'Debaters, Policy Analysts & Student Leaders',
        contactEmail: 'ecell@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Debate', 'Parliament', 'Policy', 'Leadership'],
      },
      {
        id: 'event-genai-virtual',
        title: 'Generative AI & Agentic Orchestration Masterclass',
        slug: 'genai-prompt-engineering-masterclass',
        description: 'Comprehensive virtual masterclass covering prompt design patterns, multimodal embeddings, function calling, and structured output APIs with live code walkthroughs.',
        shortDescription: 'Virtual live hands-on masterclass on Gemini and agent tool calling.',
        categoryId: 'cat-workshops',
        clubId: 'club-gdsc',
        venueId: null,
        isOnline: 1,
        meetingLink: 'https://meet.google.com/lpu-genai-2026',
        startTime: new Date(now + 9 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 9 * day + 21 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 9 * day + 12 * 3600 * 1000).toISOString(),
        capacity: 500,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Open to all university students',
        targetAudience: 'Software Developers & AI Practitioners',
        contactEmail: 'gdg@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['AI', 'Virtual', 'PromptEngineering', 'GoogleCloud'],
      },
      {
        id: 'event-mern-sprint',
        title: 'Full-Stack Web Architecture Weekend Sprint',
        slug: 'fullstack-mern-nextjs-sprint',
        description: 'A 2-day hands-on sprint building scalable full-stack applications with React, Node.js, SQLite WAL mode, and Tailwind CSS. Learn schema migrations and performance tuning.',
        shortDescription: 'Full-stack web application development weekend bootcamp.',
        categoryId: 'cat-workshops',
        clubId: 'club-codechef',
        venueId: 'venue-block34-lab',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 16 * day + 10 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 16 * day + 17 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 15 * day).toISOString(),
        capacity: 80,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'Computer Science & IT students',
        targetAudience: 'Full-Stack Engineers',
        contactEmail: 'codechef@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['FullStack', 'WebDev', 'TypeScript', 'Node'],
      },
      {
        id: 'event-woc-launch',
        title: 'Open Source Winter of Code (WoC) 2026 Launch',
        slug: 'lpu-winter-of-code-2026',
        description: 'Grand opening ceremony of LPU 6-week open-source mentorship program. Meet project maintainers, explore repository backlogs, and learn Git workflows to start contributing.',
        shortDescription: 'Kickoff for the 6-week campus open source mentorship program.',
        categoryId: 'cat-tech',
        clubId: 'club-gdsc',
        venueId: 'venue-block38-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 20 * day + 14 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 20 * day + 18 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 19 * day).toISOString(),
        capacity: 400,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All students eager to contribute to open-source',
        targetAudience: 'Developers, Git Learners & Open Source Contributors',
        contactEmail: 'gdg@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['OpenSource', 'WinterOfCode', 'Git', 'Mentorship'],
      },
      {
        id: 'event-battle-bands',
        title: 'YouthVibe Battle of the Bands: Rock & Sufi Showcase',
        slug: 'youthvibe-battle-of-the-bands',
        description: 'Top student bands across regional universities compete live at the DSW Amphitheatre for the title of Best Campus Band 2026. Rock, blues, and Sufi fusion under dazzling lights.',
        shortDescription: 'Live band competition featuring rock and Sufi fusion.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-amphi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 5 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 5 * day + 22 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 4 * day).toISOString(),
        capacity: 800,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All campus music lovers',
        targetAudience: 'Music Enthusiasts & Campus Crowd',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['YouthVibe', 'LiveMusic', 'BattleOfBands', 'Rock'],
      },
      {
        id: 'event-drone-demo',
        title: 'Autonomous Drone Swarm Demonstration',
        slug: 'ai-drone-swarm-demo',
        description: 'Cutting-edge outdoor and indoor coordinated drone flight demonstration powered by computer vision and onboard edge computing. Awaiting venue clearance.',
        shortDescription: 'Synchronized autonomous drone swarm demonstration.',
        categoryId: 'cat-tech',
        clubId: 'club-robotics',
        venueId: 'venue-indoor-stadium',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 15 * day + 15 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 15 * day + 18 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 14 * day).toISOString(),
        capacity: 500,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All engineering students',
        targetAudience: 'Robotics & Drone Enthusiasts',
        contactEmail: 'robotics@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=1200&q=80',
        status: 'pending_approval',
        createdBy: 'user-clubadmin',
        approvedBy: null,
        isFeatured: 0,
        tags: ['Drones', 'EdgeAI', 'Robotics'],
      },
      {
        id: 'event-winter-gala',
        title: 'LPU Campus Winter Harmony Gala & Orchestra',
        slug: 'lpu-winter-harmony-gala',
        description: 'A grand symphonic celebration welcoming the winter season with classical orchestrations, vocal choirs, and theatrical performances at Shanti Devi Mittal Auditorium.',
        shortDescription: 'Winter symphonic gala and vocal choir showcase.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-sdm-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now + 30 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now + 30 * day + 21 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 29 * day).toISOString(),
        capacity: 2000,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All students, staff and family members',
        targetAudience: 'All Campus Community',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 1,
        tags: ['WinterGala', 'Orchestra', 'Cultural', 'SDMAudi'],
      },
      {
        id: 'event-past-git-induction',
        title: 'Past Event: LPU Freshman Git & Open Source Induction',
        slug: 'lpu-freshman-git-induction',
        description: 'Orientation workshop teaching 1st-year students Git fundamentals, GitHub pull requests, branch management, and markdown docs.',
        shortDescription: 'Git and open source foundation workshop for 1st-year students.',
        categoryId: 'cat-tech',
        clubId: 'club-gdsc',
        venueId: 'venue-block38-audi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now - 14 * day).toISOString(),
        endTime: new Date(now - 14 * day + 3 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now - 15 * day).toISOString(),
        capacity: 450,
        isFree: 1,
        ticketPrice: 0,
        eligibility: '1st-year students',
        targetAudience: 'Freshmen Developers',
        contactEmail: 'gdg@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-clubadmin',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Git', 'Freshmen', 'OpenSource'],
      },
      {
        id: 'event-past-diwali',
        title: 'Past Event: Inter-Hostel Diwali Cultural Fest',
        slug: 'diwali-cultural-fest-lpu',
        description: 'Vibrant inter-hostel Rangoli contest, traditional folk dances, diya lighting ceremonies, and fireworks display at DSW Amphitheatre.',
        shortDescription: 'Traditional Diwali festive celebration and Rangoli contest.',
        categoryId: 'cat-cultural',
        clubId: 'club-cultural',
        venueId: 'venue-amphi',
        isOnline: 0,
        meetingLink: null,
        startTime: new Date(now - 20 * day + 18 * 3600 * 1000).toISOString(),
        endTime: new Date(now - 20 * day + 22 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now - 21 * day).toISOString(),
        capacity: 800,
        isFree: 1,
        ticketPrice: 0,
        eligibility: 'All hostel residents',
        targetAudience: 'Hostel Students',
        contactEmail: 'youthvibe@campusconnect.internal',
        contactPhone: null,
        posterUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1200&q=80',
        status: 'approved',
        createdBy: 'user-organiser',
        approvedBy: 'user-venueadmin',
        isFeatured: 0,
        tags: ['Diwali', 'Festive', 'Cultural'],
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
      insertEvent.run(
        ev.id,
        ev.title,
        ev.slug,
        ev.description,
        ev.shortDescription,
        ev.categoryId,
        ev.clubId,
        ev.venueId,
        ev.isOnline,
        ev.meetingLink,
        ev.startTime,
        ev.endTime,
        ev.registrationDeadline,
        ev.capacity,
        ev.isFree,
        ev.ticketPrice,
        ev.eligibility,
        ev.targetAudience,
        ev.contactEmail,
        ev.contactPhone,
        ev.posterUrl,
        ev.status,
        ev.createdBy,
        ev.approvedBy || null,
        ev.approvedBy ? new Date().toISOString() : null,
        ev.isFeatured
      );

      // Tags
      for (const t of ev.tags) {
        let tagRecord = db.prepare('SELECT id FROM event_tags WHERE name = ?').get(t) as { id: string } | undefined;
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

    // 8. Event Registrations for Priya Sharma (Student Demo Account)
    db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-HACKLPU-PR01')
    `).run(crypto.randomUUID(), 'event-hackathon-2026', 'user-student');

    db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-FIGMA-PR02')
    `).run(crypto.randomUUID(), 'event-figma-masterclass', 'user-student');

    db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-TALK-PR03')
    `).run(crypto.randomUUID(), 'event-techtalk-today', 'user-student');

    db.prepare(`
      INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
      VALUES (?, ?, ?, 'confirmed', 'TKT-YOUTH-PR04')
    `).run(crypto.randomUUID(), 'event-youthvibe-mega-fest', 'user-student');

    // Saved events for Priya
    db.prepare('INSERT INTO saved_events (user_id, event_id) VALUES (?, ?)').run('user-student', 'event-cultural-unplugged');
    db.prepare('INSERT INTO saved_events (user_id, event_id) VALUES (?, ?)').run('user-student', 'event-one-india-2026');
    db.prepare('INSERT INTO saved_events (user_id, event_id) VALUES (?, ?)').run('user-student', 'event-robowars-2026');

    // 9. Notifications for Priya
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(
      crypto.randomUUID(),
      'user-student',
      'Ticket Confirmed: HackLPU 2026',
      'Your registration for HackLPU 2026 is confirmed. Ticket: TKT-HACKLPU-PR01.',
      'registration',
      '/events/event-hackathon-2026'
    );

    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(
      crypto.randomUUID(),
      'user-student',
      'Today: Agentic AI TechTalk at Block 38',
      'The tech talk on Foundation Models starts at Block 38 Audi today at 9:00 PM.',
      'announcement',
      '/events/event-techtalk-today'
    );

    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(
      crypto.randomUUID(),
      'user-student',
      'YouthVibe 2026 Pass Secured',
      'Your grand concert admission pass is active for Baldev Raj Mittal Unipolis.',
      'registration',
      '/events/event-youthvibe-mega-fest'
    );

    // 10. Notifications for Venue Admin
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `).run(
      crypto.randomUUID(),
      'user-venueadmin',
      'Hard Conflict Detected: CS Seminar Hall 101',
      '"Competitive Coding Sprint" was submitted for a venue slot already occupied by "Web3 Workshop".',
      'clash',
      '/admin/approvals'
    );

    // 11. INT335 Design Thinking Project Deliverable Records
    const designThinkingDeliverables = [
      {
        id: 'dt-interview-1',
        category: 'research_interview',
        title: 'Student Interview 01: Third Year CS Student at Block 38 (Poster Blindness)',
        participantRole: 'student',
        data: {
          participant: 'Student #1 (3rd Year B.Tech CSE, LPU)',
          date: '2026-10-12',
          context: 'Missed Hackathon registration because poster was covered by a fest banner in Block 34',
          painPoints: [
            'Over 40 posters on a single bulletin board in Block 38; updates get covered within 24 hours',
            'Forwarded WhatsApp messages in hostel groups contain broken links or dead Google Forms',
            'Cannot tell which club has official hall approvals in Block 32 vs informal meetups',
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
          participant: 'Student #2 (1st Year ECE, LPU)',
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
        title: 'Club Organiser Interview 01: GDG LPU Tech Lead (Uncoordinated Schedules)',
        participantRole: 'organiser',
        data: {
          participant: 'Organiser #1 (GDG LPU Core Team)',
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
          participant: 'Venue Officer (Estate Management, LPU)',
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
          year: '2nd Year B.Tech CSE, LPU',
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
          year: '3rd Year Lead Organiser, LPU',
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
          pov: 'Active campus students and dedicated club organisers at Lovely Professional University need a unified, conflict-aware event platform because information is scattered across 50+ chaotic physical posters and chat groups, resulting in empty halls, high no-show rates, and frustrating schedule clashes.',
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

  console.log('CampusConnect database seeded successfully with realistic LPU Phagwara data!');
}

// Allow direct CLI invocation
if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase().then(() => closeDb());
}
