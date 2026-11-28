import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  MessageSquare,
  AlertTriangle,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ClashBanner } from '../../components/common/ClashBanner';

export function ApprovalQueuePage() {
  const [pendingEvents, setPendingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'approved' | 'rejected' | 'changes_requested' | null>(null);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [msg, setMsg] = useState('');

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const res = await apiFetch<any[]>('/approvals/pending');
      setPendingEvents(res.data || []);
      if (res.data && res.data.length > 0) {
        setSelectedEvent(res.data[0]);
      } else {
        setSelectedEvent(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const handleDecision = async () => {
    if (!selectedEvent || !actionType) return;
    if ((actionType === 'rejected' || actionType === 'changes_requested') && !reason.trim()) {
      alert('Please provide a reason or modification instructions for the organiser.');
      return;
    }

    setProcessing(true);
    try {
      await apiFetch(`/approvals/${selectedEvent.id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          action: actionType,
          reason,
          notes: reason,
        }),
      });

      setMsg(`Event ${actionType} successfully!`);
      setTimeout(() => setMsg(''), 3000);
      setActionType(null);
      setReason('');
      fetchApprovals();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-16 text-xs">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-indigo-600" /> Venue Clearance & Approval Queue
          </h1>
          <p className="text-xs text-slate-500">
            Review submitted society events with automated conflict detection before granting official university approval
          </p>
        </div>
        <Badge variant={pendingEvents.length > 0 ? 'warning' : 'neutral'}>
          {pendingEvents.length} Pending Review
        </Badge>
      </div>

      {msg && (
        <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{msg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading pending requests...</div>
      ) : pendingEvents.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 space-y-2">
          <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto" />
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">All Caught Up!</h3>
          <p className="text-slate-500 text-xs">No pending event submissions require venue clearance at this time.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pending Submissions Queue */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 dark:text-slate-100">Pending Events ({pendingEvents.length})</h3>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {pendingEvents.map((ev) => {
                const hasHardClash = ev.clashReport?.hasHardConflict;
                const hasAdvisoryClash = ev.clashReport?.hasAdvisoryConflict;

                return (
                  <div
                    key={ev.id}
                    onClick={() => {
                      setSelectedEvent(ev);
                      setActionType(null);
                    }}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                      selectedEvent?.id === ev.id
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {ev.title}
                      </span>
                      {hasHardClash ? (
                        <Badge variant="danger">Hard Clash</Badge>
                      ) : hasAdvisoryClash ? (
                        <Badge variant="warning">Advisory</Badge>
                      ) : (
                        <Badge variant="success">Clear</Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{ev.club_name}</span>
                      <span>·</span>
                      <span>{ev.venue_name || 'Online'}</span>
                    </div>

                    <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                      {new Date(ev.start_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Details & Decision Panel */}
          {selectedEvent && (
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
                {/* Header */}
                <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <Badge customColor={selectedEvent.category_color}>
                      {selectedEvent.category_name}
                    </Badge>
                    <span className="text-[11px] text-slate-400">
                      Submitted by {selectedEvent.creator_name} ({selectedEvent.creator_email})
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedEvent.title}
                  </h2>
                </div>

                {/* Clash Engine Evaluation */}
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    Automated Schedule & Clash Analysis
                  </span>
                  {selectedEvent.clashReport?.conflicts && selectedEvent.clashReport.conflicts.length > 0 ? (
                    <ClashBanner conflicts={selectedEvent.clashReport.conflicts} />
                  ) : (
                    <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>Zero Conflicts Detected. The venue and time slot are fully vacant.</span>
                    </div>
                  )}
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Venue</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedEvent.is_online ? 'Virtual Meeting' : `${selectedEvent.venue_name} (${selectedEvent.venue_building})`}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Capacity</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedEvent.capacity} Seats (Venue max: {selectedEvent.venue_capacity || 'N/A'})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Start Time (IST)</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {new Date(selectedEvent.start_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">End Time (IST)</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {new Date(selectedEvent.end_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block">Description</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                    {selectedEvent.description}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    Venue Admin Decision
                  </span>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setActionType('approved');
                        setReason('Venue availability verified and schedule cleared.');
                      }}
                      icon={<CheckCircle className="w-3.5 h-3.5 text-emerald-200" />}
                    >
                      Approve & Publish
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActionType('changes_requested');
                        setReason('');
                      }}
                      icon={<MessageSquare className="w-3.5 h-3.5" />}
                    >
                      Request Schedule Change
                    </Button>

                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setActionType('rejected');
                        setReason('');
                      }}
                      icon={<XCircle className="w-3.5 h-3.5" />}
                    >
                      Reject Submission
                    </Button>
                  </div>

                  {/* Decision Reason Form */}
                  {actionType && (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-2">
                      <label className="font-bold text-slate-900 dark:text-slate-100 block">
                        {actionType === 'approved' ? 'Approval Notes (Optional)' : 'Reason / Modification Instructions *'}
                      </label>
                      <textarea
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={
                          actionType === 'approved'
                            ? 'e.g. Venue key can be collected from Estate office 30 mins prior.'
                            : 'Explain the scheduling conflict or required changes...'
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                        required={actionType !== 'approved'}
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setActionType(null)}>
                          Cancel
                        </Button>
                        <Button size="sm" variant="primary" loading={processing} onClick={handleDecision}>
                          Confirm Decision
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
