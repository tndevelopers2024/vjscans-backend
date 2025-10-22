import dotenv from "dotenv";
dotenv.config();

import express from "express";
import http from "http";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import hpp from "hpp";
import colors from "colors";
import { Server } from "socket.io";
import fileUpload from "express-fileupload";

// Custom modules
import connectDB from "./config/db.js";
import errorHandler from "./middleware/error.js";
import sanitizeInput from "./middleware/sanitizeInput.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import visitRoutes from "./routes/visitRoutes.js";
import sampleRoutes from "./routes/sampleRoutes.js";
import processingRoutes from "./routes/processingRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import packageRoutes from "./routes/packageRoutes.js";

// For ES Modules __dirname equivalent
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ====================== Connect MongoDB ======================
connectDB();

// Initialize Express
const app = express();

// Create HTTP Server for Socket.IO
const httpServer = http.createServer(app);

// ========== Set Request Timeout (30 minutes) ==========
httpServer.setTimeout(30 * 60 * 1000);

// ====================== Socket.IO ======================
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  },
});

app.set("io", io);

io.on("connection", (socket) => {
  console.log(`🟢 Socket connected: ${socket.id}`);
  socket.on("disconnect", () =>
    console.log(`🔴 Socket disconnected: ${socket.id}`)
  );
});

// ====================== CORS Configuration ======================
const allowedOrigins = ["http://localhost:3000", "http://localhost:5173"];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ====================== Middleware ======================
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(sanitizeInput);
app.use(helmet());
app.use(hpp());

if (process.env.NODE_ENV === "development") app.use(morgan("dev"));

// ✅ Enable file uploads (must be after parsers, before routes)
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  })
);

// ====================== Rate Limiter ======================
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    error: "Too many requests, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ====================== Static Files ======================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/reports", express.static(path.join(__dirname, "reports")));
app.use("/public", express.static(path.join(__dirname, "public")));

// ====================== API ROUTES ======================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/visits", visitRoutes);
app.use("/api/samples", sampleRoutes);
app.use("/api/processing", processingRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/tests", testRoutes);
app.use("/api/packages", packageRoutes);

// ====================== Health Check ======================
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "🧬 Lab Management API is running successfully",
  });
});

// ====================== Error Handler ======================
app.use(errorHandler);

// ====================== Start Server ======================
const PORT = process.env.PORT || 5006;
httpServer.listen(PORT, () => {
  console.log(
    `🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`.yellow
      .bold
  );
});

// ====================== Handle Unhandled Rejections ======================
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`.red);
  httpServer.close(() => process.exit(1));
});
