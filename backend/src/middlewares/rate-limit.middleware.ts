import rateLimit from "express-rate-limit";

export const chatRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: "Demasiadas solicitudes. Esperá un momento e intentá nuevamente.",
    },
});
