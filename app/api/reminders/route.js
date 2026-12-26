import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Reminder, { REMINDER_OFFSETS } from "@/models/Reminder";
import Application from "@/models/Application";
import Round from "@/models/Round";
import { computeRemindAt, logActivity } from "@/lib/tracking";

export const dynamic = "force-dynamic";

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
    const applicationId = (searchParams.get("applicationId") || "").trim();
    const dueOnly = searchParams.get("dueOnly") === "true";

    const query = {};
    if (applicationId) {
      if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        return NextResponse.json(
          { error: "Invalid applicationId filter" },
          { status: 400 }
        );
      }
      query.applicationId = applicationId;
    }

    if (dueOnly) {
      query.remindAt = { $lte: new Date() };
    }

    const reminders = await Reminder.find(query).sort({ remindAt: 1 }).lean();

    const appIds = [
      ...new Set(reminders.map((r) => r.applicationId.toString())),
    ];
    const roundIds = [
      ...new Set(
        reminders
          .map((r) => (r.roundId ? r.roundId.toString() : null))
          .filter(Boolean)
      ),
    ];

    const [apps, rounds] = await Promise.all([
      appIds.length > 0
        ? Application.find({ _id: { $in: appIds } })
            .select("_id companyName jobRole archivedAt")
            .lean()
        : Promise.resolve([]),
      roundIds.length > 0
        ? Round.find({ _id: { $in: roundIds } })
            .select("_id name status")
            .lean()
        : Promise.resolve([]),
    ]);

    const appMap = new Map(apps.map((a) => [a._id.toString(), a]));
    const roundMap = new Map(rounds.map((r) => [r._id.toString(), r]));

    const hydrated = reminders
      .map((rem) => {
        const app = appMap.get(rem.applicationId.toString()) || null;
        if (dueOnly && app?.archivedAt) return null;
        return {
          ...rem,
          application: app,
          round: rem.roundId
            ? roundMap.get(rem.roundId.toString()) || null
            : null,
        };
      })
      .filter(Boolean);

    return NextResponse.json({ reminders: hydrated });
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

    const applicationId = body.applicationId;
    if (!applicationId || !mongoose.Types.ObjectId.isValid(applicationId)) {
      return NextResponse.json(
        { error: "Valid applicationId is required" },
        { status: 400 }
      );
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { error: "Reminder title is required" },
        { status: 400 }
      );
    }

    if (!body.eventAt) {
      return NextResponse.json(
        { error: "Event date and time are required" },
        { status: 400 }
      );
    }
    const eventAt = new Date(body.eventAt);
    if (Number.isNaN(eventAt.getTime())) {
      return NextResponse.json(
        { error: "Invalid event date/time" },
        { status: 400 }
      );
    }

    const offsetType = body.offsetType || "1h";
    if (!["15m", "1h", "1d", "custom"].includes(offsetType)) {
      return NextResponse.json(
        { error: "Invalid reminder offset setting" },
        { status: 400 }
      );
    }

    const remindAt = computeRemindAt(eventAt, offsetType, body.remindAt);
    if (!remindAt || Number.isNaN(remindAt.getTime())) {
      return NextResponse.json(
        { error: "Valid custom reminder date/time is required" },
        { status: 400 }
      );
    }

    const app = await Application.findById(applicationId)
      .select("_id companyName")
      .lean();
    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    let roundId = null;
    if (body.roundId) {
      if (!mongoose.Types.ObjectId.isValid(body.roundId)) {
        return NextResponse.json({ error: "Invalid roundId" }, { status: 400 });
      }
      const roundExists = await Round.exists({
        _id: body.roundId,
        applicationId,
      });
      if (!roundExists) {
        return NextResponse.json(
          { error: "Selected round does not belong to this application" },
          { status: 400 }
        );
      }
      roundId = body.roundId;
    }

    const reminder = await Reminder.create({
      applicationId,
      roundId,
      title,
      eventAt,
      remindAt,
      offsetType,
      status: "Pending",
      isAuto: false,
    });

    await logActivity({
      applicationId,
      roundId,
      eventType: "reminder_created",
      details: `Reminder created: "${title}"`,
    });

    return NextResponse.json({ reminder }, { status: 201 });
  } catch (error) {
    return handleDbError(error);
  }
}
