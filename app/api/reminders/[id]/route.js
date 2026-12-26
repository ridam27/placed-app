import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Reminder from "@/models/Reminder";
import { logActivity } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    await connectDB();

    const existing = await Reminder.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    // When a reminder is completed or dismissed, remove it immediately from MongoDB.
    if (body.status === "Completed" || body.status === "Dismissed") {
      await Reminder.findByIdAndDelete(id);
      await logActivity({
        applicationId: existing.applicationId,
        roundId: existing.roundId,
        eventType: "reminder_completed",
        details: `Reminder ${body.status.toLowerCase()} & removed: "${existing.title}"`,
      });
      return NextResponse.json({ ok: true, removed: true, id });
    }

    if (body.status === "Triggered") {
      const updated = await Reminder.findByIdAndUpdate(
        id,
        { $set: { status: "Triggered" } },
        { new: true }
      ).lean();
      return NextResponse.json({ ok: true, removed: false, reminder: updated });
    }

    return NextResponse.json(
      { error: "Invalid status update. Use Triggered, Completed, or Dismissed." },
      { status: 400 }
    );
  } catch (error) {
    if (error.code === "MONGO_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: error.message || "Failed to update reminder" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    await connectDB();
    const deleted = await Reminder.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: deleted._id.toString() });
  } catch (error) {
    if (error.code === "MONGO_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: error.message || "Failed to delete reminder" },
      { status: 500 }
    );
  }
}
