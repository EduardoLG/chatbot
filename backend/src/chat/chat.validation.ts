import { z } from "zod";

export const chatMessageSchema = z
    .object({
        sessionId: z.string().min(1, "sessionId es obligatorio"),
        optionId: z.string().trim().min(1).optional(),
        text: z.string().trim().min(1).max(2000).optional(),
    })
    .refine((data) => !!data.optionId || !!data.text, {
        message: "Debés enviar una opción o un texto.",
        path: ["text"],
    });
