import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import { logActivity } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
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

    const orderedRoundIds = Array.isArray(body.orderedRoundIds)
      ? body.orderedRoundIds
      : null;

    if (!orderedRoundIds || orderedRoundIds.length === 0) {
      return NextResponse.json(
        { error: "orderedRoundIds must be a non-empty array" },
        { status: 400 }
      );
    }

    for (const rid of orderedRoundIds) {
      if (!mongoose.Types.ObjectId.isValid(rid)) {
        return NextResponse.json(
          { error: "Invalid round ID in orderedRoundIds" },
          { status: 400 }
        );
      }
    }

    await connectDB();

    const existing = await Round.find({ applicationId: id })
      .select("_id")
      .lean();
    const existingSet = new Set(existing.map((r) => r._id.toString()));

    if (
      orderedRoundIds.length !== existing.length ||
      new Set(orderedRoundIds).size !== existing.length ||
      !orderedRoundIds.every((rid) => existingSet.has(String(rid)))
    ) {
      return NextResponse.json(
        { error: "orderedRoundIds must match all rounds for this application" },
        { status: 400 }
      );
    }

    const ops = orderedRoundIds.map((rid, index) => ({
      updateOne: {
        filter: { _id: rid, applicationId: id },
        update: { $set: { order: index } },
      },
    }));

    await Round.bulkWrite(ops);
    await Application.findByIdAndUpdate(id, { $set: { updatedAt: new Date() } });
    await logActivity({
      applicationId: id,
      eventType: "rounds_reordered",
      details: "Hiring rounds reordered",
    });

    const rounds = await Round.find({ applicationId: id })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({ rounds });
  } catch (error) {
    if (error.code === "MONGO_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: error.message || "Failed to reorder rounds" },
      { status: 500 }
    );
  }
}
