import "express-async-error";
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import rateLimit from "express-rate-limit";
import logReqRes from "./middlewares/logReqRes.js";
import { connectMongoDb } from "./connection.js";
import authRoutes from "./routes/auth.js";
import staticRouter from "./routes/staticRouter.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger.js";
 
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

// connect to MongoDB
connectMongoDb(process.env.MONGO_URI || "mongodb://localhost:27017/childcareapp")
  .then(() => logger.info("Connected to MongoDB"))
  .catch((err) => {
    logger.error("Error connecting to MongoDB:", err);
    process.exit(1);
  });

const app = express();

// security middlewares
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || "*", // lock this down in production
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
app.use("/auth", authRoutes);
app.use("/", staticRouter);


// swagger (only enable in non-prod or when API docs allowed)
if (process.env.ENABLE_SWAGGER === "true") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// 404 + error handler
app.use(notFoundHandler);
app.use(errorHandler);

// start server
app.listen(PORT, () => {
  logger.info(`Server listening on http://localhost:${PORT}`);
});