import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Student = {
  id: string;
  user_id: string;
  name: string;
  student_id: string;
  email: string;
  course: string;
  year_of_study: number;
  gpa: number;
  attendance_percent: number;
  assignments_submitted: number;
  assignments_total: number;
  participation_score: number;
  socioeconomic_flag: boolean;
  created_at: string;
};

export type Prediction = {
  id: string;
  student_id: string;
  risk_level: 'High' | 'Medium' | 'Low';
  explanation: string;
  contributing_factors: string[];
  created_at: string;
};
