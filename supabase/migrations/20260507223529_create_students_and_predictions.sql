/*
  # Create students and predictions tables

  ## Tables
  
  ### students
  - Core student profile data including academic metrics
  - Fields: name, student_id, email, course, year_of_study, gpa, attendance_percent,
    assignments_submitted, assignments_total, participation_score, socioeconomic_flag
  - Linked to auth.users via user_id so each user owns their students

  ### predictions
  - AI-generated dropout risk predictions for students
  - Fields: risk_level (High/Medium/Low), explanation, contributing_factors (array)
  - Foreign key to students.id

  ## Security
  - RLS enabled on both tables
  - Authenticated users can only read/insert/update/delete their own records
*/

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  student_id text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  course text NOT NULL DEFAULT '',
  year_of_study int NOT NULL DEFAULT 1,
  gpa float NOT NULL DEFAULT 0,
  attendance_percent float NOT NULL DEFAULT 0,
  assignments_submitted int NOT NULL DEFAULT 0,
  assignments_total int NOT NULL DEFAULT 0,
  participation_score int NOT NULL DEFAULT 0,
  socioeconomic_flag boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  risk_level text NOT NULL DEFAULT 'Low',
  explanation text NOT NULL DEFAULT '',
  contributing_factors text[] NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;

-- Students policies
CREATE POLICY "Users can select own students"
  ON students FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own students"
  ON students FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own students"
  ON students FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own students"
  ON students FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Predictions policies (access via student ownership)
CREATE POLICY "Users can select predictions for own students"
  ON predictions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = predictions.student_id
      AND students.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert predictions for own students"
  ON predictions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = predictions.student_id
      AND students.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update predictions for own students"
  ON predictions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = predictions.student_id
      AND students.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = predictions.student_id
      AND students.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete predictions for own students"
  ON predictions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM students
      WHERE students.id = predictions.student_id
      AND students.user_id = auth.uid()
    )
  );

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_student_id ON predictions(student_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON predictions(created_at DESC);
