import React, { useEffect, useState } from 'react';
import {
  Users,
  Shield,
  Activity,
  Calendar,
  AlertTriangle,
  Search,
  CheckCircle,
  Database,
  BarChart3,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function SuperAdminPage() {
  const [tab, setTab] = useState<'overview' | 'users' | 'analytics' | 'audit'>('overview');
  const [overview, setOverview] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchUser, setSearchUser] = useState('');

  const loadAll = async () => {
    try {
      setLoading(true);
      const [overRes, usersRes, anaRes, logRes] = await Promise.all([
        apiFetch<any>('/admin/overview'),
        apiFetch<any[]>('/admin/users?limit=50'),
        apiFetch<any>('/admin/analytics'),
        apiFetch<any[]>('/admin/audit-logs'),
      ]);
      setOverview(overRes.data);
      setUsers(usersRes.data || []);
      setAnalytics(anaRes.data);
      setAuditLogs(logRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Failed to update role');
    }
  };

  const filteredUsers = users.filter((u) => {
    const s = searchUser.toLowerCase();
    return u.email?.toLowerCase().includes(s) || u.full_name?.toLowerCase().includes(s) || u.role?.toLowerCase().includes(s);
  });

  return (
    <div className="w-full space-y-6 pb-16 text-xs">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" /> Platform Super Administration
          </h1>
          <p className="text-xs text-slate-500">
            System-level controls, RBAC role management, database audit trail, and campus analytics
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-100 dark:bg-slate-800">
          {(['overview', 'users', 'analytics', 'audit'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-md font-medium capitalize transition-colors ${
                tab === t
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading admin suite...</div>
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          {/* Overview Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Accounts</span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{overview?.totalUsers}</div>
              <span className="text-[10px] text-slate-400">Students, Organisers & Admins</span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Campus Events</span>
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">{overview?.totalEvents}</div>
              <span className="text-[10px] text-slate-400">{overview?.approvedEvents} Approved · {overview?.pendingApprovals} Pending</span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Registrations</span>
              <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">{overview?.totalRegistrations}</div>
              <span className="text-[10px] text-slate-400">{overview?.totalAttended} Verified Attendances</span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Clashes Intercepted</span>
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{overview?.totalClashes}</div>
              <span className="text-[10px] text-slate-400">Hard Venue & Advisory Clashes</span>
            </div>
          </div>

          {/* Quick System Summary */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              System Health & Architecture Status
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 space-y-1">
                <span className="font-semibold block text-slate-900 dark:text-slate-100">Database Engine</span>
                <span className="text-slate-500">SQLite with WAL mode (Persistent data/campusconnect.db)</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 space-y-1">
                <span className="font-semibold block text-slate-900 dark:text-slate-100">Timezone Engine</span>
                <span className="text-slate-500">Asia/Kolkata (IST, UTC+05:30)</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 space-y-1">
                <span className="font-semibold block text-slate-900 dark:text-slate-100">Security Mode</span>
                <span className="text-slate-500">Bcrypt password hashing + HTTP-Only JWT cookies</span>
              </div>
            </div>
          </div>
        </div>
      ) : tab === 'users' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              User Accounts & Role Permissions ({users.length})
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email or role..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs w-60"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-[11px] text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Department / Roll</th>
                  <th className="py-2.5 px-4">Current Role</th>
                  <th className="py-2.5 px-4">Change Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                        {u.full_name || 'Anonymous User'}
                      </span>
                      <span className="text-slate-400 text-[10px]">{u.email}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                      {u.department || 'N/A'} {u.roll_number ? `(${u.roll_number})` : ''}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge variant="primary">{u.role}</Badge>
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs"
                      >
                        <option value="student">student</option>
                        <option value="organiser">organiser</option>
                        <option value="club_admin">club_admin</option>
                        <option value="venue_admin">venue_admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'analytics' ? (
        <div className="space-y-5">
          {/* Categories Breakdown */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-indigo-600" /> Category Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {analytics?.categoryStats?.map((c: any, i: number) => (
                <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{c.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {c.event_count} Events · {c.total_registrations} Signups
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Clashes Intercepted Stats */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Clash Management Engine Statistics
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {analytics?.clashStats?.map((cs: any, idx: number) => (
                <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <Badge variant={cs.severity === 'hard' ? 'danger' : 'warning'}>
                    {cs.conflict_type.toUpperCase()} ({cs.severity})
                  </Badge>
                  <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{cs.count}</div>
                  <span className="text-[10px] text-slate-400">Incidents detected & prevented</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Audit Trail */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Platform Security & Workflow Audit Trail
            </h3>
            <p className="text-[11px] text-slate-500">Chronological log of logins, role adjustments, and approval actions</p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{log.action}</Badge>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{log.entity_type}</span>
                    {log.full_name && <span className="text-slate-500">by {log.full_name}</span>}
                  </div>
                  {log.details && (
                    <span className="font-mono text-[10px] text-slate-400 block truncate max-w-lg">
                      {log.details}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 flex-shrink-0">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
