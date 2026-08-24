import express from "express";
import cors from "cors";

import healthRoutes from "./routes/health.routes.js";
import chatRoutes from "./chat/chat.routes.js";

import { errorMiddleware } from "./middlewares/error.middleware.js";
import { env } from "./config/env.js";

const app = express();

app.set("trust proxy", 1);

app.use(cors({ origin: env.corsOrigins }));

app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/chat", chatRoutes);

app.use(errorMiddleware);

export default app;