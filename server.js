require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const hpp = require("hpp");
const colors = require("colors");
const { Server } = require("socket.io");
const fileUpload = require("express-fileupload"); // ✅ FIXED IMPORT

// Custom modules
const connectDB = require("./config/db");
const errorHandler = require("./middleware/error");
const sanitizeInput = require("./middleware/sanitizeInput");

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
  socket.on("disconnect", () => console.log(`🔴 Socket disconnected: ${socket.id}`));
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
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const patientRoutes = require("./routes/patientRoutes");
const visitRoutes = require("./routes/visitRoutes");
const sampleRoutes = require("./routes/sampleRoutes");
const processingRoutes = require("./routes/processingRoutes");
const reportRoutes = require("./routes/reportRoutes");
const auditRoutes = require("./routes/auditRoutes");
const testRoutes = require("./routes/testRoutes");
const packageRoutes = require("./routes/packageRoutes");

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
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(
    `🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`.yellow.bold
  );
});

// ====================== Handle Unhandled Rejections ======================
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`.red);
  httpServer.close(() => process.exit(1));
});
