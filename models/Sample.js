import mongoose from "mongoose";

const sampleSchema = new mongoose.Schema(
  {
    sampleId: { type: String, required: true, unique: true }, // SAMP-2025-0001
    visitId: { type: mongoose.Schema.Types.ObjectId, ref: "Visit", required: true },

    sampleType: {
      type: String,
      enum: ["Blood", "Urine", "Saliva", "Stool", "Other"],
      required: true,
    },
    collectedAt: { type: Date },
    collectedBy: { type: String },
    remarks: { type: String },

    status: {
      type: String,
      enum: [
        "Pending Collection",
        "Collected",
      ],
      default: "Pending Collection",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Sample", sampleSchema);
