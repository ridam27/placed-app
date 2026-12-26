import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import Reminder from "@/models/Reminder";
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
    const { roundId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(roundId)) {
      return NextResponse.json({ error: "Invalid round ID" }, { status: 400 });
    }

    await connectDB();
    const round = await Round.findById(roundId).lean();
    if (!round) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 });
    }

    return NextResponse.json({ round });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { roundId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(roundId)) {
      return NextResponse.json({ error: "Invalid round ID" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const updates = {};

    if (body.name !== undefined) {
      const value = typeof body.name === "string" ? body.name.trim() : "";
      if (!value) {
        return NextResponse.json({ error: "Round name cannot be empty" }, { status: 400 });
      }
      updates.name = value;
    }

    if (body.status !== undefined) {
      if (!ROUND_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid round status" }, { status: 400 });
      }
      updates.status = body.status;
    }

    if (body.result !== undefined) {
      if (!ROUND_RESULTS.includes(body.result)) {
        return NextResponse.json({ error: "Invalid round result" }, { status: 400 });
      }
      updates.result = body.result;
    }

    if (body.mode !== undefined) {
      if (!ROUND_MODES.includes(body.mode)) {
        return NextResponse.json({ error: "Invalid round mode" }, { status: 400 });
      }
      updates.mode = body.mode;
    }

    if (body.scheduledAt !== undefined) {
      if (body.scheduledAt === null || body.scheduledAt === "") {
        updates.scheduledAt = null;
      } else {
        const parsed = new Date(body.scheduledAt);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json({ error: "Invalid scheduled date/time" }, { status: 400 });
        }
        updates.scheduledAt = parsed;
      }
    }

    if (body.locationOrMeetingLink !== undefined) {
      updates.locationOrMeetingLink =
        typeof body.locationOrMeetingLink === "string"
          ? body.locationOrMeetingLink.trim()
          : "";
    }

    if (body.instructions !== undefined) {
      updates.instructions =
        typeof body.instructions === "string" ? body.instructions.trim() : "";
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    await connectDB();

    const prevRound = await Round.findById(roundId).lean();
    if (!prevRound) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 });
    }

    const round = await Round.findByIdAndUpdate(
      roundId,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    const appDoc = await Application.findByIdAndUpdate(
      round.applicationId,
      { $set: { updatedAt: new Date() } },
      { new: false }
    )
      .select("_id companyName")
      .lean();

    if (updates.status && updates.status !== prevRound.status) {
      await logActivity({
        applicationId: round.applicationId,
        roundId: round._id,
        eventType: "round_status_updated",
        details: `"${round.name}" status changed from ${prevRound.status} to ${updates.status}`,
      });
    }

    if (updates.result && updates.result !== prevRound.result) {
      await logActivity({
        applicationId: round.applicationId,
        roundId: round._id,
        eventType: "round_result_updated",
        details: `"${round.name}" result changed from ${prevRound.result} to ${updates.result}`,
      });
    }

    if (
      updates.scheduledAt !== undefined ||
      updates.name !== undefined ||
      updates.status !== undefined ||
      updates.result !== undefined
    ) {
      await syncAutoRoundReminders({ application: appDoc, round });
    }

    return NextResponse.json({ round });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function DELETE(_request, context) {
  try {
    const { roundId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(roundId)) {
      return NextResponse.json({ error: "Invalid round ID" }, { status: 400 });
    }

    await connectDB();
    const deleted = await Round.findByIdAndDelete(roundId).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 });
    }

    // Re-normalize remaining order indices cleanly
    const remaining = await Round.find({ applicationId: deleted.applicationId })
      .sort({ order: 1, createdAt: 1 })
      .select("_id")
      .lean();

    if (remaining.length > 0) {
      await Round.bulkWrite(
        remaining.map((r, index) => ({
          updateOne: {
            filter: { _id: r._id },
            update: { $set: { order: index } },
          },
        }))
      );
    }

    await Reminder.deleteMany({ roundId: deleted._id });

    await Application.findByIdAndUpdate(deleted.applicationId, {
      $set: { updatedAt: new Date() },
    });

    await logActivity({
      applicationId: deleted.applicationId,
      eventType: "round_deleted",
      details: `Round deleted: "${deleted.name}"`,
    });

    return NextResponse.json({ ok: true, id: deleted._id.toString() });
  } catch (error) {
    return handleDbError(error);
  }
}
