import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ClashCheckResult, Club, Venue } from '../../api/types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ClashBanner } from '../../components/common/ClashBanner';

export function EventWizardPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    shortDescription: '',
    description: '',
    categoryId: '',
    clubId: '',
    venueId: '',
    isOnline: false,
    meetingLink: '',
    startTime: '',
    endTime: '',
    registrationDeadline: '',
    capacity: 100,
    isFree: true,
    ticketPrice: 0,
    eligibility: 'Open to all students',
    targetAudience: 'All Students',
    contactEmail: '',
    contactPhone: '',
    posterUrl: '',
    tags: [] as string[],
    tagInput: '',
  });

  // Clash check state
  const [clashResult, setClashResult] = useState<ClashCheckResult | null>(null);
  const [checkingClashes, setCheckingClashes] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadFormPrerequisites() {
      try {
        const [catRes, clubRes, venRes] = await Promise.all([
          apiFetch<any[]>('/categories'),
          apiFetch<Club[]>('/clubs'),
          apiFetch<Venue[]>('/venues'),
        ]);
        setCategories(catRes.data || []);
        setClubs(clubRes.data || []);
        setVenues(venRes.data || []);

        // Default club and category
        if (catRes.data && catRes.data.length > 0) {
          setFormData((prev) => ({ ...prev, categoryId: catRes.data[0].id }));
        }
        if (clubRes.data && clubRes.data.length > 0) {
          setFormData((prev) => ({ ...prev, clubId: clubRes.data[0].id }));
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadFormPrerequisites();
  }, []);

  // Run live clash check whenever step 7 is reached or timing/venue changes
  const runLiveClashCheck = async () => {
    if (!formData.startTime || !formData.endTime) return;
    setCheckingClashes(true);
    try {
      const res = await apiFetch<ClashCheckResult>('/events/check-clashes', {
        method: 'POST',
        body: JSON.stringify({
          venueId: formData.isOnline ? null : formData.venueId || null,
          startTime: formData.startTime,
          endTime: formData.endTime,
          categoryId: formData.categoryId,
          targetAudience: formData.targetAudience,
        }),
      });
      setClashResult(res.data);
    } catch (err) {
      console.error('Clash check failed:', err);
    } finally {
      setCheckingClashes(false);
    }
  };

  const handleNext = () => {
    if (step === 1 && (!formData.title || !formData.description)) {
      setErrorMsg('Please provide an event title and description');
      return;
    }
    if (step === 3 && (!formData.startTime || !formData.endTime)) {
      setErrorMsg('Please specify both start and end time');
      return;
    }
    if (step === 3 && new Date(formData.endTime) <= new Date(formData.startTime)) {
      setErrorMsg('End time must be after start time');
      return;
    }

    setErrorMsg('');
    if (step === 6) {
      runLiveClashCheck();
    }
    setStep((s) => s + 1);
  };

  const handleBack = () => {
    setErrorMsg('');
    setStep((s) => s - 1);
  };

  const handleAddTag = () => {
    if (formData.tagInput.trim() && !formData.tags.includes(formData.tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, prev.tagInput.trim()],
        tagInput: '',
      }));
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const handleSubmit = async (status: 'draft' | 'pending_approval') => {
    setSubmitLoading(true);
    setErrorMsg('');
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        shortDescription: formData.shortDescription,
        categoryId: formData.categoryId,
        clubId: formData.clubId,
        venueId: formData.isOnline ? null : formData.venueId || null,
        isOnline: formData.isOnline,
        meetingLink: formData.meetingLink,
        startTime: formData.startTime,
        endTime: formData.endTime,
        registrationDeadline: formData.registrationDeadline || formData.startTime,
        capacity: Number(formData.capacity) || 100,
        isFree: formData.isFree,
        ticketPrice: formData.isFree ? 0 : Number(formData.ticketPrice) || 0,
        eligibility: formData.eligibility,
        targetAudience: formData.targetAudience,
        contactEmail: formData.contactEmail,
        contactPhone: formData.contactPhone,
        posterUrl: formData.posterUrl,
        tags: formData.tags,
        status,
      };

      await apiFetch('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      navigate('/organiser');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit event');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-16 text-xs max-w-4xl mx-auto">
      {/* Wizard Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">Step {step} of 7</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500">Event Creation Wizard</span>
        </div>
        <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">
          Publish a New Campus Event
        </h1>
      </div>

      {/* Progress Stepper Bar */}
      <div className="grid grid-cols-7 gap-1">
        {[
          '1. Basic',
          '2. Category',
          '3. Timing',
          '4. Venue',
          '5. Capacity',
          '6. Poster',
          '7. Clash Review',
        ].map((title, idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              step > idx + 1
                ? 'bg-emerald-500'
                : step === idx + 1
                ? 'bg-indigo-600'
                : 'bg-slate-200 dark:bg-slate-800'
            }`}
            title={title}
          />
        ))}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              1. Basic Event Information
            </h2>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Event Title *
              </label>
              <input
                type="text"
                placeholder="e.g., HackCampus 2026: 24-Hour AI Sprint"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Short One-Line Summary
              </label>
              <input
                type="text"
                placeholder="Brief summary visible on mobile cards..."
                value={formData.shortDescription}
                onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Detailed Event Description *
              </label>
              <textarea
                rows={5}
                placeholder="Agenda, speakers, prerequisites, and what students will gain..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* Step 2: Category & Tags */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              2. Society Category & Discoverability Tags
            </h2>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Organising Society / Club *
              </label>
              <select
                value={formData.clubId}
                onChange={(e) => setFormData({ ...formData, clubId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Event Category *
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Topic Tags (e.g. AI, Figma, Web3)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a tag..."
                  value={formData.tagInput}
                  onChange={(e) => setFormData({ ...formData, tagInput: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Button size="sm" type="button" onClick={handleAddTag}>
                  Add Tag
                </Button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {formData.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Date & Timing */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              3. Schedule & Timings (Asia/Kolkata IST)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Event Start Time (ISO / Local) *
                </label>
                <input
                  type="datetime-local"
                  value={formData.startTime ? formData.startTime.slice(0, 16) : ''}
                  onChange={(e) => setFormData({ ...formData, startTime: new Date(e.target.value).toISOString() })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Event End Time *
                </label>
                <input
                  type="datetime-local"
                  value={formData.endTime ? formData.endTime.slice(0, 16) : ''}
                  onChange={(e) => setFormData({ ...formData, endTime: new Date(e.target.value).toISOString() })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Registration Deadline (Defaults to event start)
              </label>
              <input
                type="datetime-local"
                value={formData.registrationDeadline ? formData.registrationDeadline.slice(0, 16) : ''}
                onChange={(e) => setFormData({ ...formData, registrationDeadline: new Date(e.target.value).toISOString() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* Step 4: Venue */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              4. Venue & Location Details
            </h2>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isOnlineCheckbox"
                checked={formData.isOnline}
                onChange={(e) => setFormData({ ...formData, isOnline: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="isOnlineCheckbox" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                This is an Online / Virtual Event
              </label>
            </div>

            {formData.isOnline ? (
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Virtual Meeting URL (Zoom, Google Meet, YouTube Live)
                </label>
                <input
                  type="url"
                  placeholder="https://meet.google.com/xyz-abc"
                  value={formData.meetingLink}
                  onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Select Campus Venue *
                </label>
                <select
                  value={formData.venueId}
                  onChange={(e) => setFormData({ ...formData, venueId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">-- Select Venue --</option>
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.building}) · Max {v.capacity} seats
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400">
                  Venue bookings are validated against the campus master schedule to prevent double bookings.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Capacity & Fee */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              5. Capacity & Admission
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Total Seat Capacity *
                </label>
                <input
                  type="number"
                  min={1}
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value, 10) || 1 })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-400">
                  Automatic waitlists open when capacity is filled.
                </span>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Target Audience
                </label>
                <input
                  type="text"
                  placeholder="e.g. Computer Science Students, Design Enthusiasts"
                  value={formData.targetAudience}
                  onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Eligibility Restrictions
              </label>
              <input
                type="text"
                placeholder="e.g. Open to all students / Pre-final and Final Year only"
                value={formData.eligibility}
                onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* Step 6: Poster & Media */}
        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              6. Cover Poster & Visuals
            </h2>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Cover Poster Image URL
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={formData.posterUrl}
                onChange={(e) => setFormData({ ...formData, posterUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {formData.posterUrl && (
              <div className="w-full h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <img
                  src={formData.posterUrl}
                  alt="Poster Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {/* Step 7: Live Clash Detection Review & Final Submission */}
        {step === 7 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  7. Live Clash Detection & Review
                </h2>
                <p className="text-[11px] text-slate-500">
                  Verified against current university reservations and parallel society schedules
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={runLiveClashCheck} loading={checkingClashes}>
                Re-check Clashes
              </Button>
            </div>

            {/* Clash Result Box */}
            {checkingClashes ? (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-slate-400">
                Analyzing campus master schedule for overlapping venue and audience conflicts...
              </div>
            ) : clashResult?.hasHardConflict ? (
              <ClashBanner conflicts={clashResult.conflicts} />
            ) : clashResult?.hasAdvisoryConflict ? (
              <ClashBanner conflicts={clashResult.conflicts} />
            ) : (
              <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="font-bold block text-xs">Clear Schedule — No Clashes Detected!</span>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    The requested venue is completely available and no overlapping audience events were detected.
                  </p>
                </div>
              </div>
            )}

            {/* Review Summary */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2 text-slate-700 dark:text-slate-300">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                Submission Summary
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Title:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{formData.title}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Format / Venue:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {formData.isOnline ? 'Online' : venues.find((v) => v.id === formData.venueId)?.name || 'Venue Selected'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Start Time:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {formData.startTime ? new Date(formData.startTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Capacity:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{formData.capacity} Seats</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          {step > 1 ? (
            <Button size="sm" variant="outline" onClick={handleBack} icon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < 7 ? (
            <Button size="sm" variant="primary" onClick={handleNext} icon={<ArrowRight className="w-3.5 h-3.5" />}>
              Next Step
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                loading={submitLoading}
                onClick={() => handleSubmit('draft')}
              >
                Save as Draft
              </Button>
              <Button
                size="sm"
                variant="primary"
                loading={submitLoading}
                disabled={clashResult?.hasHardConflict}
                onClick={() => handleSubmit('pending_approval')}
              >
                Submit for Approval
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
