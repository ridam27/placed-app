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

const EXTRACTION_SCHEMA = {
  type: "OBJECT",
  properties: {
    companyName: { type: "STRING", description: "Company name mentioned in the email" },
    jobRole: { type: "STRING", description: "Job role or position title" },
    roundName: {
      type: "STRING",
      description: "Hiring round name (e.g., Online Assessment, Technical Interview, HR Interview)",
    },
    roundDate: {
      type: "STRING",
      description: "Date of the round in YYYY-MM-DD format if clearly stated, else empty string",
    },
    roundTime: {
      type: "STRING",
      description: "Start time of the round in HH:MM 24-hour format if clearly stated, else empty string",
    },
    mode: {
      type: "STRING",
      enum: ROUND_MODES,
      description: "Interview/test mode if mentioned, otherwise Not Set",
    },
    meetingLink: {
      type: "STRING",
      description: "Meeting URL, assessment link, or physical venue/location",
    },
    instructions: {
      type: "STRING",
      description: "Concise key instructions, deadlines, duration, or notes from the email",
    },
    applicationStatus: {
      type: "STRING",
      nullable: true,
      enum: APPLICATION_STATUSES,
      description: "Suggested overall application status if implied, else null",
    },
    roundStatus: {
      type: "STRING",
      nullable: true,
      enum: ROUND_STATUSES,
      description: "Suggested round progress status if implied, else null",
    },
    roundResult: {
      type: "STRING",
      nullable: true,
      enum: ROUND_RESULTS,
      description: "Suggested round result if stated, else null",
    },
    summaryNote: {
      type: "STRING",
      description: "One-sentence summary of what the email is communicating",
    },
  },
  required: [
    "companyName",
    "jobRole",
    "roundName",
    "roundDate",
    "roundTime",
    "mode",
    "meetingLink",
    "instructions",
    "applicationStatus",
    "roundStatus",
    "roundResult",
    "summaryNote",
  ],
};

const SYSTEM_PROMPT = `You extract structured campus placement information from a placement email (text, screenshot, or PDF).
Rules:
- Only extract facts clearly present in the provided content. Do not invent dates, times, links, or results.
- Return empty string "" for text fields not found, and null for optional status/result enum fields not clearly implied.
- Use YYYY-MM-DD for roundDate and 24-hour HH:MM for roundTime when present.
- For mode, use Online, In-Person, Hybrid, or Not Set.
- Keep instructions concise and actionable.`;

function sanitizeExtracted(raw) {
  const str = (val) => (typeof val === "string" ? val.trim() : "");
  const dateVal = str(raw?.roundDate);
  const timeVal = str(raw?.roundTime);
  const modeVal = str(raw?.mode);
  const appStatus = str(raw?.applicationStatus);
  const roundStatus = str(raw?.roundStatus);
  const roundResult = str(raw?.roundResult);

  return {
    companyName: str(raw?.companyName),
    jobRole: str(raw?.jobRole),
    roundName: str(raw?.roundName),
    roundDate: /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : "",
    roundTime: /^\d{2}:\d{2}$/.test(timeVal) ? timeVal : "",
    mode: ROUND_MODES.includes(modeVal) ? modeVal : "Not Set",
    meetingLink: str(raw?.meetingLink),
    instructions: str(raw?.instructions),
    applicationStatus: APPLICATION_STATUSES.includes(appStatus) ? appStatus : "",
    roundStatus: ROUND_STATUSES.includes(roundStatus) ? roundStatus : "",
    roundResult: ROUND_RESULTS.includes(roundResult) ? roundResult : "",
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
    file && typeof file === "object" && typeof file.arrayBuffer === "function" && file.size > 0;

  if (!emailText && !hasFile) {
    return NextResponse.json(
      { error: "Provide pasted email text or upload a screenshot/PDF to extract." },
      { status: 400 }
    );
  }

  const parts = [{ text: SYSTEM_PROMPT }];

  if (emailText) {
    parts.push({
      text: `Email content:\n${emailText.slice(0, 30000)}`,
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
        { error: "Gemini returned an empty response. Try clearer text or image." },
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
