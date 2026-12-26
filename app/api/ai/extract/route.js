import { NextResponse } from "next/server";
import {
  APPLICATION_STATUSES,
  ROUND_MODES,
  ROUND_RESULTS,
  ROUND_STATUSES,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/pdf",
]);

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const ROUND_ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: {
      type: "STRING",
      description:
        "Clear name of this individual hiring round (e.g., MCQ Test (Aptitude & Technical), Programming Test, Group Discussion & Personal Interview)",
    },
    roundDate: {
      type: "STRING",
      description: "Date of this round in YYYY-MM-DD format if clearly stated, else empty string",
    },
    roundTime: {
      type: "STRING",
      description: "Start time of this round in 24-hour HH:MM format if clearly stated, else empty string",
    },
    mode: {
      type: "STRING",
      enum: ROUND_MODES,
      description: "Online, In-Person (for On-Campus / lab / venue), Hybrid, or Not Set",
    },
    meetingLink: {
      type: "STRING",
      description: "Meeting/assessment URL, or physical venue/campus location if in-person",
    },
    instructions: {
      type: "STRING",
      description: "Duration, round-specific eligibility, shortlist criteria, or instructions",
    },
    status: {
      type: "STRING",
      nullable: true,
      enum: ROUND_STATUSES,
      description: "Use Scheduled if concrete date/time exists, Email Received if invite/upcoming, Not Started if later round, or null",
    },
    result: {
      type: "STRING",
      nullable: true,
      enum: ROUND_RESULTS,
      description: "Result if explicitly stated (e.g., Cleared, Not Cleared), else null",
    },
  },
  required: [
    "name",
    "roundDate",
    "roundTime",
    "mode",
    "meetingLink",
    "instructions",
    "status",
    "result",
  ],
};

const EXTRACTION_SCHEMA = {
  type: "OBJECT",
  properties: {
    companyName: {
      type: "STRING",
      description: "Company name mentioned in the email or job description",
    },
    jobRole: {
      type: "STRING",
      description: "Job role or position title (include specialization if concise)",
    },
    package: {
      type: "STRING",
      description:
        "CTC, salary package, or stipend relevant to a BE/BTech candidate (e.g., '5.00 LPA* (incl. INR 80,000 joining bonus)' or '₹50k/mo'). Ignore non-BTech tiers like MCA/ME/MTech/MSc. Empty string if not mentioned.",
    },
    jobDescription: {
      type: "STRING",
      description:
        "Concise role overview, specializations, target batch, and main drive details if present",
    },
    additionalInfo: {
      type: "STRING",
      description:
        "Eligibility criteria (branches, min %, skills), joining bonus breakdown, venue notes, deadlines, or important warnings (e.g., disqualification rules)",
    },
    applicationStatus: {
      type: "STRING",
      nullable: true,
      enum: APPLICATION_STATUSES,
      description: "Suggested overall application status if implied, else null",
    },
    rounds: {
      type: "ARRAY",
      description:
        "Every distinct hiring/selection round mentioned, in order. NEVER merge multiple rounds into one item.",
      items: ROUND_ITEM_SCHEMA,
    },
    summaryNote: {
      type: "STRING",
      description: "One-sentence summary of what the email or notice communicates",
    },
  },
  required: [
    "companyName",
    "jobRole",
    "package",
    "jobDescription",
    "additionalInfo",
    "applicationStatus",
    "rounds",
    "summaryNote",
  ],
};

const SYSTEM_PROMPT = `You extract structured campus placement information for a BE / BTech candidate from a placement email, recruitment drive notice, job description, screenshot, or PDF.

Rules:
- Candidate profile: BE / BTech student. Whenever compensation, eligibility, criteria, or rounds list separate sections by degree (e.g. BE/BTech vs MCA/ME/MTech/MSc/MBA), ONLY extract the BE / BTech details and ignore other degrees. If a document does not split by degree, extract normally.
- Only extract facts clearly present in the provided content. Do NOT invent dates, times, links, salaries, or results.
- Return "" for text fields not found, and null for optional status/result enum fields not clearly implied.
- ALWAYS extract the BE/BTech CTC / package / stipend into "package" whenever mentioned (e.g. "5.00 LPA* (Includes Joining Bonus of INR 80,000)"). Copy Indian currency numbers carefully (e.g. 1,00,000 = 1 lakh, not 1,000,000).
- Put BE/BTech eligibility criteria (minimum percentage, allowed branches, required skills), joining bonus details, target batch, and warnings (such as anti-cheating / disqualification notes) into "additionalInfo".
- Put the role description, specialization tracks, and general drive overview into "jobDescription".
- CRITICAL FOR ROUNDS: If multiple hiring/selection rounds are listed (e.g., Round 1: MCQ Test, Round 2: Programming Test, Round 3: GD & Personal Interview), extract EACH round as its own separate object inside the "rounds" array in order. NEVER combine multiple rounds into one generic round like "On-Campus Recruitment Drive".
- For each round:
  - Use YYYY-MM-DD for roundDate and 24-hour HH:MM for roundTime only if clearly stated (if "To be decided" / "At a later date", leave empty string "").
  - If a round says "On-Campus" or mentions a college lab/hall, set mode to "In-Person" and put the venue in meetingLink.
  - If a round says "Online", set mode to "Online".
  - Put round duration (e.g. "105 minutes") and round-specific notes (e.g. "For shortlisted CS/IT/AI/DS students only", "At a later date") into instructions.
  - Use status "Scheduled" only if a specific date/time is given; use "Email Received" or "Not Started" otherwise.
- If no specific rounds are mentioned at all, return an empty "rounds" array [].`;

