import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import Resume from "@/models/Resume";
import { APPLICATION_STATUSES, isValidHttpUrl } from "@/lib/constants";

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

function validateId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    if (!validateId(id)) {
      return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    await connectDB();
    const application = await Application.findById(id).lean();
    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const resume = application.resumeId
      ? await Resume.findById(application.resumeId)
          .select("_id name archivedAt")
          .lean()
      : null;

    return NextResponse.json({ application: { ...application, resume } });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    if (!validateId(id)) {
      return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const updates = {};

    if (body.companyName !== undefined) {
      const value = typeof body.companyName === "string" ? body.companyName.trim() : "";
      if (!value) {
        return NextResponse.json({ error: "Company name cannot be empty" }, { status: 400 });
      }
      updates.companyName = value;
    }

    if (body.jobRole !== undefined) {
      const value = typeof body.jobRole === "string" ? body.jobRole.trim() : "";
      if (!value) {
        return NextResponse.json({ error: "Job role cannot be empty" }, { status: 400 });
      }
      updates.jobRole = value;
    }

    if (body.package !== undefined) {
      updates.package = typeof body.package === "string" ? body.package.trim() : "";
    }

    if (body.jobDescription !== undefined) {
      updates.jobDescription =
        typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
    }

    if (body.jobLink !== undefined) {
      const value = typeof body.jobLink === "string" ? body.jobLink.trim() : "";
      if (value && !isValidHttpUrl(value)) {
        return NextResponse.json(
          { error: "Job link must start with http:// or https://" },
          { status: 400 }
        );
      }
      updates.jobLink = value;
    }

    if (body.additionalInfo !== undefined) {
      updates.additionalInfo =
        typeof body.additionalInfo === "string" ? body.additionalInfo.trim() : "";
    }

    if (body.status !== undefined) {
      if (!APPLICATION_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid application status" }, { status: 400 });
      }
      updates.status = body.status;
    }

    if (body.applicationDate !== undefined) {
      const parsed = new Date(body.applicationDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid application date" }, { status: 400 });
      }
      updates.applicationDate = parsed;
    }

    if (body.resumeId !== undefined) {
      if (body.resumeId === null || body.resumeId === "") {
        updates.resumeId = null;
      } else if (!mongoose.Types.ObjectId.isValid(body.resumeId)) {
        return NextResponse.json({ error: "Invalid resumeId" }, { status: 400 });
      } else {
        updates.resumeId = body.resumeId;
      }
    }

    if (body.archivedAt !== undefined) {
      if (body.archivedAt === null || body.archivedAt === false) {
        updates.archivedAt = null;
      } else if (body.archivedAt === true) {
        updates.archivedAt = new Date();
      } else {
        const parsed = new Date(body.archivedAt);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json({ error: "Invalid archivedAt date" }, { status: 400 });
        }
        updates.archivedAt = parsed;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    await connectDB();

    if (updates.resumeId) {
      const exists = await Resume.exists({ _id: updates.resumeId });
      if (!exists) {
        return NextResponse.json(
          { error: "Selected resume was not found" },
          { status: 400 }
        );
      }
    }

    const application = await Application.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const resume = application.resumeId
      ? await Resume.findById(application.resumeId)
          .select("_id name archivedAt")
          .lean()
      : null;

    return NextResponse.json({ application: { ...application, resume } });
  } catch (error) {
    return handleDbError(error);
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    if (!validateId(id)) {
      return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    await connectDB();
    const deleted = await Application.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    await Round.deleteMany({ applicationId: id });

    return NextResponse.json({ ok: true, id: deleted._id.toString() });
  } catch (error) {
    return handleDbError(error);
  }
}
