import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import { ROUND_MODES, ROUND_RESULTS, ROUND_STATUSES } from "@/lib/constants";
import { logActivity, syncAutoRoundReminders } from "@/lib/tracking";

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

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    await connectDB();
    const rounds = await Round.find({ applicationId: id })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({ rounds });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function POST(request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "Round name is required" }, { status: 400 });
    }

    const status = body.status || "Not Started";
    if (!ROUND_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid round status" }, { status: 400 });
    }

    const result = body.result || "Pending";
    if (!ROUND_RESULTS.includes(result)) {
      return NextResponse.json({ error: "Invalid round result" }, { status: 400 });
    }

    const mode = body.mode || "Not Set";
    if (!ROUND_MODES.includes(mode)) {
      return NextResponse.json({ error: "Invalid round mode" }, { status: 400 });
    }

    let scheduledAt = null;
    if (body.scheduledAt) {
      const parsed = new Date(body.scheduledAt);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid scheduled date/time" }, { status: 400 });
      }
      scheduledAt = parsed;
    }

    await connectDB();
    const appDoc = await Application.findById(id).select("_id companyName").lean();
    if (!appDoc) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const lastRound = await Round.findOne({ applicationId: id })
      .sort({ order: -1 })
      .select("order")
      .lean();
    const nextOrder = lastRound ? lastRound.order + 1 : 0;

    const round = await Round.create({
      applicationId: id,
      name,
      order: nextOrder,
      status,
      result,
      scheduledAt,
      mode,
      locationOrMeetingLink:
        typeof body.locationOrMeetingLink === "string"
          ? body.locationOrMeetingLink.trim()
          : "",
      instructions:
        typeof body.instructions === "string" ? body.instructions.trim() : "",
    });

    await Application.findByIdAndUpdate(id, { $set: { updatedAt: new Date() } });

    await logActivity({
      applicationId: id,
      roundId: round._id,
      eventType: "round_added",
      details: `Round added: "${name}" (${status})`,
    });

    await syncAutoRoundReminders({ application: appDoc, round });

    return NextResponse.json({ round }, { status: 201 });
  } catch (error) {
    return handleDbError(error);
  }
}
