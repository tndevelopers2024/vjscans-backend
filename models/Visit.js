import mongoose from "mongoose";

const visitSchema = new mongoose.Schema(
  {
    visitId: { type: String, required: true, unique: true }, // VIS-2025-001
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },

    testsOrdered: [{ type: String, required: true }], // ["CBC", "Lipid Profile", ...]
    totalAmount: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    paymentMode: {
      type: String,
      enum: ["Cash", "Card", "UPI", "Online"],
      default: "Cash",
    },

    status: {
      type: String,
      enum: [
        "Pending Collection",
        "Collected",
        "Sent for Processing",
        "Report Ready",
        "Completed",
      ],
      default: "Pending Collection",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Visit", visitSchema);
