import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Resume from "@/models/Resume";
import Application from "@/models/Application";
import { handleDbError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const archived = (searchParams.get("archived") || "false").trim();

    const query = {};
    if (archived === "true") {
      query.archivedAt = { $ne: null };
    } else if (archived !== "all") {
      query.archivedAt = null;
    }

    const [resumes, usageAgg] = await Promise.all([
      Resume.find(query).sort({ name: 1 }).lean(),
      Application.aggregate([
        { $match: { resumeId: { $ne: null } } },
        { $group: { _id: "$resumeId", count: { $sum: 1 } } },
      ]),
    ]);

    const usageMap = new Map(
      usageAgg.map((row) => [row._id.toString(), row.count])
    );

    const hydrated = resumes.map((resume) => ({
      ...resume,
      usageCount: usageMap.get(resume._id.toString()) || 0,
    }));

    return NextResponse.json({ resumes: hydrated });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function POST(request) {
  try {
    await connectDB();

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Resume name is required" },
        { status: 400 }
      );
    }

    const existing = await Resume.findOne({ name })
      .collation({ locale: "en", strength: 2 })
      .select("_id")
      .lean();
    if (existing) {
      return NextResponse.json(
        { error: "A resume with this name already exists." },
        { status: 409 }
      );
    }

    const resume = await Resume.create({
      name,
      description,
      archivedAt: null,
    });

    return NextResponse.json(
      { resume: { ...resume.toObject(), usageCount: 0 } },
      { status: 201 }
    );
  } catch (error) {
    return handleDbError(error);
  }
}
