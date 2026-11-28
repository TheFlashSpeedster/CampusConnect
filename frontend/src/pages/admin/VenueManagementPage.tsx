import React, { useEffect, useState } from 'react';
import { Building, Plus, Calendar, Clock, AlertTriangle, Trash2, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Venue } from '../../api/types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function VenueManagementPage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenue, setSelectedVenue] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Blackout modal
  const [showBlackoutModal, setShowBlackoutModal] = useState(false);
  const [blackoutData, setBlackoutData] = useState({
    title: '',
    startTime: '',
    endTime: '',
    reason: '',
  });

  // Create venue modal
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [newVenueData, setNewVenueData] = useState({
    name: '',
    building: '',
    roomNumber: '',
    capacity: 100,
    facilities: 'Projector, Sound System, AC',
  });

  const fetchVenues = async () => {
    try {
      setLoading(true);
      const res = await apiFetch<Venue[]>('/venues');
      setVenues(res.data || []);
      if (res.data && res.data.length > 0) {
        const detailRes = await apiFetch<any>(`/venues/${res.data[0].id}`);
        setSelectedVenue(detailRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  const handleSelectVenue = async (id: string) => {
    try {
      const res = await apiFetch<any>(`/venues/${id}`);
      setSelectedVenue(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddBlackout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVenue) return;
    try {
      await apiFetch('/venues/blackout', {
        method: 'POST',
        body: JSON.stringify({
          venueId: selectedVenue.id,
          title: blackoutData.title,
          startTime: blackoutData.startTime,
          endTime: blackoutData.endTime,
          reason: blackoutData.reason,
        }),
      });
      setShowBlackoutModal(false);
      setBlackoutData({ title: '', startTime: '', endTime: '', reason: '' });
      handleSelectVenue(selectedVenue.id);
    } catch (err: any) {
      alert(err.message || 'Failed to schedule blackout');
    }
  };

  const handleDeleteBlackout = async (id: string) => {
    if (!window.confirm('Remove this blackout slot?')) return;
    try {
      await apiFetch(`/venues/blackout/${id}`, { method: 'DELETE' });
      if (selectedVenue) handleSelectVenue(selectedVenue.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/venues', {
        method: 'POST',
        body: JSON.stringify({
          name: newVenueData.name,
          building: newVenueData.building,
          roomNumber: newVenueData.roomNumber,
          capacity: Number(newVenueData.capacity),
          facilities: newVenueData.facilities.split(',').map((f) => f.trim()),
          isActive: true,
        }),
      });
      setShowVenueModal(false);
      fetchVenues();
    } catch (err: any) {
      alert(err.message || 'Failed to create venue');
    }
  };

  return (
    <div className="w-full space-y-6 pb-16 text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Building className="w-5 h-5 text-indigo-600" /> Campus Venue Administration
          </h1>
          <p className="text-xs text-slate-500">
            Audit venue schedules, configure maintenance blackouts, and register new campus spaces
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowVenueModal(true)}>
            Add New Venue
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Venue List */}
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900 dark:text-slate-100">Venues ({venues.length})</h3>
          <div className="space-y-2">
            {venues.map((v) => (
              <div
                key={v.id}
                onClick={() => handleSelectVenue(v.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  selectedVenue?.id === v.id
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{v.name}</span>
                  <Badge variant="primary">{v.capacity} seats</Badge>
                </div>
                <div className="text-[11px] text-slate-500">{v.building} {v.room_number ? `(${v.room_number})` : ''}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Selected Venue Details & Bookings & Blackouts */}
        {selectedVenue && (
          <div className="md:col-span-2 space-y-5">
            {/* Venue Profile Box */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">{selectedVenue.name}</h3>
                  <p className="text-[11px] text-slate-500">{selectedVenue.building} · {selectedVenue.capacity} Capacity</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setShowBlackoutModal(true)}>
                  Schedule Blackout Slot
                </Button>
              </div>

              {/* Facilities */}
              {selectedVenue.facilities && selectedVenue.facilities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {selectedVenue.facilities.map((f: string, i: number) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Blackout / Maintenance Slots */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" /> Scheduled Blackouts & Maintenance ({selectedVenue.blackouts?.length || 0})
                </h4>
              </div>

              {!selectedVenue.blackouts || selectedVenue.blackouts.length === 0 ? (
                <p className="text-slate-400 text-[11px]">No maintenance blackouts scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {selectedVenue.blackouts.map((b: any) => (
                    <div key={b.id} className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">{b.title}</span>
                        <div className="text-[10px] text-amber-800 dark:text-amber-300">
                          {new Date(b.start_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} – {new Date(b.end_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                        </div>
                        {b.reason && <p className="text-slate-500 text-[10px]">{b.reason}</p>}
                      </div>
                      <button onClick={() => handleDeleteBlackout(b.id)} className="p-1 text-rose-600 hover:text-rose-800">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Booked Events for Venue */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
              <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" /> Upcoming Bookings & Event Slots ({selectedVenue.upcomingEvents?.length || 0})
              </h4>

              {!selectedVenue.upcomingEvents || selectedVenue.upcomingEvents.length === 0 ? (
                <p className="text-slate-400 text-[11px]">No active events currently booked in this venue.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedVenue.upcomingEvents.map((ev: any) => (
                    <div key={ev.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">{ev.title}</span>
                        <span className="text-slate-500 text-[11px]">by {ev.club_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 block">
                          {new Date(ev.start_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <Badge variant={ev.status === 'approved' ? 'success' : 'warning'}>{ev.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Blackout Modal */}
      {showBlackoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Schedule Blackout Slot</h3>
            <form onSubmit={handleAddBlackout} className="space-y-3">
              <div className="space-y-1">
                <label className="text-slate-600">Reason / Title</label>
                <input
                  type="text"
                  placeholder="e.g. Electrical Safety Inspection"
                  value={blackoutData.title}
                  onChange={(e) => setBlackoutData({ ...blackoutData, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-600">Start Time</label>
                <input
                  type="datetime-local"
                  onChange={(e) => setBlackoutData({ ...blackoutData, startTime: new Date(e.target.value).toISOString() })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-600">End Time</label>
                <input
                  type="datetime-local"
                  onChange={(e) => setBlackoutData({ ...blackoutData, endTime: new Date(e.target.value).toISOString() })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button size="sm" variant="ghost" type="button" onClick={() => setShowBlackoutModal(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="primary" type="submit">
                  Confirm Blackout
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Venue Modal */}
      {showVenueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Add Campus Venue</h3>
            <form onSubmit={handleCreateVenue} className="space-y-3">
              <div className="space-y-1">
                <label className="text-slate-600">Venue Name</label>
                <input
                  type="text"
                  placeholder="e.g. Science Block Seminar Hall 2"
                  value={newVenueData.name}
                  onChange={(e) => setNewVenueData({ ...newVenueData, name: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-600">Building</label>
                  <input
                    type="text"
                    placeholder="Block C"
                    value={newVenueData.building}
                    onChange={(e) => setNewVenueData({ ...newVenueData, building: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-600">Capacity</label>
                  <input
                    type="number"
                    value={newVenueData.capacity}
                    onChange={(e) => setNewVenueData({ ...newVenueData, capacity: parseInt(e.target.value, 10) || 50 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-slate-600">Facilities (comma-separated)</label>
                <input
                  type="text"
                  value={newVenueData.facilities}
                  onChange={(e) => setNewVenueData({ ...newVenueData, facilities: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button size="sm" variant="ghost" type="button" onClick={() => setShowVenueModal(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="primary" type="submit">
                  Save Venue
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
