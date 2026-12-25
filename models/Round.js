import mongoose from "mongoose";
import { ROUND_MODES, ROUND_RESULTS, ROUND_STATUSES } from "@/lib/constants";

const roundSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: [true, "applicationId is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Round name is required"],
      trim: true,
      maxlength: [100, "Round name must be under 100 characters"],
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: ROUND_STATUSES,
        message: "Invalid round status",
      },
      default: "Not Started",
      required: true,
    },
    result: {
      type: String,
      enum: {
        values: ROUND_RESULTS,
        message: "Invalid round result",
      },
      default: "Pending",
      required: true,
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    mode: {
      type: String,
      enum: {
        values: ROUND_MODES,
        message: "Invalid round mode",
      },
      default: "Not Set",
    },
    locationOrMeetingLink: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Location or meeting link must be under 500 characters"],
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "rounds",
  }
);

roundSchema.index({ applicationId: 1, order: 1 });
roundSchema.index({ scheduledAt: 1 });

export default mongoose.models.Round || mongoose.model("Round", roundSchema);
