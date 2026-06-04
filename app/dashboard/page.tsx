'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import {
  GraduationCap, Users, AlertTriangle, TrendingUp, BookOpen,
  LogOut, Plus, BarChart2, Search, ChevronRight, Loader2
} from 'lucide-react';
import { supabase, Student, Prediction } from '@/lib/supabase';
import { RiskBadge } from '@/components/RiskBadge';
import { AddStudentModal } from '@/components/AddStudentModal';

type StudentWithPrediction = Student & { latest_prediction?: Prediction };

export default function DashboardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentWithPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [search, setSearch] = useState('');
  const [userEmail, setUserEmail] = useState('');

  const loadData = useCallback(async (uid: string) => {
    const { data: studentsData } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });

    if (!studentsData) { setLoading(false); return; }

    // Load latest prediction for each student
    const withPredictions = await Promise.all(
      studentsData.map(async (s) => {
        const { data: preds } = await supabase
          .from('predictions')
          .select('*')
          .eq('student_id', s.id)
          .order('created_at', { ascending: false })
          .limit(1);
        return { ...s, latest_prediction: preds?.[0] } as StudentWithPrediction;
      })
    );

    setStudents(withPredictions);
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/login');
        return;
      }
      setUserId(session.user.id);
      setUserEmail(session.user.email ?? '');
      loadData(session.user.id);
    });
  }, [router, loadData]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.course.toLowerCase().includes(search.toLowerCase()) ||
    s.student_id.toLowerCase().includes(search.toLowerCase())
  );

  const highRisk = students.filter(s => s.latest_prediction?.risk_level === 'High').length;
  const medRisk = students.filter(s => s.latest_prediction?.risk_level === 'Medium').length;
  const avgGpa = students.length
    ? (students.reduce((sum, s) => sum + s.gpa, 0) / students.length).toFixed(2)
    : '—';

  const chartData = [
    { name: 'High', count: highRisk, color: '#ef4444' },
    { name: 'Medium', count: medRisk, color: '#f59e0b' },
    { name: 'Low', count: students.filter(s => s.latest_prediction?.risk_level === 'Low').length, color: '#10b981' },
    { name: 'No Analysis', count: students.filter(s => !s.latest_prediction).length, color: '#6b7280' },
  ];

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
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-blue-400" />
            </div>
            <span className="font-semibold text-white text-lg">Dropout Risk</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-400 text-sm hidden sm:block">{userEmail}</span>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page title */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Monitor student dropout risk across your cohort</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<Users className="w-5 h-5 text-blue-400" />}
            label="Total Students"
            value={students.length}
            bg="bg-blue-500/10 border-blue-500/20"
          />
          <StatCard
            icon={<AlertTriangle className="w-5 h-5 text-red-400" />}
            label="High Risk"
            value={highRisk}
            bg="bg-red-500/10 border-red-500/20"
          />
          <StatCard
            icon={<TrendingUp className="w-5 h-5 text-amber-400" />}
            label="Medium Risk"
            value={medRisk}
            bg="bg-amber-500/10 border-amber-500/20"
          />
          <StatCard
            icon={<BookOpen className="w-5 h-5 text-emerald-400" />}
            label="Average GPA"
            value={avgGpa}
            bg="bg-emerald-500/10 border-emerald-500/20"
          />
        </div>

        {/* Chart + actions row */}
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <BarChart2 className="w-4 h-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-300">Risk Distribution</h2>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f1f5f9' }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick stats */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-slate-300 mb-4">At-Risk Summary</h2>
            <div className="space-y-3">
              {[
                { label: 'High Risk Students', count: highRisk, color: 'text-red-400', bar: 'bg-red-500' },
                { label: 'Medium Risk Students', count: medRisk, color: 'text-amber-400', bar: 'bg-amber-500' },
                { label: 'Low Risk Students', count: students.filter(s => s.latest_prediction?.risk_level === 'Low').length, color: 'text-emerald-400', bar: 'bg-emerald-500' },
                { label: 'Not Yet Analyzed', count: students.filter(s => !s.latest_prediction).length, color: 'text-slate-400', bar: 'bg-slate-500' },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-400">{item.label}</span>
                    <span className={`font-semibold ${item.color}`}>{item.count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.bar} rounded-full transition-all`}
                      style={{ width: students.length ? `${(item.count / students.length) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Students table */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 border-b border-slate-700/60">
            <h2 className="text-base font-semibold text-white">Students</h2>
            <div className="flex gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search students..."
                  className="pl-9 pr-4 py-2 bg-slate-700/50 border border-slate-600/60 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500/60 w-56"
                />
              </div>
              {userId && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Student
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <GraduationCap className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">
                {students.length === 0 ? 'No students yet. Add your first student.' : 'No matching students found.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/60">
                    {['Name', 'Course', 'Year', 'GPA', 'Attendance', 'Risk Level', 'Actions'].map(h => (
                      <th key={h} className="px-6 py-3.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/40">
                  {filtered.map(student => (
                    <tr key={student.id} className="hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-white font-medium text-sm">{student.name}</p>
                          <p className="text-slate-500 text-xs">{student.student_id}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-300 text-sm">{student.course}</td>
                      <td className="px-6 py-4 text-slate-300 text-sm">Year {student.year_of_study}</td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-semibold ${student.gpa >= 3.0 ? 'text-emerald-400' : student.gpa >= 2.0 ? 'text-amber-400' : 'text-red-400'}`}>
                          {student.gpa.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-medium ${student.attendance_percent >= 80 ? 'text-emerald-400' : student.attendance_percent >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
                          {student.attendance_percent.toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {student.latest_prediction ? (
                          <RiskBadge level={student.latest_prediction.risk_level as 'High' | 'Medium' | 'Low'} />
                        ) : (
                          <span className="text-slate-500 text-xs">Not analyzed</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/students/${student.id}`}
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors"
                        >
                          View <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {showAddModal && userId && (
        <AddStudentModal
          userId={userId}
          onClose={() => setShowAddModal(false)}
          onAdded={student => setStudents(prev => [{ ...student }, ...prev])}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, bg }: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  bg: string;
}) {
  return (
    <div className={`rounded-2xl border p-5 ${bg} bg-slate-800/60`}>
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${bg}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-slate-400 text-sm mt-0.5">{label}</p>
    </div>
  );
}
