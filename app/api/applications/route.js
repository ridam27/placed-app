import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import { APPLICATION_STATUSES, isValidHttpUrl } from "@/lib/constants";

export const dynamic = "force-dynamic";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function handleDbError(error) {
  if (error.code === "MONGO_NOT_CONFIGURED") {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return NextResponse.json(
      { error: first?.message || "Validation failed" },
      { status: 400 }
    );
  }
  return NextResponse.json(
    { error: error.message || "Internal server error" },
    { status: 500 }
  );
}

export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const archived = (searchParams.get("archived") || "false").trim();
    const limitParam = parseInt(searchParams.get("limit") || "0", 10);

    const query = {};

    if (archived === "true") {
      query.archivedAt = { $ne: null };
    } else if (archived !== "all") {
      query.archivedAt = null;
    }

    if (status && status !== "all") {
      if (!APPLICATION_STATUSES.includes(status)) {
        return NextResponse.json(
          { error: "Invalid status filter" },
          { status: 400 }
        );
      }
      query.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ companyName: regex }, { jobRole: regex }];
    }

    let cursor = Application.find(query).sort({ updatedAt: -1 });
    if (limitParam > 0 && limitParam <= 100) {
      cursor = cursor.limit(limitParam);
    }

    const applications = await cursor.lean();
    const appIds = applications.map((a) => a._id);
    let roundsByApp = new Map();

    if (appIds.length > 0) {
      const rounds = await Round.find({ applicationId: { $in: appIds } })
        .sort({ order: 1, createdAt: 1 })
        .select("_id applicationId name order status result scheduledAt mode")
        .lean();

      roundsByApp = rounds.reduce((map, round) => {
        const key = round.applicationId.toString();
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(round);
        return map;
      }, new Map());
    }

    const hydrated = applications.map((app) => ({
      ...app,
      rounds: roundsByApp.get(app._id.toString()) || [],
    }));

    return NextResponse.json({ applications: hydrated });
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

    const companyName = typeof body.companyName === "string" ? body.companyName.trim() : "";
    const jobRole = typeof body.jobRole === "string" ? body.jobRole.trim() : "";
    const pkg = typeof body.package === "string" ? body.package.trim() : "";
    const jobDescription = typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
    const jobLink = typeof body.jobLink === "string" ? body.jobLink.trim() : "";
    const additionalInfo = typeof body.additionalInfo === "string" ? body.additionalInfo.trim() : "";
    const status = body.status || "Applied";

    if (!companyName) {
      return NextResponse.json({ error: "Company name is required" }, { status: 400 });
    }
    if (!jobRole) {
      return NextResponse.json({ error: "Job role is required" }, { status: 400 });
    }
    if (!APPLICATION_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid application status" }, { status: 400 });
    }
    if (jobLink && !isValidHttpUrl(jobLink)) {
      return NextResponse.json(
        { error: "Job link must start with http:// or https://" },
        { status: 400 }
      );
    }

    let applicationDate = new Date();
    if (body.applicationDate) {
      const parsed = new Date(body.applicationDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid application date" }, { status: 400 });
      }
      applicationDate = parsed;
    }

    let resumeId = null;
    if (body.resumeId) {
      if (!mongoose.Types.ObjectId.isValid(body.resumeId)) {
        return NextResponse.json({ error: "Invalid resumeId" }, { status: 400 });
      }
      resumeId = body.resumeId;
    }

    const application = await Application.create({
      companyName,
      jobRole,
      package: pkg,
      applicationDate,
      jobDescription,
      jobLink,
      status,
      resumeId,
      additionalInfo,
      archivedAt: null,
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    return handleDbError(error);
  }
}
