import { env } from "../../config/env.js";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-20b";
const REQUEST_TIMEOUT_MS = 8000;

export class AiUnavailableError extends Error {}

export async function completeJson(
    systemPrompt: string,
    userPrompt: string
): Promise<unknown> {
    if (!env.groqApiKey) {
        throw new AiUnavailableError("GROQ_API_KEY no está configurada.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env.groqApiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: GROQ_MODEL,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt },
                ],
                response_format: { type: "json_object" },
                temperature: 0,
            }),
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new AiUnavailableError(
                `Groq respondió con HTTP ${response.status}`
            );
        }

        const data: any = await response.json();
        const content = data?.choices?.[0]?.message?.content;

        if (typeof content !== "string") {
            throw new AiUnavailableError("Respuesta de Groq sin contenido.");
        }

        try {
            return JSON.parse(content);
        } catch {
            throw new AiUnavailableError("Groq devolvió un JSON inválido.");
        }
    } catch (error) {
        if (error instanceof AiUnavailableError) {
            throw error;
        }

        throw new AiUnavailableError("No se pudo contactar a Groq.");
    } finally {
        clearTimeout(timeout);
    }
}
