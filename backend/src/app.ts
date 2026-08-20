import express from "express";
import cors from "cors";

import healthRoutes from "./routes/health.routes.js";
import thirdPartyRoutes from "./routes/thirdparty.routes.js";
import ticketRoutes from "./routes/ticket.routes.js";
import chatRoutes from "./chat/chat.routes.js";

import { errorMiddleware } from "./middlewares/error.middleware.js";

const app = express();

app.use(cors());

app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/thirdparties", thirdPartyRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/chat", chatRoutes);

app.use(errorMiddleware);

export default app;