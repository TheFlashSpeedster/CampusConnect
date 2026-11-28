import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Users,
  Target,
  Lightbulb,
  FileText,
  CheckCircle2,
  Plus,
  MessageSquare,
  HelpCircle,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function DesignThinkingPage() {
  const [tab, setTab] = useState<'empathize' | 'define' | 'ideate' | 'test' | 'add_record'>('empathize');
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New feedback form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('feedback_matrix');
  const [newRole, setNewRole] = useState('student');
  const [newDataText, setNewDataText] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await apiFetch<any[]>('/design-thinking');
      setRecords(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveSuccess(false);
    try {
      let parsedData: any = {};
      try {
        parsedData = JSON.parse(newDataText);
      } catch {
        parsedData = { notes: newDataText };
      }

      await apiFetch('/design-thinking', {
        method: 'POST',
        body: JSON.stringify({
          category: newCategory,
          title: newTitle,
          participantRole: newRole,
          data: parsedData,
        }),
      });

      setSaveSuccess(true);
      setNewTitle('');
      setNewDataText('');
      fetchRecords();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      alert(err.message || 'Failed to save record');
    } finally {
      setSaveLoading(false);
    }
  };

  const interviews = records.filter((r) => r.category === 'research_interview');
  const personas = records.filter((r) => r.category === 'persona');
  const povRecords = records.filter((r) => r.category === 'pov_hmw');
  const ideationRecords = records.filter((r) => r.category === 'ideation_idea');
  const feedbackRecords = records.filter((r) => r.category === 'feedback_matrix' || r.category === 'testing_record');

  return (
    <div className="w-full space-y-6 pb-16 text-xs">
      {/* INT335 Banner */}
      <div className="w-full rounded-2xl bg-gradient-to-r from-amber-600 via-amber-700 to-indigo-900 text-white p-5 md:p-6 shadow-sm">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>INT335 Design Thinking Project Hub (P17)</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight">
            Too Many Posters, Too Little Signal: Event Discovery & Clash Management
          </h1>
          <p className="text-xs text-amber-100/90 leading-relaxed">
            Documenting the end-to-end design thinking phases: 8+ Student Interviews, Empathy Evidence, Personas, POV Statements, 30+ Ideation Concepts, and Live Usability Testing Matrices.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200 dark:border-slate-800">
        {[
          { key: 'empathize', label: '1. Empathize (Interviews & Evidence)', icon: <Users className="w-3.5 h-3.5" /> },
          { key: 'define', label: '2. Define (Personas & POV / HMW)', icon: <Target className="w-3.5 h-3.5" /> },
          { key: 'ideate', label: '3. Ideate (Screening & 30+ Concepts)', icon: <Lightbulb className="w-3.5 h-3.5" /> },
          { key: 'test', label: '4. Prototype & Test (Feedback Matrix)', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
          { key: 'add_record', label: '+ Log User Feedback', icon: <Plus className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`px-3.5 py-2 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              tab === t.key
                ? 'bg-amber-100/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 font-bold border-b-2 border-amber-600'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading research deliverables...</div>
      ) : tab === 'empathize' ? (
        /* Phase 1: Empathize */
        <div className="space-y-5">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Primary Research Evidence & Stakeholder Interviews
            </h3>
            <p className="text-slate-500">
              Conducted 8+ student discovery interviews, 3 club organiser interviews, and 1 venue administrator interview to isolate core frictions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {interviews.map((iv) => (
              <div
                key={iv.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <Badge variant={iv.participant_role === 'student' ? 'primary' : iv.participant_role === 'organiser' ? 'warning' : 'secondary'}>
                    {iv.participant_role.toUpperCase()}
                  </Badge>
                  <span className="text-[10px] text-slate-400">{iv.data?.date || 'Recorded'}</span>
                </div>

                <h4 className="font-bold text-slate-900 dark:text-slate-100">{iv.title}</h4>

                {iv.data?.keyQuote && (
                  <blockquote className="p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border-l-3 border-amber-500 italic text-slate-700 dark:text-slate-300">
                    "{iv.data.keyQuote}"
                  </blockquote>
                )}

                {iv.data?.painPoints && (
                  <div className="space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 text-[11px]">Key Pain Points:</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400 text-[11px]">
                      {iv.data.painPoints.map((p: string, i: number) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'define' ? (
        /* Phase 2: Define */
        <div className="space-y-5">
          {/* POV Statement */}
          <div className="p-5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-sm text-indigo-950 dark:text-indigo-200">
                Point of View (POV) Statement
              </h3>
            </div>
            <p className="text-xs md:text-sm text-indigo-900 dark:text-indigo-300 leading-relaxed font-medium">
              "Active campus students and dedicated club organisers need a unified, conflict-aware event platform because information is scattered across 50+ chaotic physical posters and chat groups, resulting in empty halls, high no-show rates, and frustrating schedule clashes."
            </p>

            <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-900/40">
              <span className="font-bold text-indigo-950 dark:text-indigo-200 block text-xs mb-1.5">
                How Might We (HMW) Questions:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900">
                  <strong>HMW 1:</strong> Make event discovery personalized so students only see high-signal events matching their interests?
                </div>
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900">
                  <strong>HMW 2:</strong> Detect and prevent venue and audience clashes BEFORE an event is publicized?
                </div>
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900">
                  <strong>HMW 3:</strong> Make registration and waitlists transparent so student seats are not wasted?
                </div>
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900">
                  <strong>HMW 4:</strong> Streamline venue approvals into a single audit-ready dashboard for university administration?
                </div>
              </div>
            </div>
          </div>

          {/* Research Personas */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Grounded Research Personas
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {personas.map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{p.data?.name}</h4>
                      <span className="text-slate-400 text-[11px]">{p.data?.year}</span>
                    </div>
                    <Badge variant="primary">{p.participant_role}</Badge>
                  </div>

                  <blockquote className="italic text-slate-600 dark:text-slate-300 text-[11px]">
                    "{p.data?.quote}"
                  </blockquote>

                  <div className="space-y-1">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 block text-[11px]">Primary Goals:</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400 text-[11px]">
                      {p.data?.goals?.map((g: string, i: number) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-rose-600 dark:text-rose-400 block text-[11px]">Core Frustrations:</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400 text-[11px]">
                      {p.data?.frustrations?.map((f: string, i: number) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'ideate' ? (
        /* Phase 3: Ideate */
        <div className="space-y-5">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Concept Selection & Screening Matrix (30+ Ideas Logged)
            </h3>
            <p className="text-slate-500">
              Evaluated brainstormed concepts on Impact, Feasibility, and University Policy alignment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20 space-y-3">
              <h4 className="font-bold text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Selected Solution Concepts
              </h4>
              <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900">
                  <strong>Unified Discovery Feed:</strong> Mobile-first feed with rule-based scoring (interests, clubs followed, popularity).
                </li>
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900">
                  <strong>3-Tier Clash Detection:</strong> Hard venue blocks, major scheduling warnings, and audience overlap indicators.
                </li>
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900">
                  <strong>Dynamic Auto-Waitlists:</strong> Eliminates wasted seats by instantly promoting queued students upon cancellation.
                </li>
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-100 dark:border-emerald-900">
                  <strong>Administrative Clearance Queue:</strong> Digital paperless approval flow with schedule blackout controls.
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20 space-y-3">
              <h4 className="font-bold text-sm text-rose-950 dark:text-rose-200 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600" /> Rejected Alternatives & Rationales
              </h4>
              <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-100 dark:border-rose-900">
                  <strong>Physical QR Stands Only:</strong> Fails to solve the double-booking clash problem between conflicting societies.
                </li>
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-100 dark:border-rose-900">
                  <strong>WhatsApp Broadcast Bot Only:</strong> Subject to strict rate limits, lacks visual calendar views, and exacerbates notification fatigue.
                </li>
                <li className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-100 dark:border-rose-900">
                  <strong>Generic Google Forms:</strong> No concurrency checks, no automated waitlists, and high 40% no-show rates.
                </li>
              </ul>
            </div>
          </div>
        </div>
      ) : tab === 'test' ? (
        /* Phase 4: Feedback Capture Matrix & Usability Testing */
        <div className="space-y-5">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Feedback Capture Matrix & Prototype Iterations
            </h3>
            <p className="text-slate-500">
              Evaluated CampusConnect prototype with 5+ student testers and 2 club organizers during hands-on task scenarios.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Likes */}
            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
              <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 text-xs">
                <span>+ What Worked Well</span>
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                <li>• Live clash warning popped up immediately before submitting event</li>
                <li>• One-click ticket code makes gate entry painless</li>
                <li>• Full-width calendar view makes weekend planning instant</li>
              </ul>
            </div>

            {/* Delta */}
            <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2">
              <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 text-xs">
                <span>Δ What Needed Changes</span>
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                <li>• Initial calendar squeezed text on mobile &rarr; Updated to responsive grid with agenda view</li>
                <li>• Hard clashes blocked drafts &rarr; Allowed saving drafts without venue lock</li>
              </ul>
            </div>

            {/* Questions */}
            <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
              <div className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5 text-xs">
                <span>? Questions Raised</span>
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                <li>• What happens if I register for two overlapping events? &rarr; Advisory warning added</li>
                <li>• Can societies export attendance for club records? &rarr; Added CSV export</li>
              </ul>
            </div>

            {/* Ideas */}
            <div className="p-4 rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2">
              <div className="font-bold text-purple-800 dark:text-purple-300 flex items-center gap-1.5 text-xs">
                <span>! Ideas Sparked</span>
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                <li>• Instant auto-promotion from waitlist when someone cancels</li>
                <li>• Venue maintenance blackouts for campus estate management</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Phase 5: Live Test Input Form */
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 max-w-xl">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Log Real User Research / Usability Test Session
            </h3>
            <p className="text-slate-500 text-[11px]">
              Record genuine feedback directly to the persistent SQLite database for the project portfolio
            </p>
          </div>

          {saveSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300">
              Testing session logged to database successfully!
            </div>
          )}

          <form onSubmit={handleAddRecord} className="space-y-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Session Title</label>
              <input
                type="text"
                placeholder="e.g. Student Usability Test #06: Mobile Ticket Verification"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="testing_record">User Testing Record</option>
                  <option value="feedback_matrix">Feedback Capture Matrix</option>
                  <option value="research_interview">Interview Log</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Participant Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="student">Student</option>
                  <option value="organiser">Club Organiser</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Feedback / Notes (or JSON)</label>
              <textarea
                rows={4}
                placeholder="What tasks did the participant attempt? What issues or positive feedback were noted?"
                value={newDataText}
                onChange={(e) => setNewDataText(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800"
                required
              />
            </div>

            <Button type="submit" size="sm" loading={saveLoading}>
              Save Research Record
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
