import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Resume name is required"],
      trim: true,
      maxlength: [100, "Resume name must be under 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [300, "Description must be under 300 characters"],
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "resumes",
  }
);

resumeSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);
resumeSchema.index({ archivedAt: 1 });

export default mongoose.models.Resume || mongoose.model("Resume", resumeSchema);
