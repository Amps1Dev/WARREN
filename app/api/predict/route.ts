import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const student = await req.json();

    if (!student || !student.id) {
      return NextResponse.json({ error: "Invalid student data" }, { status: 400 });
    }

    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not set" }, { status: 500 });
    }

    const prompt = `You are an AI dropout risk predictor for university students. Analyze the student below and respond ONLY with a valid JSON object — no markdown, no extra text, just raw JSON.

Required keys:
- "risk_level": exactly one of "High", "Medium", or "Low"
- "explanation": 2 sentences explaining the risk
- "contributing_factors": array of 2 to 4 short strings naming the main risk factors

Student data:
- Name: ${student.name}
- Course: ${student.course}, Year ${student.year_of_study}
- GPA: ${student.gpa ?? "unknown"} (scale 0–4)
- Attendance: ${student.attendance_percent ?? "unknown"}%
- Assignments submitted: ${student.assignments_submitted} of ${student.assignments_total}
- Participation score: ${student.participation_score}/10
- Socioeconomic risk flag: ${student.socioeconomic_flag}

Respond with JSON only.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.3,
        max_tokens: 512,
        messages: [
          {
            role: "system",
            content: "You are a dropout risk prediction model. Always respond with valid raw JSON only. No markdown fences, no explanation outside the JSON object.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error("Groq API error:", errText);
      return NextResponse.json({ error: "Groq request failed", detail: errText }, { status: 500 });
    }

    const groqData = await groqRes.json();
    const rawText = groqData.choices?.[0]?.message?.content ?? "";
    const clean = rawText.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch {
      console.error("Failed to parse Groq response:", rawText);
      return NextResponse.json({ error: "Invalid JSON from Groq", raw: rawText }, { status: 500 });
    }

    // Save prediction to Supabase
    const { error: dbError } = await supabase.from("predictions").insert({
      student_id: student.id,
      risk_level: parsed.risk_level,
      explanation: parsed.explanation,
      contributing_factors: parsed.contributing_factors,
    });

    if (dbError) {
      console.error("Supabase insert error:", dbError.message);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json(parsed);
  } catch (e: any) {
    console.error("Predict route error:", e);
    return NextResponse.json({ error: e.message ?? "Prediction failed" }, { status: 500 });
  }
}