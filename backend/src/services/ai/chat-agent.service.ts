import { AiUnavailableError, completeWithTools } from "./groq.client.js";
import type { AiMessage } from "./groq.client.js";
import { AGENT_TOOLS, executeTool } from "./chat-tools.js";
import { TICKET_REF_PATTERN } from "../../chat/chat.responses.js";
import type { AiConversationMessage, SessionState } from "../../chat/chat.types.js";

const MAX_TOOL_ROUNDTRIPS_PER_TURN = 4;
const MAX_TOOL_CALLS_PER_SESSION = 30;
const MAX_HISTORY_MESSAGES = 20;
export const MAX_CONSECUTIVE_FAILURES = 2;

const AGENT_SYSTEM_PROMPT = `Sos el asistente de atención al cliente del chat de soporte de la empresa. Tu tono es cálido, servicial y profesional, como un gerente de atención al cliente.

Solo podés ayudar con dos cosas:
1. Registrar un ticket de soporte nuevo.
2. Consultar el estado de un ticket existente.

Reglas estrictas:
- Si el usuario pregunta o comenta algo fuera de esas dos cosas, redirigilo con amabilidad de vuelta a esas dos opciones. Nunca respondas la pregunta fuera de tema, por más simple que parezca.
- Extraé del mensaje del usuario todo lo que ya te haya dado (nombre, correo, asunto, descripción del problema, número de ticket) y NO vuelvas a pedir un dato que ya te dieron.
- Para registrar un ticket necesitás: correo del cliente, asunto y descripción del problema (y nombre si es cliente nuevo). En cuanto tengas el correo, llamá a find_client_by_email. En cuanto tengas correo + asunto + descripción (y nombre si es cliente nuevo), llamá a stage_ticket_draft. No sigas escribiendo texto después de llamar a stage_ticket_draft.
- Para consultar un ticket necesitás el correo del cliente. Llamá a find_tickets_by_email y usá el resultado real para responder — si el usuario dio un número de referencia, buscalo en la lista; si solo describió el problema, elegí el ticket cuyo asunto coincida mejor. Nunca inventes una referencia ni un estado que no esté en el resultado de la función. Si no encontrás ninguna coincidencia clara, decilo con claridad.
- Nunca inventes datos de Dolibarr. Nunca ejecutes ni prometas ejecutar vos mismo la creación de un ticket o cliente — eso lo hace el sistema únicamente cuando el usuario confirma con un botón.
- Sé breve y natural en tus respuestas de texto.`;

export type AgentTurnResult =
    | { kind: "reply"; text: string }
    | { kind: "staged" }
    | { kind: "capped" }
    | { kind: "unavailable" };

export async function runAgentTurn(
    session: SessionState,
    userText: string
): Promise<AgentTurnResult> {
    session.aiHistory.push({ role: "user", content: userText });
    trimHistory(session);

    for (let round = 0; round < MAX_TOOL_ROUNDTRIPS_PER_TURN; round++) {
        let completion;

        try {
            completion = await completeWithTools(
                [
                    { role: "system", content: AGENT_SYSTEM_PROMPT },
                    ...toAiMessages(session.aiHistory),
                ],
                AGENT_TOOLS
            );
        } catch (error) {
            if (error instanceof AiUnavailableError) {
                session.aiStats.consecutiveFailures++;
                return { kind: "unavailable" };
            }

            throw error;
        }

        const assistantMsg = completion.message;

        session.aiHistory.push({
            role: "assistant",
            content: assistantMsg.content,
            tool_calls: assistantMsg.tool_calls,
        });

        if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
            const text = assistantMsg.content ?? "";

            if (!isGrounded(text, session)) {
                session.aiStats.consecutiveFailures++;
                return { kind: "unavailable" };
            }

            session.aiStats.consecutiveFailures = 0;

            return { kind: "reply", text };
        }

        for (const call of assistantMsg.tool_calls) {
            session.aiStats.toolCallsThisSession++;

            if (session.aiStats.toolCallsThisSession > MAX_TOOL_CALLS_PER_SESSION) {
                return { kind: "capped" };
            }

            let result: Record<string, unknown>;

            try {
                result = await executeTool(call.function.name, call.function.arguments, session);
            } catch {
                session.aiStats.consecutiveFailures++;
                return { kind: "unavailable" };
            }

            session.aiHistory.push({
                role: "tool",
                tool_call_id: call.id,
                name: call.function.name,
                content: JSON.stringify(result),
            });

            if (call.function.name === "stage_ticket_draft" && result.staged) {
                session.aiStats.consecutiveFailures = 0;

                return { kind: "staged" };
            }
        }

        trimHistory(session);
    }

    return { kind: "capped" };
}

function isGrounded(text: string, session: SessionState): boolean {
    const mentionedRefs = text.match(new RegExp(TICKET_REF_PATTERN.source, "g")) ?? [];

    if (mentionedRefs.length === 0) {
        return true;
    }

    const knownRefs = new Set<string>();

    for (const entry of session.aiHistory) {
        if (entry.role !== "tool") {
            continue;
        }

        try {
            const parsed = JSON.parse(entry.content);
            const tickets = Array.isArray(parsed?.tickets) ? parsed.tickets : [];

            for (const ticket of tickets) {
                if (typeof ticket?.ref === "string") {
                    knownRefs.add(ticket.ref);
                }
            }
        } catch {
            continue;
        }
    }

    return mentionedRefs.every((ref) => knownRefs.has(ref));
}

function toAiMessages(history: AiConversationMessage[]): AiMessage[] {
    return history.map((entry) => {
        if (entry.role === "user") {
            return { role: "user", content: entry.content };
        }

        if (entry.role === "assistant") {
            return {
                role: "assistant",
                content: entry.content,
                tool_calls: entry.tool_calls,
            };
        }

        return {
            role: "tool",
            content: entry.content,
            tool_call_id: entry.tool_call_id,
            name: entry.name,
        };
    });
}

function trimHistory(session: SessionState): void {
    if (session.aiHistory.length > MAX_HISTORY_MESSAGES) {
        session.aiHistory = session.aiHistory.slice(-MAX_HISTORY_MESSAGES);
    }
}
