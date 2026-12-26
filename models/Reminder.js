import mongoose from "mongoose";

export const REMINDER_OFFSETS = [
  "15m",
  "1h",
  "1d",
  "custom",
  "auto_day_before",
  "auto_same_day",
];

export const REMINDER_STATUSES = ["Pending", "Triggered"];

const reminderSchema = new mongoose.Schema(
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
      index: true,
    },
    title: {
      type: String,
      required: [true, "Reminder title is required"],
      trim: true,
      maxlength: [160, "Title must be under 160 characters"],
    },
    eventAt: {
      type: Date,
      required: [true, "Event date/time is required"],
    },
    remindAt: {
      type: Date,
      required: [true, "Reminder date/time is required"],
      index: true,
    },
    offsetType: {
      type: String,
      enum: REMINDER_OFFSETS,
      default: "1h",
    },
    status: {
      type: String,
      enum: REMINDER_STATUSES,
      default: "Pending",
      index: true,
    },
    isAuto: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: "reminders",
  }
);

reminderSchema.index({ remindAt: 1, status: 1 });
reminderSchema.index({ roundId: 1, isAuto: 1, offsetType: 1 });

export default mongoose.models.Reminder ||
  mongoose.model("Reminder", reminderSchema);
