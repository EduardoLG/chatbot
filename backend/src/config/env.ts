import "dotenv/config";

const cleanUrl = (url?: string): string => (url ? url.replace(/\/+$/, "") : "");

export const env = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",

    dolibarrUrl: cleanUrl(process.env.DOLIBARR_URL),
    dolibarrApiKey: process.env.DOLIBARR_API_KEY,

    groqApiKey: process.env.GROQ_API_KEY,
    aiChatEnabled: process.env.AI_CHAT_ENABLED === "true",

    smtp: {
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT) || 465,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
    },
    ticketManagerUserId: process.env.TICKET_MANAGER_USER_ID || "29",

    corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:5174")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
};