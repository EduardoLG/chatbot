import { env } from "../../config/env.js";
import type { AiToolCall } from "../../chat/chat.types.js";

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

export interface AiToolDefinition {
    type: "function";
    function: {
        name: string;
        description: string;
        parameters: Record<string, unknown>;
    };
}

export interface AiMessage {
    role: "system" | "user" | "assistant" | "tool";
    content: string | null;
    tool_calls?: AiToolCall[];
    tool_call_id?: string;
    name?: string;
}

export interface AiCompletionResult {
    message: AiMessage;
}

export async function completeWithTools(
    messages: AiMessage[],
    tools: AiToolDefinition[],
    forceToolName?: string
): Promise<AiCompletionResult> {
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
                messages,
                tools,
                tool_choice: forceToolName
                    ? { type: "function", function: { name: forceToolName } }
                    : "auto",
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
        const message = data?.choices?.[0]?.message;

        if (!message || typeof message !== "object") {
            throw new AiUnavailableError("Respuesta de Groq sin contenido.");
        }

        return {
            message: {
                role: "assistant",
                content: typeof message.content === "string" ? message.content : null,
                tool_calls: Array.isArray(message.tool_calls)
                    ? message.tool_calls
                    : undefined,
            },
        };
    } catch (error) {
        if (error instanceof AiUnavailableError) {
            throw error;
        }

        throw new AiUnavailableError("No se pudo contactar a Groq.");
    } finally {
        clearTimeout(timeout);
    }
}
