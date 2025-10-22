import mongoose from "mongoose";

const TestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Test name is required"],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // optional
    },
    description: {
      type: String,
      trim: true,
    },
    sampleType: {
      type: String,
      enum: ["Blood", "Urine", "Saliva", "Stool", "Other"],
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

const Test = mongoose.model("Test", TestSchema);

export default Test;
