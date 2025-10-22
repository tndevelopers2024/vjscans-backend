import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      enum: ["Patient", "Visit", "Sample", "Report", "Processing"],
    },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    action: { type: String },
    performedBy: { type: String },
    performedAt: { type: Date, default: Date.now },
    metadata: { type: Object },
  },
  { timestamps: true }
);

export default mongoose.model("AuditLog", auditLogSchema);
