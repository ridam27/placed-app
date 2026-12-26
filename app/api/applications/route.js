import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import Resume from "@/models/Resume";
import Reminder from "@/models/Reminder";
import {
  APPLICATION_STATUSES,
  getCurrentRound,
  isValidHttpUrl,
} from "@/lib/constants";
import { logActivity } from "@/lib/tracking";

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
    const resumeFilter = (searchParams.get("resumeId") || "").trim();
    const roundFilter = (searchParams.get("round") || "").trim();
    const upcomingOnly = searchParams.get("upcoming") === "true";
    const sortKey = (searchParams.get("sort") || "updated_desc").trim();
    const limitParam = parseInt(searchParams.get("limit") || "0", 10);

    const sortOptions = {
      updated_desc: { updatedAt: -1 },
      applied_desc: { applicationDate: -1, createdAt: -1 },
      applied_asc: { applicationDate: 1, createdAt: 1 },
      company_asc: { companyName: 1, jobRole: 1 },
    };
    const sortSpec = sortOptions[sortKey] || sortOptions.updated_desc;

    const query = {};

    if (archived === "true") {
      query.archivedAt = { $ne: null };
    } else if (archived !== "all") {
      query.archivedAt = null;
    }

    if (resumeFilter && resumeFilter !== "all") {
      if (resumeFilter === "none") {
        query.resumeId = null;
      } else if (!mongoose.Types.ObjectId.isValid(resumeFilter)) {
        return NextResponse.json(
          { error: "Invalid resumeId filter" },
          { status: 400 }
        );
      } else {
        query.resumeId = resumeFilter;
      }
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

    let cursor = Application.find(query).sort(sortSpec);
    if (limitParam > 0 && limitParam <= 100 && !roundFilter && !upcomingOnly) {
      cursor = cursor.limit(limitParam);
    }

    const applications = await cursor.lean();
    const appIds = applications.map((a) => a._id);
    const resumeIds = [
      ...new Set(
        applications
          .map((a) => (a.resumeId ? a.resumeId.toString() : null))
          .filter(Boolean)
      ),
    ];

    const now = new Date();

    const [rounds, resumes, activeReminders, distinctRoundNames] = await Promise.all([
      appIds.length > 0
        ? Round.find({ applicationId: { $in: appIds } })
            .sort({ order: 1, createdAt: 1 })
            .select("_id applicationId name order status result scheduledAt mode")
            .lean()
        : Promise.resolve([]),
      resumeIds.length > 0
        ? Resume.find({ _id: { $in: resumeIds } })
            .select("_id name archivedAt")
            .lean()
        : Promise.resolve([]),
      appIds.length > 0
        ? Reminder.find({ applicationId: { $in: appIds } })
            .select("_id applicationId remindAt eventAt status")
            .lean()
        : Promise.resolve([]),
      Round.distinct("name"),
    ]);

    const roundsByApp = rounds.reduce((map, round) => {
      const key = round.applicationId.toString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(round);
      return map;
    }, new Map());

    const remindersByApp = activeReminders.reduce((map, rem) => {
      const key = rem.applicationId.toString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(rem);
      return map;
    }, new Map());

    const resumeById = new Map(resumes.map((r) => [r._id.toString(), r]));

    let hydrated = applications.map((app) => {
      const appKey = app._id.toString();
      const appRounds = roundsByApp.get(appKey) || [];
      const appReminders = remindersByApp.get(appKey) || [];
      const currentRound = getCurrentRound(appRounds);
      const hasUpcomingRound = appRounds.some(
        (r) =>
          r.scheduledAt &&
          new Date(r.scheduledAt) >= now &&
          r.status !== "Cancelled" &&
          r.status !== "Completed" &&
          r.result !== "Cancelled"
      );
      const hasUpcomingEvent = hasUpcomingRound || appReminders.length > 0;

      return {
        ...app,
        rounds: appRounds,
        currentRound,
        hasUpcomingEvent,
        upcomingReminderCount: appReminders.length,
        resume: app.resumeId
          ? resumeById.get(app.resumeId.toString()) || null
          : null,
      };
    });

    if (roundFilter && roundFilter !== "all") {
      if (roundFilter === "none") {
        hydrated = hydrated.filter((a) => !a.currentRound);
      } else {
        const needle = roundFilter.toLowerCase();
        hydrated = hydrated.filter(
          (a) => a.currentRound && a.currentRound.name.toLowerCase() === needle
        );
      }
    }

    if (upcomingOnly) {
      hydrated = hydrated.filter((a) => a.hasUpcomingEvent);
    }

    if (limitParam > 0 && limitParam <= 100) {
      hydrated = hydrated.slice(0, limitParam);
    }

    const availableRounds = [...new Set(distinctRoundNames.filter(Boolean))].sort(
      (a, b) => a.localeCompare(b)
    );

    return NextResponse.json({ applications: hydrated, availableRounds });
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
    let resumeName = null;
    if (body.resumeId) {
      if (!mongoose.Types.ObjectId.isValid(body.resumeId)) {
        return NextResponse.json({ error: "Invalid resumeId" }, { status: 400 });
      }
      const resumeDoc = await Resume.findById(body.resumeId).select("_id name").lean();
      if (!resumeDoc) {
        return NextResponse.json(
          { error: "Selected resume was not found" },
          { status: 400 }
        );
      }
      resumeId = resumeDoc._id;
      resumeName = resumeDoc.name;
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

    await logActivity({
      applicationId: application._id,
      eventType: "application_created",
      details: `Application created for ${companyName} — ${jobRole} (${status})`,
    });

    if (resumeName) {
      await logActivity({
        applicationId: application._id,
        eventType: "resume_selected",
        details: `Resume selected: "${resumeName}"`,
      });
    }

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    return handleDbError(error);
  }
}
