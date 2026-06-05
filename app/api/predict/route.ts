import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    // ── 1. Parse request ──────────────────────────────────────────────────────
    const student = await req.json();
    if (!student || !student.id) {
      return NextResponse.json({ error: "Invalid student data" }, { status: 400 });
    }

    // ── 2. Check env vars ─────────────────────────────────────────────────────
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not set" }, { status: 500 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
        { status: 500 }
      );
    }

    // ── 3. Supabase admin client (bypasses RLS — server-side only) ────────────
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // ── 4. Call Groq ──────────────────────────────────────────────────────────
    const assignmentPct =
      student.assignments_total > 0
        ? ((student.assignments_submitted / student.assignments_total) * 100).toFixed(1)
        : "0.0";

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        max_tokens: 512,
        response_format: { type: "json_object" }, // ← forces clean JSON output
        messages: [
          {
            role: "system",
            content:
              'You are a dropout risk prediction model. Respond ONLY with a valid JSON object with exactly these keys: "risk_level" (one of "High", "Medium", "Low"), "explanation" (2 sentences), "contributing_factors" (array of 2–4 short strings).',
          },
          {
            role: "user",
            content: `Assess dropout risk for this student:
- Name: ${student.name}
- Course: ${student.course}, Year ${student.year_of_study}
- GPA: ${student.gpa ?? "unknown"} / 4.0
- Attendance: ${student.attendance_percent ?? "unknown"}%
- Assignments: ${student.assignments_submitted}/${student.assignments_total} (${assignmentPct}%)
- Participation: ${student.participation_score}/10
- Socioeconomic risk flag: ${student.socioeconomic_flag}`,
          },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error("Groq API error:", errText);
      return NextResponse.json(
        { error: "Groq request failed", detail: errText },
        { status: 502 }
      );
    }

    const groqData = await groqRes.json();
    const rawText: string = groqData.choices?.[0]?.message?.content ?? "";

    if (!rawText) {
      return NextResponse.json({ error: "Groq returned empty response" }, { status: 502 });
    }

    // ── 5. Parse JSON (with fence-stripping fallback) ─────────────────────────
    let parsed: {
      risk_level: "High" | "Medium" | "Low";
      explanation: string;
      contributing_factors: string[];
    };

    try {
      // Strip markdown fences just in case (belt-and-suspenders)
      const fenceMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/);
      const jsonStr = fenceMatch
        ? fenceMatch[1].trim()
        : rawText.slice(rawText.indexOf("{"), rawText.lastIndexOf("}") + 1);

      parsed = JSON.parse(jsonStr || rawText);
    } catch {
      console.error("Failed to parse Groq response:", rawText);
      return NextResponse.json(
        { error: "Groq returned invalid JSON", raw: rawText },
        { status: 502 }
      );
    }

    // Validate shape
    if (!["High", "Medium", "Low"].includes(parsed.risk_level)) {
      return NextResponse.json(
        { error: `Unexpected risk_level: "${parsed.risk_level}"`, raw: rawText },
        { status: 502 }
      );
    }

    // ── 6. Save to Supabase ───────────────────────────────────────────────────
    const { data: savedRow, error: dbError } = await supabase
      .from("predictions")
      .insert({
        student_id: student.id,
        risk_level: parsed.risk_level,
        explanation: parsed.explanation,
        contributing_factors: parsed.contributing_factors, // text[]
      })
      .select()
      .single();

    if (dbError) {
      console.error("Supabase insert error:", dbError.message);
      // Return the prediction anyway so the UI still works,
      // but flag the save failure clearly
      return NextResponse.json(
        { ...parsed, saved: false, db_error: dbError.message },
        { status: 207 }
      );
    }

    // ── 7. Return prediction + DB row metadata ────────────────────────────────
    return NextResponse.json({
      ...parsed,
      id: savedRow.id,
      created_at: savedRow.created_at,
      saved: true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Prediction failed";
    console.error("Predict route error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}