import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../api/types';
import { apiFetch } from '../api/client';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isStudent: boolean;
  isOrganiser: boolean;
  isVenueAdmin: boolean;
  isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('campusconnect_jwt');
    if (token === 'demo-jwt-token') {
      try {
        const savedDemo = localStorage.getItem('campusconnect_demo_user');
        if (savedDemo) {
          setUser(JSON.parse(savedDemo));
          setLoading(false);
          return;
        }
      } catch {
        // Ignore parse errors
      }
    }

    try {
      const res = await apiFetch<any>('/auth/me');
      if (res.data) {
        setUser({
          id: res.data.id,
          email: res.data.email,
          role: res.data.role,
          fullName: res.data.profile?.fullName || res.data.email,
          rollNumber: res.data.profile?.rollNumber,
          department: res.data.profile?.department,
          yearOfStudy: res.data.profile?.yearOfStudy,
          avatarUrl: res.data.profile?.avatarUrl,
        });
      }
    } catch {
      setUser(null);
      localStorage.removeItem('campusconnect_jwt');
      localStorage.removeItem('campusconnect_demo_user');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = (token: string, userData: User) => {
    localStorage.setItem('campusconnect_jwt', token);
    if (token === 'demo-jwt-token') {
      localStorage.setItem('campusconnect_demo_user', JSON.stringify(userData));
    } else {
      localStorage.removeItem('campusconnect_demo_user');
    }
    setUser(userData);
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('campusconnect_jwt');
    localStorage.removeItem('campusconnect_demo_user');
    setUser(null);
  };

  const role = user?.role;
  const isStudent = role === 'student';
  const isOrganiser = role === 'organiser' || role === 'club_admin' || role === 'super_admin';
  const isVenueAdmin = role === 'venue_admin' || role === 'super_admin';
  const isSuperAdmin = role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        refreshUser,
        isStudent,
        isOrganiser,
        isVenueAdmin,
        isSuperAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
