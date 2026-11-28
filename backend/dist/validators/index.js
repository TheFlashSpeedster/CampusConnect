import { z } from 'zod';
export const registerSchema = z.object({
    email: z.string().email('Please provide a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    role: z.enum(['student', 'organiser', 'club_admin', 'venue_admin', 'super_admin']).default('student'),
    rollNumber: z.string().optional(),
    department: z.string().optional(),
    yearOfStudy: z.number().int().min(1).max(5).optional(),
});
export const loginSchema = z.object({
    email: z.string().email('Please provide a valid email address'),
    password: z.string().min(1, 'Password is required'),
});
export const updateProfileSchema = z.object({
    fullName: z.string().min(2).optional(),
    rollNumber: z.string().optional(),
    department: z.string().optional(),
    yearOfStudy: z.number().int().min(1).max(5).optional(),
    phone: z.string().optional(),
    bio: z.string().optional(),
    avatarUrl: z.string().optional(),
});
export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters long'),
});
export const forgotPasswordSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
});
export const resetPasswordSchema = z.object({
    token: z.string().min(1, 'Reset token is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters long'),
});
export const baseEventSchema = z.object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    shortDescription: z.string().max(250).optional(),
    categoryId: z.string().min(1, 'Category is required'),
    clubId: z.string().min(1, 'Club is required'),
    venueId: z.string().nullable().optional(),
    isOnline: z.boolean().default(false),
    meetingLink: z.string().url('Invalid meeting link').optional().or(z.literal('')),
    startTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start time'),
    endTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end time'),
    registrationDeadline: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid registration deadline'),
    capacity: z.number().int().min(1, 'Capacity must be at least 1').default(100),
    isFree: z.boolean().default(true),
    ticketPrice: z.number().min(0).default(0),
    eligibility: z.string().default('Open to all campus students'),
    targetAudience: z.string().default('All Students'),
    contactEmail: z.string().email().optional().or(z.literal('')),
    contactPhone: z.string().optional(),
    posterUrl: z.string().optional(),
    tags: z.array(z.string()).optional(),
    status: z.enum(['draft', 'pending_approval', 'approved', 'rejected', 'changes_requested', 'cancelled', 'completed']).optional(),
});
export const eventSchema = baseEventSchema.refine((data) => {
    const start = new Date(data.startTime).getTime();
    const end = new Date(data.endTime).getTime();
    return end > start;
}, {
    message: 'End time must be after start time',
    path: ['endTime'],
});
export const checkClashSchema = z.object({
    venueId: z.string().nullable().optional(),
    startTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start time'),
    endTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end time'),
    categoryId: z.string().optional(),
    targetAudience: z.string().optional(),
    excludeEventId: z.string().optional(),
});
export const venueSchema = z.object({
    name: z.string().min(2, 'Venue name is required'),
    building: z.string().min(2, 'Building is required'),
    roomNumber: z.string().optional(),
    capacity: z.number().int().min(1, 'Capacity must be at least 1'),
    facilities: z.array(z.string()).optional(),
    isActive: z.boolean().default(true),
});
export const venueBlackoutSchema = z.object({
    venueId: z.string().min(1, 'Venue is required'),
    title: z.string().min(3, 'Title is required'),
    startTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start time'),
    endTime: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end time'),
    reason: z.string().optional(),
}).refine((data) => {
    return new Date(data.endTime).getTime() > new Date(data.startTime).getTime();
}, {
    message: 'End time must be after start time',
    path: ['endTime'],
});
export const clubSchema = z.object({
    name: z.string().min(2, 'Club name is required'),
    description: z.string().optional(),
    category: z.string().min(2, 'Category is required'),
    logoUrl: z.string().optional(),
    bannerUrl: z.string().optional(),
    contactEmail: z.string().email().optional().or(z.literal('')),
    leadUserId: z.string().optional(),
    status: z.enum(['active', 'suspended', 'pending']).default('active'),
});
export const approvalDecisionSchema = z.object({
    action: z.enum(['approved', 'rejected', 'changes_requested']),
    reason: z.string().optional(),
    notes: z.string().optional(),
});
export const designThinkingRecordSchema = z.object({
    category: z.enum(['research_interview', 'empathy_map', 'persona', 'pov_hmw', 'ideation_idea', 'screening_matrix', 'feedback_matrix', 'testing_record']),
    title: z.string().min(2, 'Title is required'),
    participantRole: z.string().optional(),
    data: z.record(z.any()),
});
