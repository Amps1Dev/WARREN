'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  GraduationCap, LogOut, Search, Zap, Loader2,
  ChevronRight, Users, BookOpen, ShieldCheck, ArrowLeft
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { RiskBadge } from '@/components/RiskBadge';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AnyStudent {
  id: string;
  name: string;
  student_id: string;
  email?: string;
  course: string;
  year_of_study: number;
  gpa: number;
  attendance_percent: number;
  assignments_submitted: number;
  assignments_total: number;
  participation_score: number;
  socioeconomic_flag: boolean;
  created_at: string;
  latest_prediction?: {
    id: string;
    risk_level: 'High' | 'Medium' | 'Low';
    explanation: string;
    contributing_factors: string[];
    created_at: string;
  };
}

type Tab = 'preset' | 'mine';

// ── Page ──────────────────────────────────────────────────────────────────────

export default function StudentsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('preset');

  const [presetStudents, setPresetStudents] = useState<AnyStudent[]>([]);
  const [myStudents, setMyStudents] = useState<AnyStudent[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');

  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [analyzeErrors, setAnalyzeErrors] = useState<Record<string, string>>({});

  // ── Load data ──────────────────────────────────────────────
  const attachPredictions = useCallback(async (rows: AnyStudent[]): Promise<AnyStudent[]> => {
    return Promise.all(rows.map(async (s) => {
      const { data } = await supabase
        .from('predictions')
        .select('*')
        .eq('student_id', s.id)
        .order('created_at', { ascending: false })
        .limit(1);
      return { ...s, latest_prediction: data?.[0] };
    }));
  }, []);

  const loadAll = useCallback(async (uid: string) => {
    setLoading(true);

    const [{ data: preset }, { data: mine }] = await Promise.all([
      supabase.from('preset_students').select('*').order('name'),
      supabase.from('students').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
    ]);

    const [withP, withM] = await Promise.all([
      attachPredictions((preset ?? []) as AnyStudent[]),
      attachPredictions((mine   ?? []) as AnyStudent[]),
    ]);

    setPresetStudents(withP);
    setMyStudents(withM);
    setLoading(false);
  }, [attachPredictions]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.push('/login'); return; }
      setUserId(session.user.id);
      setUserEmail(session.user.email ?? '');
      loadAll(session.user.id);
    });
  }, [router, loadAll]);

  // ── Analyze ────────────────────────────────────────────────
  async function handleAnalyze(student: AnyStudent, isPreset: boolean) {
    setAnalyzingIds(prev => new Set(prev).add(student.id));
    setAnalyzeErrors(prev => { const n = { ...prev }; delete n[student.id]; return n; });

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

      const update = (list: AnyStudent[]) =>
        list.map(s => s.id === student.id ? { ...s, latest_prediction: data } : s);

      if (isPreset) setPresetStudents(update);
      else setMyStudents(update);
    } catch (err: unknown) {
      setAnalyzeErrors(prev => ({
        ...prev,
        [student.id]: err instanceof Error ? err.message : 'Failed',
      }));
    } finally {
      setAnalyzingIds(prev => { const n = new Set(prev); n.delete(student.id); return n; });
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  // ── Derived data ───────────────────────────────────────────
  const activeList = activeTab === 'preset' ? presetStudents : myStudents;
  const isPresetTab = activeTab === 'preset';

  const courses = [...new Set(activeList.map(s => s.course))].sort();

  const filtered = activeList.filter(s => {
    const q = search.toLowerCase();
    const matchSearch =
      s.name.toLowerCase().includes(q) ||
      s.course.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q);
    const matchCourse = !courseFilter || s.course === courseFilter;
    const matchRisk =
      !riskFilter ||
      (riskFilter === 'none' ? !s.latest_prediction : s.latest_prediction?.risk_level === riskFilter);
    return matchSearch && matchCourse && matchRisk;
  });

  const stats = {
    total: activeList.length,
    analyzed: activeList.filter(s => s.latest_prediction).length,
    high: activeList.filter(s => s.latest_prediction?.risk_level === 'High').length,
    low:  activeList.filter(s => s.latest_prediction?.risk_level === 'Low').length,
  };

  // ── Render ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> Dashboard
            </Link>
            <div className="w-px h-4 bg-slate-700" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <span className="font-semibold text-white">Students</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-400 text-sm hidden sm:block">{userEmail}</span>
            <button onClick={handleSignOut} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Page heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Student Lists</h1>
          <p className="text-slate-400 text-sm mt-1">Analyze dropout risk across preset and your own student cohorts</p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 p-1 bg-slate-800/60 border border-slate-700/60 rounded-xl w-fit mb-6">
          <TabButton
            active={activeTab === 'preset'}
            onClick={() => { setActiveTab('preset'); setSearch(''); setCourseFilter(''); setRiskFilter(''); }}
            icon={<ShieldCheck className="w-4 h-4" />}
            label="Preset Students"
            count={presetStudents.length}
          />
          <TabButton
            active={activeTab === 'mine'}
            onClick={() => { setActiveTab('mine'); setSearch(''); setCourseFilter(''); setRiskFilter(''); }}
            icon={<Users className="w-4 h-4" />}
            label="My Students"
            count={myStudents.length}
          />
        </div>

        {/* Mini stat strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total',    value: stats.total,    color: 'text-blue-400' },
            { label: 'Analyzed', value: stats.analyzed, color: 'text-indigo-400' },
            { label: 'High Risk',value: stats.high,     color: 'text-red-400' },
            { label: 'Low Risk', value: stats.low,      color: 'text-emerald-400' },
          ].map(s => (
            <div key={s.label} className="bg-slate-800/60 border border-slate-700/60 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-slate-400 text-xs">{s.label}</span>
              <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, course, ID…"
              className="pl-9 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500/60 w-60"
            />
          </div>
          {/* Course filter */}
          <select
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            className="px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-blue-500/60"
          >
            <option value="">All Courses</option>
            {courses.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {/* Risk filter */}
          <select
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value)}
            className="px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-blue-500/60"
          >
            <option value="">All Risk Levels</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
            <option value="none">Not Analyzed</option>
          </select>
          {(search || courseFilter || riskFilter) && (
            <button
              onClick={() => { setSearch(''); setCourseFilter(''); setRiskFilter(''); }}
              className="px-3 py-2 text-xs text-slate-400 hover:text-white border border-slate-700/60 rounded-xl hover:border-slate-500 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Description banner for preset tab */}
        {isPresetTab && (
          <div className="mb-5 flex items-start gap-3 bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3">
            <BookOpen className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
            <p className="text-blue-300 text-sm">
              These 30 students are pre-loaded into the system for demonstration and testing.
              They cover a range of risk profiles across different courses and year groups.
              Click <strong>Analyze</strong> on any student to run an AI dropout risk assessment.
            </p>
          </div>
        )}

        {/* Table */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-20 text-center">
              <GraduationCap className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">
                {activeList.length === 0
                  ? isPresetTab
                    ? 'Preset students not loaded — run the SQL seed in your Supabase editor.'
                    : 'No students yet. Go to the Dashboard and add one.'
                  : 'No students match your filters.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/60">
                    {['Student', 'Course', 'Year', 'GPA', 'Attendance', 'Assignments', 'Participation', 'Risk', 'Actions'].map(h => (
                      <th key={h} className="px-4 py-3.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap first:pl-6 last:pr-6">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/40">
                  {filtered.map(student => {
                    const isAnalyzing = analyzingIds.has(student.id);
                    const err = analyzeErrors[student.id];
                    const hasPred = !!student.latest_prediction;
                    const pct = student.assignments_total > 0
                      ? Math.round((student.assignments_submitted / student.assignments_total) * 100)
                      : 0;

                    return (
                      <tr key={student.id} className="hover:bg-slate-700/20 transition-colors group">
                        {/* Student */}
                        <td className="pl-6 pr-4 py-4">
                          <p className="text-white text-sm font-medium">{student.name}</p>
                          <p className="text-slate-500 text-xs">{student.student_id}</p>
                        </td>
                        {/* Course */}
                        <td className="px-4 py-4 text-slate-300 text-sm whitespace-nowrap">{student.course}</td>
                        {/* Year */}
                        <td className="px-4 py-4 text-slate-400 text-sm">Yr {student.year_of_study}</td>
                        {/* GPA */}
                        <td className="px-4 py-4">
                          <span className={`text-sm font-semibold ${student.gpa >= 3.0 ? 'text-emerald-400' : student.gpa >= 2.0 ? 'text-amber-400' : 'text-red-400'}`}>
                            {student.gpa.toFixed(2)}
                          </span>
                        </td>
                        {/* Attendance */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-14 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${student.attendance_percent >= 80 ? 'bg-emerald-500' : student.attendance_percent >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                                style={{ width: `${student.attendance_percent}%` }}
                              />
                            </div>
                            <span className={`text-xs font-medium ${student.attendance_percent >= 80 ? 'text-emerald-400' : student.attendance_percent >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
                              {student.attendance_percent.toFixed(0)}%
                            </span>
                          </div>
                        </td>
                        {/* Assignments */}
                        <td className="px-4 py-4">
                          <span className="text-slate-300 text-sm">{student.assignments_submitted}/{student.assignments_total}</span>
                          <span className="text-slate-500 text-xs ml-1">({pct}%)</span>
                        </td>
                        {/* Participation */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1">
                            {[...Array(10)].map((_, i) => (
                              <div key={i} className={`w-1.5 h-1.5 rounded-full ${i < student.participation_score ? 'bg-blue-400' : 'bg-slate-700'}`} />
                            ))}
                            <span className="text-slate-400 text-xs ml-1">{student.participation_score}/10</span>
                          </div>
                        </td>
                        {/* Risk */}
                        <td className="px-4 py-4">
                          {hasPred ? (
                            <RiskBadge level={student.latest_prediction!.risk_level} />
                          ) : (
                            <span className="text-slate-600 text-xs italic">—</span>
                          )}
                        </td>
                        {/* Actions */}
                        <td className="pl-4 pr-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleAnalyze(student, isPresetTab)}
                              disabled={isAnalyzing}
                              className={`
                                inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap
                                ${isAnalyzing ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                  : err ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                                  : hasPred ? 'bg-slate-700/80 text-slate-300 border border-slate-600/60 hover:bg-slate-600/80'
                                  : 'bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30'
                                }
                              `}
                              title={err || undefined}
                            >
                              {isAnalyzing
                                ? <><Loader2 className="w-3 h-3 animate-spin" /> Analyzing…</>
                                : err ? <><Zap className="w-3 h-3" /> Retry</>
                                : hasPred ? <><Zap className="w-3 h-3" /> Re-analyze</>
                                : <><Zap className="w-3 h-3" /> Analyze</>
                              }
                            </button>
                            <Link
                              href={`/students/${student.id}`}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-300 text-xs font-medium transition-colors"
                            >
                              View <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                          {err && (
                            <p className="text-red-400 text-xs mt-1 max-w-[180px] leading-tight truncate" title={err}>{err}</p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Footer count */}
              <div className="px-6 py-3 border-t border-slate-700/40 flex items-center justify-between">
                <p className="text-slate-500 text-xs">
                  Showing {filtered.length} of {activeList.length} students
                </p>
                {activeList.filter(s => !s.latest_prediction).length > 0 && (
                  <button
                    onClick={() => {
                      const unanalyzed = filtered.filter(s => !s.latest_prediction && !analyzingIds.has(s.id));
                      unanalyzed.forEach(s => handleAnalyze(s, isPresetTab));
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" />
                    Analyze all unanalyzed ({filtered.filter(s => !s.latest_prediction).length})
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TabButton({ active, onClick, icon, label, count }: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
        ${active
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
          : 'text-slate-400 hover:text-white hover:bg-slate-700/60'}
      `}
    >
      {icon}
      {label}
      <span className={`text-xs px-1.5 py-0.5 rounded-md ${active ? 'bg-blue-500/40 text-blue-100' : 'bg-slate-700 text-slate-400'}`}>
        {count}
      </span>
    </button>
  );
}
