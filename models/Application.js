import mongoose from "mongoose";
import { APPLICATION_STATUSES } from "@/lib/constants";

const applicationSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: [120, "Company name must be under 120 characters"],
    },
    jobRole: {
      type: String,
      required: [true, "Job role is required"],
      trim: true,
      maxlength: [120, "Job role must be under 120 characters"],
    },
    package: {
      type: String,
      trim: true,
      default: "",
      maxlength: [80, "Package must be under 80 characters"],
    },
    applicationDate: {
      type: Date,
      required: [true, "Application date is required"],
      default: Date.now,
    },
    jobDescription: {
      type: String,
      trim: true,
      default: "",
    },
    jobLink: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: "Invalid application status",
      },
      default: "Applied",
      required: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
      default: null,
    },
    additionalInfo: {
      type: String,
      trim: true,
      default: "",
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "applications",
  }
);

applicationSchema.index({ updatedAt: -1 });
applicationSchema.index({ archivedAt: 1, status: 1 });
applicationSchema.index({ companyName: 1, jobRole: 1 });

export default mongoose.models.Application ||
  mongoose.model("Application", applicationSchema);
