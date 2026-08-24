import { Router } from "express";
import { postChatMessage, startChat } from "./chat.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { chatMessageSchema } from "./chat.validation.js";
import { chatRateLimiter } from "../middlewares/rate-limit.middleware.js";

const router = Router();

router.use(chatRateLimiter);

router.post("/start", startChat);
router.post("/message", validate(chatMessageSchema), postChatMessage);

export default router;
