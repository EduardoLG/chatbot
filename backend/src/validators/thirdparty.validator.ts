import { z } from "zod";

export const createThirdPartySchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "El nombre es obligatorio")
        .max(150, "El nombre es demasiado largo"),

    email: z
        .string()
        .trim()
        .email("El correo electrónico no es válido")
        .optional(),

    phone: z
        .string()
        .trim()
        .max(30, "El teléfono es demasiado largo")
        .optional(),
});