--  WARREN — Seed data + preset_students table
--  Run this entire file in your Supabase SQL Editor
-- ============================================================

-- ── 1. Create the preset_students table ─────────────────────


create table if not exists public.preset_students (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  student_id             text not null unique,
  email                  text,
  course                 text not null,
  year_of_study          int  not null,
  gpa                    float not null,
  attendance_percent     float not null,
  assignments_submitted  int  not null default 0,
  assignments_total      int  not null default 0,
  participation_score    int  not null default 0,
  socioeconomic_flag     boolean not null default false,
  created_at             timestamptz not null default now()
);

alter table public.preset_students enable row level security;
drop policy if exists "preset_students_read" on public.preset_students;
create policy "preset_students_read"
  on public.preset_students for select to authenticated using (true);

-- ── 2. Clear old seed data so re-runs are idempotent ────────
delete from public.preset_students;

-- ── 3. Insert 30 diverse preset students ────────────────────
insert into public.preset_students
  (name, student_id, email, course, year_of_study, gpa, attendance_percent,
   assignments_submitted, assignments_total, participation_score, socioeconomic_flag)
values
-- HIGH RISK
  ('Chanda Mwila',       'ZU-2024-001', 'c.mwila@uni.zm',      'Computer Science',          1, 1.20, 38.0,  4, 12, 2, true),
  ('Bwalya Tembo',       'ZU-2024-002', 'b.tembo@uni.zm',      'Civil Engineering',         2, 1.45, 42.0,  5, 14, 3, true),
  ('Mutale Kabwe',       'ZU-2024-003', 'm.kabwe@uni.zm',      'Business Administration',   1, 1.60, 31.0,  3, 12, 1, true),
  ('Namukolo Zulu',      'ZU-2024-004', 'n.zulu@uni.zm',       'Nursing',                   2, 1.30, 45.0,  6, 15, 2, true),
  ('Kelvin Phiri',       'ZU-2024-005', 'k.phiri@uni.zm',      'Economics',                 1, 1.75, 40.0,  4, 13, 3, false),
  ('Sondashi Mbewe',     'ZU-2024-006', 's.mbewe@uni.zm',      'Electrical Engineering',    3, 1.50, 35.0,  7, 16, 2, true),
  ('Lubemba Nkonde',     'ZU-2024-007', 'l.nkonde@uni.zm',     'Computer Science',          1, 1.10, 28.0,  2, 12, 1, true),
-- MEDIUM RISK
  ('Mapalo Banda',       'ZU-2024-008', 'ma.banda@uni.zm',     'Computer Science',          2, 2.10, 62.0, 10, 14, 5, false),
  ('Chilufya Musonda',   'ZU-2024-009', 'c.musonda@uni.zm',    'Mechanical Engineering',    2, 2.35, 58.0,  9, 14, 4, true),
  ('Kapambwe Lungu',     'ZU-2024-010', 'k.lungu@uni.zm',      'Pharmacy',                  3, 2.20, 65.0, 11, 15, 5, false),
  ('Mwansa Chisanga',    'ZU-2024-011', 'mw.chisanga@uni.zm',  'Law',                       2, 2.50, 60.0, 10, 14, 6, true),
  ('Thandeka Daka',      'ZU-2024-012', 't.daka@uni.zm',       'Accounting',                3, 2.40, 55.0,  9, 15, 4, false),
  ('Katongo Mumba',      'ZU-2024-013', 'ka.mumba@uni.zm',     'Information Technology',    2, 2.25, 63.0, 10, 14, 5, true),
  ('Fridah Siame',       'ZU-2024-014', 'f.siame@uni.zm',      'Public Health',             1, 2.60, 70.0, 11, 14, 6, false),
  ('Chisomo Phiri',      'ZU-2024-015', 'ch.phiri@uni.zm',     'Architecture',              4, 2.30, 57.0,  8, 14, 4, true),
  ('Mwelwa Chileshe',    'ZU-2024-016', 'mw.chileshe@uni.zm',  'Business Administration',   2, 2.45, 68.0, 10, 13, 5, false),
-- LOW RISK
  ('Mutinta Haambote',   'ZU-2024-017', 'mu.haambote@uni.zm',  'Computer Science',          3, 3.60, 91.0, 14, 14, 9, false),
  ('Lubuto Ngosa',       'ZU-2024-018', 'l.ngosa@uni.zm',      'Medicine',                  4, 3.75, 95.0, 15, 15, 9, false),
  ('Chipo Zulu',         'ZU-2024-019', 'ch.zulu@uni.zm',      'Civil Engineering',         3, 3.45, 88.0, 13, 14, 8, false),
  ('Kaunda Mulenga',     'ZU-2024-020', 'ka.mulenga@uni.zm',   'Law',                       4, 3.80, 93.0, 14, 14, 9, false),
  ('Tendai Mwale',       'ZU-2024-021', 'te.mwale@uni.zm',     'Electrical Engineering',    3, 3.55, 90.0, 13, 14, 8, false),
  ('Nalishebo Nkana',    'ZU-2024-022', 'na.nkana@uni.zm',     'Pharmacy',                  2, 3.40, 87.0, 12, 14, 8, false),
  ('Bubala Chipeta',     'ZU-2024-023', 'b.chipeta@uni.zm',    'Accounting',                4, 3.70, 92.0, 14, 14, 9, false),
-- BORDERLINE / MIXED
  ('Monde Sikazwe',      'ZU-2024-024', 'mo.sikazwe@uni.zm',   'Information Technology',    2, 2.90, 75.0, 11, 14, 7, true),
  ('Yande Nkumbula',     'ZU-2024-025', 'y.nkumbula@uni.zm',   'Medicine',                  1, 2.80, 72.0, 10, 14, 6, false),
  ('Chanda Kafwanka',    'ZU-2024-026', 'ch.kafwanka@uni.zm',  'Computer Science',          3, 3.10, 80.0, 12, 14, 7, true),
  ('Bupe Mwanza',        'ZU-2024-027', 'bu.mwanza@uni.zm',    'Business Administration',   4, 1.95, 52.0,  8, 14, 4, true),
  ('Kasonde Musukwa',    'ZU-2024-028', 'ka.musukwa@uni.zm',   'Nursing',                   3, 3.20, 83.0, 12, 14, 8, false),
  ('Mwaka Siame',        'ZU-2024-029', 'mw.siame@uni.zm',     'Architecture',              2, 2.70, 74.0, 10, 14, 6, true),
  ('Luyando Chibuye',    'ZU-2024-030', 'lu.chibuye@uni.zm',   'Mechanical Engineering',    1, 3.30, 85.0, 12, 14, 7, false);

-- ── 4. Verify ────────────────────────────────────────────────
select name, course, gpa, attendance_percent,
  case
    when gpa < 1.8 or attendance_percent < 50 then 'Likely HIGH'
    when gpa < 2.7 or attendance_percent < 70  then 'Likely MEDIUM'
    else 'Likely LOW'
  end as expected_risk
from public.preset_students order by gpa asc;