function sanitizeRound(raw) {
  const str = (val) => (typeof val === "string" ? val.trim() : "");
  const dateVal = str(raw?.roundDate);
  const timeVal = str(raw?.roundTime);
  const modeVal = str(raw?.mode);
  const statusVal = str(raw?.status);
  const resultVal = str(raw?.result);

  return {
    name: str(raw?.name),
    roundDate: /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : "",
    roundTime: /^\d{2}:\d{2}$/.test(timeVal) ? timeVal : "",
    mode: ROUND_MODES.includes(modeVal) ? modeVal : "Not Set",
    meetingLink: str(raw?.meetingLink),
    instructions: str(raw?.instructions),
    status: ROUND_STATUSES.includes(statusVal) ? statusVal : "Not Started",
    result: ROUND_RESULTS.includes(resultVal) ? resultVal : "Pending",
  };
}

function sanitizeExtracted(raw) {
  const str = (val) => (typeof val === "string" ? val.trim() : "");
  const appStatus = str(raw?.applicationStatus);
  const rawRounds = Array.isArray(raw?.rounds) ? raw.rounds : [];
  const rounds = rawRounds.map(sanitizeRound).filter((r) => r.name.length > 0);

  return {
    companyName: str(raw?.companyName),
    jobRole: str(raw?.jobRole),
    package: str(raw?.package),
    jobDescription: str(raw?.jobDescription),
    additionalInfo: str(raw?.additionalInfo),
    applicationStatus: APPLICATION_STATUSES.includes(appStatus) ? appStatus : "",
    rounds,
    summaryNote: str(raw?.summaryNote),
  };
}

export async function POST(request) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add your Gemini API key to .env.local and restart the server.",
      },
      { status: 503 }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data payload." },
      { status: 400 }
    );
  }

  const emailTextRaw = formData.get("emailText");
  const emailText = typeof emailTextRaw === "string" ? emailTextRaw.trim() : "";
  const file = formData.get("file");
  const hasFile =
    file &&
    typeof file === "object" &&
    typeof file.arrayBuffer === "function" &&
    file.size > 0;

  if (!emailText && !hasFile) {
    return NextResponse.json(
      {
        error:
          "Provide pasted email text or upload a screenshot/PDF to extract.",
      },
      { status: 400 }
    );
  }

  const parts = [{ text: SYSTEM_PROMPT }];

  if (emailText) {
    parts.push({
      text: `Email / document content:\n${emailText.slice(0, 30000)}`,
    });
  }

  if (hasFile) {
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10 MB limit." },
        { status: 400 }
      );
    }

    const mimeType = (file.type || "").toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Only PNG, JPG, WebP images and PDF files are supported." },
        { status: 400 }
      );
    }

    // Read strictly in memory and discard after the Gemini API call.
    const buffer = Buffer.from(await file.arrayBuffer());
    const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;

    parts.push({
      inline_data: {
        mime_type: normalizedMime,
        data: buffer.toString("base64"),
      },
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent`;

  try {
    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: EXTRACTION_SCHEMA,
        },
      }),
    });

    const geminiData = await geminiRes.json().catch(() => ({}));

    if (!geminiRes.ok) {
      const apiMsg =
        geminiData?.error?.message ||
        `Gemini API returned HTTP ${geminiRes.status}`;
      return NextResponse.json({ error: apiMsg }, { status: 502 });
    }

    const textOutput =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!textOutput) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response. Try clearer text or image.",
        },
        { status: 502 }
      );
    }

    let parsed;
    try {
      parsed = JSON.parse(textOutput);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse structured output from Gemini." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      extracted: sanitizeExtracted(parsed),
      model: GEMINI_MODEL,
      fileProcessedInMemory: Boolean(hasFile),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to contact Gemini API." },
      { status: 502 }
    );
  }
}
