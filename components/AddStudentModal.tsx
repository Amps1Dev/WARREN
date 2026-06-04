'use client';

import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { supabase, Student } from '@/lib/supabase';

type Props = {
  userId: string;
  onClose: () => void;
  onAdded: (student: Student) => void;
};

const defaultForm = {
  name: '',
  student_id: '',
  email: '',
  course: '',
  year_of_study: '1',
  gpa: '',
  attendance_percent: '',
  assignments_submitted: '',
  assignments_total: '',
  participation_score: '',
  socioeconomic_flag: false,
};

export function AddStudentModal({ userId, onClose, onAdded }: Props) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: string, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = {
      user_id: userId,
      name: form.name,
      student_id: form.student_id,
      email: form.email,
      course: form.course,
      year_of_study: parseInt(form.year_of_study),
      gpa: parseFloat(form.gpa),
      attendance_percent: parseFloat(form.attendance_percent),
      assignments_submitted: parseInt(form.assignments_submitted),
      assignments_total: parseInt(form.assignments_total),
      participation_score: parseInt(form.participation_score),
      socioeconomic_flag: form.socioeconomic_flag,
    };

    const { data, error } = await supabase
      .from('students')
      .insert(payload)
      .select()
      .single();

    if (error) {
      setError(error.message);
    } else {
      onAdded(data as Student);
      onClose();
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">Add New Student</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input value={form.name} onChange={e => set('name', e.target.value)} required
                className={inputCls} placeholder="Jane Smith" />
            </Field>
            <Field label="Student ID" required>
              <input value={form.student_id} onChange={e => set('student_id', e.target.value)} required
                className={inputCls} placeholder="STU-0001" />
            </Field>
            <Field label="Email" required>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} required
                className={inputCls} placeholder="jane@uni.edu" />
            </Field>
            <Field label="Course" required>
              <input value={form.course} onChange={e => set('course', e.target.value)} required
                className={inputCls} placeholder="Computer Science" />
            </Field>
            <Field label="Year of Study" required>
              <select value={form.year_of_study} onChange={e => set('year_of_study', e.target.value)}
                className={inputCls}>
                {[1, 2, 3, 4, 5].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </Field>
            <Field label="GPA (0–4)" required>
              <input type="number" min="0" max="4" step="0.01" value={form.gpa}
                onChange={e => set('gpa', e.target.value)} required
                className={inputCls} placeholder="3.50" />
            </Field>
            <Field label="Attendance (%)" required>
              <input type="number" min="0" max="100" step="0.1" value={form.attendance_percent}
                onChange={e => set('attendance_percent', e.target.value)} required
                className={inputCls} placeholder="85" />
            </Field>
            <Field label="Participation Score (0–100)" required>
              <input type="number" min="0" max="100" value={form.participation_score}
                onChange={e => set('participation_score', e.target.value)} required
                className={inputCls} placeholder="70" />
            </Field>
            <Field label="Assignments Submitted" required>
              <input type="number" min="0" value={form.assignments_submitted}
                onChange={e => set('assignments_submitted', e.target.value)} required
                className={inputCls} placeholder="8" />
            </Field>
            <Field label="Assignments Total" required>
              <input type="number" min="0" value={form.assignments_total}
                onChange={e => set('assignments_total', e.target.value)} required
                className={inputCls} placeholder="10" />
            </Field>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => set('socioeconomic_flag', !form.socioeconomic_flag)}
              className={`w-10 h-6 rounded-full transition-colors relative ${form.socioeconomic_flag ? 'bg-blue-600' : 'bg-slate-600'}`}
            >
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${form.socioeconomic_flag ? 'left-5' : 'left-1'}`} />
            </button>
            <span className="text-sm text-slate-300">Socioeconomic risk flag</span>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-slate-600 text-slate-300 hover:bg-slate-700 rounded-xl text-sm font-medium transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Add Student
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">
        {label}{required && <span className="text-red-400 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = 'w-full px-3 py-2.5 bg-slate-700/50 border border-slate-600/60 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/40 transition-colors';
