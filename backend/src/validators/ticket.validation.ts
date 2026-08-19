import { z } from "zod";

export const createTicketSchema = z.object({
    subject: z
        .string()
        .trim()
        .min(1, "El asunto es obligatorio"),

    message: z
        .string()
        .trim()
        .min(1, "El mensaje es obligatorio"),

    fk_soc: z
        .string()
        .regex(/^\d+$/, "El ID del tercero no es válido")
        .optional(),

    type_code: z
        .string()
        .trim()
        .optional(),

    category_code: z
        .string()
        .trim()
        .optional(),

    severity_code: z
        .string()
        .trim()
        .optional(),
});

export const updateTicketStatusSchema = z.object({
    status: z.union([
        z.literal(0),
        z.literal(1),
        z.literal(2),
        z.literal(3),
        z.literal(5),
        z.literal(7),
        z.literal(8),
        z.literal(9),
    ]),
});