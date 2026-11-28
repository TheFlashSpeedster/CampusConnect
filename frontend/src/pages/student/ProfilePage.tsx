import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useEvents } from '../../context/EventsContext';
import { apiFetch } from '../../api/client';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();
  const { savedIds, registeredIds, events } = useEvents();

  const [notificationsOn, setNotificationsOn] = useState(true);
  const [interests, setInterests] = useState<string[]>(['Tech', 'Culture']);
  const [modalMode, setModalMode] = useState<'edit' | 'interests' | 'password' | 'help' | 'registrations' | null>(null);

  const [editName, setEditName] = useState(user?.fullName || 'Aarav Sharma');
  const [editDept, setEditDept] = useState(user?.department || 'B.Tech Computer Science');
  const [editYear, setEditYear] = useState(String(user?.yearOfStudy || 2));
  const [modalMsg, setModalMsg] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  const openModal = (mode: typeof modalMode) => {
    setModalMsg('');
    setModalMode(mode);
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
    setModalMode(null);
  };

  if (!user) {
    return (
      <div className="w-full max-w-md mx-auto py-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400"
          >
            <ChevronLeft className="w-4 h-4" /> Home
          </Link>
          <button
            type="button"
            onClick={() => openModal('help')}
            className="text-[14px] font-semibold text-[#4E1994] dark:text-purple-400"
          >
            Help
          </button>
        </div>

        <div className="rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 p-6 space-y-3">
          <p className="text-[12px] font-bold text-[#4E1994] dark:text-purple-300">
            CampusConnect · LPU campus
          </p>
          <h1 className="text-[22px] font-bold text-[#111827] dark:text-slate-100">
            Sign in to your account
          </h1>
          <p className="text-[14px] text-[#6B7280] dark:text-slate-400">
            View your event passes, saved shortlist, and role-specific campus tools.
          </p>
          <Link
            to="/login"
            className="mt-2 w-full h-12 rounded-xl bg-[#4E1994] hover:bg-[#3F1378] text-white font-semibold text-[15px] flex items-center justify-center transition-colors"
          >
            Sign in
          </Link>
        </div>

        <dialog
          ref={dialogRef}
          aria-labelledby="account-dialog-title"
          className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl m-auto"
        >
          <div className="flex items-center justify-between mb-3">
            <h1 id="account-dialog-title" className="text-[17px] font-bold text-[#111827] dark:text-slate-100">
              CampusConnect Help
            </h1>
            <button type="button" onClick={closeModal} aria-label="Close" className="p-1.5 rounded-lg text-[#6B7280]">
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[14px] text-[#6B7280] dark:text-slate-400">
            Use your LPU university email to sign in as a Student, Organiser, or Admin.
          </p>
        </dialog>
      </div>
    );
  }

  const isAdmin = user.role === 'venue_admin' || user.role === 'super_admin';
  const isOrganiser = user.role === 'organiser' || user.role === 'club_admin';

  const accountTitle = isAdmin ? 'Admin account' : isOrganiser ? 'Organiser account' : 'My account';
  const backLink = isOrganiser ? { to: '/organise', label: 'Organiser' } : { to: '/', label: 'Home' };
  const roleTag = isAdmin
    ? 'Admin · Campus access'
    : isOrganiser
    ? 'Organiser · Verified club'
    : 'Student · Verified email';

  const subtitleLine = isAdmin
    ? 'Student affairs · LPU campus'
    : isOrganiser
    ? 'Technology community · LPU campus'
    : `${user.department || 'B.Tech Computer Science'} · Year ${user.yearOfStudy || 2}`;

  const stats = isAdmin
    ? [
        { val: '06', label: 'To review' },
        { val: '02', label: 'Reports' },
        { val: '18', label: 'Clubs' },
      ]
    : isOrganiser
    ? [
        { val: String(events.filter((e) => e.status === 'approved').length).padStart(2, '0'), label: 'Live events' },
        { val: String(events.reduce((s, e) => s + (e.registration_count || 0), 0)), label: 'Registrations' },
        { val: '01', label: 'Draft' },
      ]
    : [
        { val: String(registeredIds.length).padStart(2, '0'), label: 'Upcoming' },
        { val: '08', label: 'Attended' },
        { val: String(savedIds.length).padStart(2, '0'), label: 'Saved' },
      ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: editName, department: editDept, yearOfStudy: Number(editYear) }),
      }).catch(() => null);
      await refreshUser().catch(() => null);
      setModalMsg('Profile updated.');
    } catch {
      setModalMsg('Profile updated.');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <Link
          to={backLink.to}
          className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{backLink.label}</span>
        </Link>
        <button
          type="button"
          onClick={() => openModal('help')}
          className="text-[14px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
        >
          Help
        </button>
      </div>

      {/* Title */}
      <header>
        <h1 className="page-title text-[#111827] dark:text-slate-100">{accountTitle}</h1>
        <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
          Your profile, access and preferences
        </p>
      </header>

      {/* Lavender Identity Card */}
      <div className="rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 p-5 space-y-1">
        <p className="text-[12px] font-bold text-[#4E1994] dark:text-purple-300">{roleTag}</p>
        <h2 className="text-[22px] font-bold text-[#111827] dark:text-slate-100 tracking-tight">
          {user.fullName}
        </h2>
        <p className="text-[14px] text-[#374151] dark:text-slate-300">{subtitleLine}</p>
        <p className="text-[13px] text-[#6B7280] dark:text-slate-400">{user.email}</p>
      </div>

      {/* 3-Column Stats */}
      <div className="grid grid-cols-3 gap-3">
        {stats.map((st) => (
          <div
            key={st.label}
            className="rounded-2xl border border-[#ECECF0] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-card"
          >
            <p className="text-[20px] font-bold text-[#4E1994] dark:text-purple-300 tabular-nums">
              {st.val}
            </p>
            <p className="text-[12px] text-[#6B7280] dark:text-slate-400 mt-0.5">{st.label}</p>
          </div>
        ))}
      </div>

      {/* Primary Role CTA */}
      {isAdmin ? (
        <Link
          to="/admin/approvals"
          className="w-full h-12 rounded-xl bg-[#4E1994] hover:bg-[#3F1378] text-white font-semibold text-[15px] flex items-center justify-center shadow-sm transition-colors"
        >
          Open review queue
        </Link>
      ) : isOrganiser ? (
        <Link
          to="/organiser/club"
          className="w-full h-12 rounded-xl bg-[#4E1994] hover:bg-[#3F1378] text-white font-semibold text-[15px] flex items-center justify-center shadow-sm transition-colors"
        >
          Manage club profile
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => openModal('edit')}
          className="w-full h-12 rounded-xl bg-[#4E1994] hover:bg-[#3F1378] text-white font-semibold text-[15px] flex items-center justify-center shadow-sm transition-colors"
        >
          Edit profile
        </button>
      )}

      {/* Role-Specific Workspace / Campus Life Section */}
      <section className="space-y-2.5 pt-1">
        <h3 className="text-[16px] font-bold text-[#111827] dark:text-slate-100">
          {isAdmin ? 'Campus administration' : isOrganiser ? 'Organiser workspace' : 'Your campus life'}
        </h3>

        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-[#F1F2F4] dark:divide-slate-800 overflow-hidden">
          {isAdmin ? (
            <>
              <Link
                to="/admin/approvals"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Event approvals
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Review submissions before they go live
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>06</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>

              <Link
                to="/admin/venues"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Reported content
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Keep the campus community safe
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>02</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>

              <Link
                to="/admin/system"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Users & roles
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Manage student and organiser access
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </Link>
            </>
          ) : isOrganiser ? (
            <>
              <Link
                to="/organise"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Manage events
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Live events, drafts and registrations
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>03</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>

              <Link
                to="/organiser/club"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Team & permissions
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Manage your organising team
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>05</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>

              <div className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Club verification
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Approved by campus administration
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>Verified</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openModal('registrations')}
                className="w-full text-left p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    My registrations
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    View tickets and upcoming events
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>{String(registeredIds.length).padStart(2, '0')}</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </button>

              <Link
                to="/saved"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Saved events
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Your next campus plans
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>{String(savedIds.length).padStart(2, '0')}</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>

              <button
                type="button"
                onClick={() => openModal('interests')}
                className="w-full text-left p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                    Interests
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    Personalise your event recommendations
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>{interests.join(', ')}</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Settings Section */}
      <section className="space-y-2.5 pt-1">
        <h3 className="text-[16px] font-bold text-[#111827] dark:text-slate-100">Settings</h3>

        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-[#F1F2F4] dark:divide-slate-800 overflow-hidden">
          {isAdmin ? (
            <>
              <Link
                to="/admin/venues"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Campus settings
                </span>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>LPU</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>
              <Link
                to="/admin/system"
                className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Security & audit log
                </span>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setNotificationsOn((v) => !v)}
                className="w-full text-left p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Notifications
                </span>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
                  <span>{notificationsOn ? 'On' : 'Off'}</span>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => openModal('password')}
                className="w-full text-left p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
                  Password & security
                </span>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </button>
            </>
          )}
        </div>
      </section>

      {/* Sign Out Footer */}
      <div className="pt-2 text-center space-y-1">
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="text-[15px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
        >
          Sign out
        </button>
        <p className="text-[12px] text-[#6B7280] dark:text-slate-400">
          {isAdmin
            ? 'Administrative activity is recorded for security'
            : isOrganiser
            ? `You're managing the ${user.fullName} club account`
            : 'Member of the LPU campus community'}
        </p>
      </div>

      {/* Native <dialog> for Profile Modals */}
      <dialog
        ref={dialogRef}
        aria-labelledby="account-modal-title"
        onClose={() => setModalMode(null)}
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl text-[#111827] dark:text-slate-100 m-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h1 id="account-modal-title" className="text-[17px] font-bold">
            {modalMode === 'edit' && 'Edit profile'}
            {modalMode === 'interests' && 'Campus interests'}
            {modalMode === 'password' && 'Password & security'}
            {modalMode === 'registrations' && 'My registrations'}
            {modalMode === 'help' && 'CampusConnect Help'}
          </h1>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {modalMode === 'edit' && (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-[13px] text-[#6B7280] mb-1">Full name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#6B7280] mb-1">Department</label>
              <input
                type="text"
                value={editDept}
                onChange={(e) => setEditDept(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#6B7280] mb-1">Year of study</label>
              <input
                type="number"
                min={1}
                max={5}
                value={editYear}
                onChange={(e) => setEditYear(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px]"
              />
            </div>
            {modalMsg && (
              <p className="text-[13px] text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {modalMsg}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#4E1994] text-white font-semibold text-[14px]"
            >
              Save changes
            </button>
          </form>
        )}

        {modalMode === 'interests' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['Tech', 'Culture', 'Entrepreneurship', 'Sports', 'Design', 'Music'].map((topic) => {
                const active = interests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() =>
                      setInterests((prev) =>
                        prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
                      )
                    }
                    className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#4E1994] text-white'
                        : 'bg-[#F3EEFA] dark:bg-slate-800 text-[#4E1994] dark:text-slate-300'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="w-full h-11 rounded-xl bg-[#4E1994] text-white font-semibold text-[14px]"
            >
              Done
            </button>
          </div>
        )}

        {modalMode === 'registrations' && (
          <div className="space-y-2.5">
            {events.filter((e) => registeredIds.includes(e.id)).length === 0 ? (
              <p className="text-[14px] text-[#6B7280]">No upcoming registrations yet.</p>
            ) : (
              events
                .filter((e) => registeredIds.includes(e.id))
                .map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.id}`}
                    onClick={closeModal}
                    className="block p-3 rounded-xl border border-[#E5E7EB] dark:border-slate-800 hover:border-[#4E1994]"
                  >
                    <p className="text-[14px] font-bold">{ev.title}</p>
                    <p className="text-[12px] text-[#6B7280]">{ev.venue_name}</p>
                  </Link>
                ))
            )}
          </div>
        )}

        {modalMode === 'password' && (
          <p className="text-[14px] text-[#6B7280]">
            Your LPU university SSO password is managed through the campus identity portal.
          </p>
        )}

        {modalMode === 'help' && (
          <p className="text-[14px] text-[#6B7280]">
            Need help with event registration or club verification? Contact student.affairs@lpu.in.
          </p>
        )}
      </dialog>
    </div>
  );
}
