import "express-async-error";
import dotenv from "dotenv";
dotenv.config();

import http from "http";
import express from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import rateLimit from "express-rate-limit";
import logReqRes from "./middlewares/logReqRes.js";
import { connectPostgres } from "./connection.js";
import parentAuthRoutes from "./routes/parentAuth.js";
import caregiverAuthRoutes from "./routes/caregiverAuth.js";
import adminAuthRoutes from "./routes/adminAuth.js";
import profileRoutes from "./routes/profile.js";
import fileRoutes from "./routes/files.js";
import activityLogRoutes from "./routes/activityLogs.js";
import childrenRoutes from "./routes/children.js";
import childCaregiverAssignmentRoutes from "./routes/childCaregiverAssignments.js";
import adminRoutes from "./routes/admin.js";
import messageRoutes from "./routes/messages.js";
import attendanceRoutes from "./routes/attendance.js";
import notificationRoutes from "./routes/notifications.js";
import bookingRoutes from "./routes/bookings.js";
import forgotPasswordRoutes from "./routes/forgotPassword.js";
import staticRouter from "./routes/staticRouter.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger.js";
import { initSocket } from "./socket.js";

// Import all models to ensure associations are set up
import "./models/index.js";
 
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import winston from "winston";

const PORT = parseInt(process.env.PORT || "8000", 10);

// setup logger (winston)
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  transports: [
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

// trust proxy if behind load balancer / reverse proxy
if (process.env.TRUST_PROXY === "true") {
  // required for secure cookies & proper IP logging when behind proxies
  // e.g. in production with nginx/ELB
  express().set("trust proxy", 1);
}

// connect to PostgreSQL
connectPostgres()
  .then(() => logger.info("Connected to PostgreSQL"))
  .catch((err) => {
    logger.error("Error connecting to PostgreSQL:", err);
    process.exit(1);
  });

const app = express();

// security middlewares
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : [],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(compression());

// global rate limiter (tunable)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX || "200", 10), // per IP
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// built-in middlewares
app.use(express.json({ limit: process.env.BODY_LIMIT || "100kb" }));
app.use(express.urlencoded({ extended: false, limit: process.env.BODY_LIMIT || "100kb" }));

// request logger (simple)
app.use(logReqRes);

// routes
app.use("/auth/parent", parentAuthRoutes);
app.use("/auth/caregiver", caregiverAuthRoutes);
app.use("/auth/admin", adminAuthRoutes);
app.use("/profile", profileRoutes);
app.use("/files", fileRoutes);
app.use("/activity-logs", activityLogRoutes);
app.use("/children", childrenRoutes);
app.use("/assignments", childCaregiverAssignmentRoutes);
app.use("/admin", adminRoutes);
app.use("/messages", messageRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/notifications", notificationRoutes);
app.use("/bookings", bookingRoutes);
app.use("/auth", forgotPasswordRoutes);
app.use("/", staticRouter);


// swagger (only enable in non-prod or when API docs allowed)
if (process.env.ENABLE_SWAGGER === "true") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// 404 + error handler
app.use(notFoundHandler);
app.use(errorHandler);

// create HTTP server & attach Socket.IO
const server = http.createServer(app);
initSocket(server);

// start server - bind to 0.0.0.0 for external/mobile access
server.listen(PORT, "0.0.0.0", () => {
  logger.info(`Server listening on http://0.0.0.0:${PORT}`);
});
