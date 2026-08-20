import { Request, Response, NextFunction } from "express";
import {
    ChatSessionNotFoundError,
    handleChatMessage,
    startChatSession,
} from "./chat.orchestrator.js";

export function startChat(_req: Request, res: Response) {
    const { sessionId, response } = startChatSession();

    res.status(201).json({ sessionId, ...response });
}

export async function postChatMessage(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const { sessionId, optionId, text } = req.body;

        const response = await handleChatMessage(sessionId, {
            optionId,
            text,
        });

        res.json(response);
    } catch (error) {
        if (error instanceof ChatSessionNotFoundError) {
            res.status(404).json({
                error: "La sesión de chat expiró o no existe. Iniciá una nueva conversación.",
            });
            return;
        }

        next(error);
    }
}
