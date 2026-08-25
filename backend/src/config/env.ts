import "dotenv/config";

const cleanUrl = (url?: string): string => (url ? url.replace(/\/+$/, "") : "");

export const env = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",

    dolibarrUrl: cleanUrl(process.env.DOLIBARR_URL),
    dolibarrApiKey: process.env.DOLIBARR_API_KEY,

    groqApiKey: process.env.GROQ_API_KEY,
    aiChatEnabled: process.env.AI_CHAT_ENABLED === "true",

    corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:5174")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
};