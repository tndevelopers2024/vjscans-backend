import mongoose from "mongoose";

const processingSchema = new mongoose.Schema(
  {
    sampleId: { type: mongoose.Schema.Types.ObjectId, ref: "Sample", required: true },

    processingDateTime: { type: Date },
    processedBy: { type: String },
    resultEntryDateTime: { type: Date },
    verifiedBy: { type: String },

    reportStatus: {
      type: String,
      enum: ["Pending", "In Progress", "Completed", "Verified"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Processing", processingSchema);
