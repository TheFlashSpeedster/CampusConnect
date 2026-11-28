import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { EventsProvider } from './context/EventsContext';
import { Navbar } from './components/common/Navbar';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { EventDetailModal } from './components/events/EventDetailModal';

// Core Tab Pages
import { DiscoveryPage } from './pages/student/DiscoveryPage';
import { BrowseEventsPage } from './pages/student/BrowseEventsPage';
import { EventDetailPage } from './pages/student/EventDetailPage';
import { CalendarPage } from './pages/student/CalendarPage';
import { MyEventsPage } from './pages/student/MyEventsPage';
import { ProfilePage } from './pages/student/ProfilePage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Organiser Pages
import { OrganiserDashboardPage } from './pages/organiser/OrganiserDashboardPage';
import { EventWizardPage } from './pages/organiser/EventWizardPage';
import { ManageEventPage } from './pages/organiser/ManageEventPage';
import { ClubManagementPage } from './pages/organiser/ClubManagementPage';

// Admin & DT Pages
import { ApprovalQueuePage } from './pages/admin/ApprovalQueuePage';
import { VenueManagementPage } from './pages/admin/VenueManagementPage';
import { SuperAdminPage } from './pages/admin/SuperAdminPage';
import { DesignThinkingPage } from './pages/admin/DesignThinkingPage';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-center text-sm text-[#6B7280]">Loading session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user.role !== 'super_admin' && !allowedRoles.includes(user.role)) {
    return (
      <div className="p-8 text-center space-y-2 max-w-md mx-auto">
        <h2 className="text-base font-bold text-[#111827] dark:text-slate-100">Access Restricted</h2>
        <p className="text-sm text-[#6B7280]">
          Your account role ({user.role}) lacks permissions for this section.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

function AppLayout() {
  return (
    <div className="w-full min-h-dvh flex flex-col bg-white md:bg-[#F8F8FB] dark:bg-slate-950 text-[#111827] dark:text-slate-100">
      <Navbar />
      <main className="w-full flex-1 px-4 sm:px-6 pt-4 md:pt-8 pb-24 md:pb-12">
        <Routes>
          {/* Main 5 Tabs + Aliases */}
          <Route path="/" element={<DiscoveryPage />} />
          <Route path="/explore" element={<BrowseEventsPage />} />
          <Route path="/events" element={<BrowseEventsPage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/saved" element={<MyEventsPage />} />
          <Route path="/my-events" element={<MyEventsPage />} />
          <Route path="/organise" element={<OrganiserDashboardPage />} />
          <Route path="/organiser" element={<OrganiserDashboardPage />} />

          {/* Account & Profile */}
          <Route path="/account" element={<ProfilePage />} />
          <Route path="/profile" element={<ProfilePage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Organiser Deep Routes */}
          <Route
            path="/organiser/events/new"
            element={
              <ProtectedRoute allowedRoles={['organiser', 'club_admin', 'super_admin']}>
                <EventWizardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/events/:id"
            element={
              <ProtectedRoute allowedRoles={['organiser', 'club_admin', 'super_admin']}>
                <ManageEventPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organiser/club"
            element={
              <ProtectedRoute allowedRoles={['organiser', 'club_admin', 'super_admin']}>
                <ClubManagementPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route path="/design-thinking" element={<DesignThinkingPage />} />
          <Route
            path="/admin/approvals"
            element={
              <ProtectedRoute allowedRoles={['venue_admin', 'super_admin']}>
                <ApprovalQueuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/venues"
            element={
              <ProtectedRoute allowedRoles={['venue_admin', 'super_admin']}>
                <VenueManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/system"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdminPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <MobileBottomNav />
      <EventDetailModal />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <EventsProvider>
          <BrowserRouter>
            <AppLayout />
          </BrowserRouter>
        </EventsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
