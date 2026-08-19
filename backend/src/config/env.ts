import "dotenv/config";

export const env = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",

    dolibarrUrl: process.env.DOLIBARR_URL,
    dolibarrApiKey: process.env.DOLIBARR_API_KEY,

    groqApiKey: process.env.GROQ_API_KEY,
};