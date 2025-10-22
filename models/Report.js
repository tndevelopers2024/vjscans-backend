import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    visitId: { type: String, required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    reportFileUrl: { type: String, required: true },
    reportType: { type: String, enum: ["PDF", "Image"], default: "PDF" },
    uploadedBy: { type: String },
    reportDate: { type: Date, default: Date.now },
    secureLinkToken: { type: String, unique: true },
    linkExpiresAt: { type: Date },
    deliveredVia: { type: String, enum: ["SMS", "Email", "WhatsApp"] },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

const Report = mongoose.model("Report", reportSchema);
export default Report;
