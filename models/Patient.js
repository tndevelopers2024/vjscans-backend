import mongoose from "mongoose";

const VisitSchema = new mongoose.Schema(
  {
    visitId: { type: String, required: true },
    bookingType: {
      type: String,
      enum: ["Offline", "Online"],
      required: true,
    },
    bookedBy: {
      type: String,
      enum: ["Patient", "Receptionist", "Admin"],
      default: "Patient",
    },
    visitDate: { type: Date, default: Date.now },
    tests: [{ type: mongoose.Schema.Types.ObjectId, ref: "Test" }],
    packages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Package" }],
    totalAmount: Number,
    discount: { type: Number, default: 0 },
    finalAmount: Number,
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Cancelled"],
      default: "Pending",
    },
    status: {
      type: String,
      enum: [
        "Booked",
        "Pending Collection",
        "Collected",
        "Processing",
        "Report Ready",
        "Completed",
        "Cancelled",
      ],
      default: "Booked",
    },
    bookedOnline: { type: Boolean, default: false },
    reportFile: String,
    remarks: String,
  },
  { timestamps: true }
);

const PatientSchema = new mongoose.Schema(
  {
    patientId: { type: String, unique: true, required: true },
    fullName: { type: String, required: true },
    gender: String,
    age: Number,
    mobile: { type: String, required: true },
    email: String,
    address: String,
    city: String,
    state: String,
    pincode: String,
    visits: [VisitSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const Patient = mongoose.model("Patient", PatientSchema);

export default Patient;
