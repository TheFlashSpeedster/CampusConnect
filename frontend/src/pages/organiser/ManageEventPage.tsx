import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Users,
  Download,
  CheckCircle,
  Clock,
  ArrowLeft,
  Search,
  Check,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { EventItem } from '../../api/types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function ManageEventPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'attendees' | 'waitlist'>('attendees');
  const [search, setSearch] = useState('');
  const [ticketInput, setTicketInput] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [evRes, attRes] = await Promise.all([
        apiFetch<EventItem>(`/events/${id}`),
        apiFetch<{ attendees: any[]; waitlist: any[] }>(`/events/${id}/attendees`),
      ]);
      setEvent(evRes.data);
      setAttendees(attRes.data.attendees || []);
      setWaitlist(attRes.data.waitlist || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleCheckIn = async (userId?: string, code?: string) => {
    setCheckingIn(true);
    setMsg(null);
    try {
      await apiFetch(`/events/${id}/mark-attendance`, {
        method: 'POST',
        body: JSON.stringify({ userId, ticketCode: code }),
      });
      setMsg({ type: 'success', text: 'Attendance recorded successfully!' });
      setTicketInput('');
      fetchData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Check-in failed' });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleExportCsv = () => {
    window.open(`/api/events/${id}/export`, '_blank');
  };

  const filteredAttendees = attendees.filter((a) => {
    const s = search.toLowerCase();
    return (
      a.full_name?.toLowerCase().includes(s) ||
      a.email?.toLowerCase().includes(s) ||
      a.ticket_code?.toLowerCase().includes(s) ||
      a.roll_number?.toLowerCase().includes(s)
    );
  });

  const attendedCount = attendees.filter((a) => a.attended_at || a.status === 'attended').length;

  return (
    <div className="w-full space-y-5 pb-16 text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="space-y-1">
          <Link
            to="/organiser"
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <ArrowLeft className="w-3 h-3" /> Back to Dashboard
          </Link>
          <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>{event?.title || 'Event Management'}</span>
            {event && <Badge variant="primary">{event.status}</Badge>}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCsv}>
            Export Attendees CSV
          </Button>
          <Link to={`/events/${id}`} target="_blank">
            <Button size="sm" variant="secondary" icon={<ExternalLink className="w-3.5 h-3.5" />}>
              Public Page
            </Button>
          </Link>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
            msg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200 border border-rose-300'
          }`}
        >
          {msg.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Capacity</span>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{event?.capacity}</div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold">Confirmed Tickets</span>
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{attendees.length}</div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold">Checked In / Attended</span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{attendedCount}</div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold">In Waitlist</span>
          <div className="text-xl font-bold text-amber-500">{waitlist.length}</div>
        </div>
      </div>

      {/* Quick Check-in Bar */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="w-full sm:w-auto">
          <span className="font-bold text-slate-900 dark:text-slate-100 block">Fast Gate Check-In</span>
          <span className="text-[11px] text-slate-500">Scan or type the attendee's ticket code to mark presence</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ticketInput) handleCheckIn(undefined, ticketInput.trim());
          }}
          className="w-full sm:w-auto flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="e.g. TKT-HACK-PR01"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value)}
            className="w-full sm:w-48 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-mono text-xs uppercase"
          />
          <Button size="sm" type="submit" loading={checkingIn}>
            Verify Ticket
          </Button>
        </form>
      </div>

      {/* Attendees Table / Waitlist Tabs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('attendees')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                tab === 'attendees'
                  ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Confirmed Attendees ({attendees.length})
            </button>
            <button
              onClick={() => setTab('waitlist')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                tab === 'waitlist'
                  ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Waitlist Queue ({waitlist.length})
            </button>
          </div>

          {tab === 'attendees' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search attendees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs w-48"
              />
            </div>
          )}
        </div>

        {tab === 'attendees' ? (
          filteredAttendees.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No attendees matching search</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 text-[11px] text-slate-500 font-semibold">
                    <th className="py-2.5 px-4">Ticket</th>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Roll / Dept</th>
                    <th className="py-2.5 px-4">Registered At</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredAttendees.map((a) => {
                    const isAttended = a.attended_at || a.status === 'attended';
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {a.ticket_code}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                            {a.full_name || 'Anonymous Student'}
                          </span>
                          <span className="text-slate-400 text-[10px]">{a.email}</span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                          <span>{a.roll_number || 'N/A'}</span>
                          <span className="block text-[10px] text-slate-400">{a.department || ''}</span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 text-[11px]">
                          {new Date(a.registered_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </td>
                        <td className="py-2.5 px-4">
                          <Badge variant={isAttended ? 'success' : 'neutral'}>
                            {isAttended ? 'Attended' : 'Confirmed'}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {!isAttended ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCheckIn(a.user_id)}
                              icon={<Check className="w-3 h-3 text-emerald-600" />}
                            >
                              Check In
                            </Button>
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-medium">Checked In ✓</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          waitlist.length === 0 ? (
            <div className="p-8 text-center text-slate-400">Waitlist is currently empty</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 text-[11px] text-slate-500 font-semibold">
                    <th className="py-2.5 px-4">Queue Position</th>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Roll / Dept</th>
                    <th className="py-2.5 px-4">Joined At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {waitlist.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="py-2.5 px-4 font-bold text-amber-600">
                        #{w.position}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                          {w.full_name || 'Anonymous Student'}
                        </span>
                        <span className="text-slate-400 text-[10px]">{w.email}</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                        {w.roll_number || 'N/A'} · {w.department || ''}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 text-[11px]">
                        {new Date(w.joined_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}
