import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Resume from "@/models/Resume";
import Application from "@/models/Application";

export const dynamic = "force-dynamic";

function handleDbError(error) {
  if (error.code === "MONGO_NOT_CONFIGURED") {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error.code === 11000) {
    return NextResponse.json(
      { error: "A resume with this name already exists." },
      { status: 409 }
    );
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
      return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });
    }

    await connectDB();
    const [resume, usageCount] = await Promise.all([
      Resume.findById(id).lean(),
      Application.countDocuments({ resumeId: id }),
    ]);

    if (!resume) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }

    return NextResponse.json({ resume: { ...resume, usageCount } });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const updates = {};

    await connectDB();

    if (body.name !== undefined) {
      const value = typeof body.name === "string" ? body.name.trim() : "";
      if (!value) {
        return NextResponse.json(
          { error: "Resume name cannot be empty" },
          { status: 400 }
        );
      }

      const duplicate = await Resume.findOne({
        _id: { $ne: id },
        name: value,
      })
        .collation({ locale: "en", strength: 2 })
        .select("_id")
        .lean();
      if (duplicate) {
        return NextResponse.json(
          { error: "A resume with this name already exists." },
          { status: 409 }
        );
      }
      updates.name = value;
    }

    if (body.description !== undefined) {
      updates.description =
        typeof body.description === "string" ? body.description.trim() : "";
    }

    if (body.archivedAt !== undefined) {
      if (body.archivedAt === null || body.archivedAt === false) {
        updates.archivedAt = null;
      } else if (body.archivedAt === true) {
        updates.archivedAt = new Date();
      } else {
        const parsed = new Date(body.archivedAt);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json(
            { error: "Invalid archivedAt date" },
            { status: 400 }
          );
        }
        updates.archivedAt = parsed;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const [resume, usageCount] = await Promise.all([
      Resume.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean(),
      Application.countDocuments({ resumeId: id }),
    ]);

    if (!resume) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }

    return NextResponse.json({ resume: { ...resume, usageCount } });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });
    }

    await connectDB();

    const resume = await Resume.findById(id).select("_id name").lean();
    if (!resume) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }

    const usageCount = await Application.countDocuments({ resumeId: id });
    if (usageCount > 0) {
      return NextResponse.json(
        {
          error: `"${resume.name}" is referenced by ${usageCount} application${
            usageCount === 1 ? "" : "s"
          }. Archive it instead so existing records keep their reference.`,
        },
        { status: 409 }
      );
    }

    await Resume.findByIdAndDelete(id);
    return NextResponse.json({ ok: true, id: resume._id.toString() });
  } catch (error) {
    return handleDbError(error);
  }
}
