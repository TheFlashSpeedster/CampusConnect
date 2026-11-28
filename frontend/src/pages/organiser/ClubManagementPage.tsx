import React, { useEffect, useState } from 'react';
import { Building, Users, Calendar, Mail, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Club } from '../../api/types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function ClubManagementPage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedClub, setSelectedClub] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const fetchClubs = async () => {
    try {
      setLoading(true);
      const res = await apiFetch<Club[]>('/clubs');
      setClubs(res.data || []);
      if (res.data && res.data.length > 0) {
        // Fetch detailed profile for first club
        const detailRes = await apiFetch<any>(`/clubs/${res.data[0].id}`);
        setSelectedClub(detailRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
  }, []);

  const handleSelectClub = async (id: string) => {
    try {
      const res = await apiFetch<any>(`/clubs/${id}`);
      setSelectedClub(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub) return;
    setSaving(true);
    setMsg('');
    try {
      await apiFetch(`/clubs/${selectedClub.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: selectedClub.name,
          description: selectedClub.description,
          category: selectedClub.category,
          contactEmail: selectedClub.contact_email,
        }),
      });
      setMsg('Club details updated successfully');
      setTimeout(() => setMsg(''), 2500);
    } catch (err: any) {
      alert(err.message || 'Failed to update club');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-16 text-xs">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
        <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">
          Club & Society Administration
        </h1>
        <p className="text-xs text-slate-500">
          Configure society public branding, manage organisers, and review club events
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Club Selector */}
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900 dark:text-slate-100">Societies</h3>
          <div className="space-y-2">
            {clubs.map((c) => (
              <div
                key={c.id}
                onClick={() => handleSelectClub(c.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                  selectedClub?.id === c.id
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{c.name}</div>
                  <div className="text-[11px] text-slate-500">{c.category}</div>
                </div>
                <Badge variant="primary">{c.status}</Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Club Edit Form & Members */}
        {selectedClub && (
          <div className="md:col-span-2 space-y-5">
            <form onSubmit={handleUpdate} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Society Profile Details
              </h3>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Society Name</label>
                <input
                  type="text"
                  value={selectedClub.name}
                  onChange={(e) => setSelectedClub({ ...selectedClub, name: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
                <input
                  type="text"
                  value={selectedClub.category}
                  onChange={(e) => setSelectedClub({ ...selectedClub, category: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={3}
                  value={selectedClub.description || ''}
                  onChange={(e) => setSelectedClub({ ...selectedClub, description: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Contact Email</label>
                <input
                  type="email"
                  value={selectedClub.contact_email || ''}
                  onChange={(e) => setSelectedClub({ ...selectedClub, contact_email: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                />
              </div>

              <Button type="submit" size="sm" loading={saving}>
                Save Changes
              </Button>
            </form>

            {/* Members Section */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" /> Society Leadership & Organisers
              </h3>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedClub.members?.map((m: any) => (
                  <div key={m.user_id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                        {m.full_name || 'Member'}
                      </span>
                      <span className="text-slate-400 text-[10px]">{m.email}</span>
                    </div>
                    <Badge variant={m.role === 'admin' ? 'primary' : 'neutral'}>
                      {m.role}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
