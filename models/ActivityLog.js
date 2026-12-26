import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: [true, "applicationId is required"],
      index: true,
    },
    roundId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Round",
      default: null,
    },
    eventType: {
      type: String,
      required: [true, "eventType is required"],
      trim: true,
    },
    details: {
      type: String,
      required: [true, "details is required"],
      trim: true,
      maxlength: [500, "Details must be under 500 characters"],
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    collection: "activityLogs",
  }
);

activityLogSchema.index({ applicationId: 1, createdAt: -1 });

export default mongoose.models.ActivityLog ||
  mongoose.model("ActivityLog", activityLogSchema);
