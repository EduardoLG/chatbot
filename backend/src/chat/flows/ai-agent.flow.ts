import { findThirdPartyByEmail } from "../../services/thirdparty.service.js";
import { MAX_CONSECUTIVE_FAILURES, runAgentTurn } from "../../services/ai/chat-agent.service.js";
import { guessClientFromFirstMessage } from "../../services/ai/client-identity-guess.service.js";
import {
    CONFIRM_CLIENT_OPTIONS,
    CONFIRM_GUESSED_CLIENT_OPTIONS,
    CONFIRM_NEW_CLIENT_OPTIONS,
    EMAIL_PATTERN,
    MENU_OPTIONS,
    SUMMARY_OPTIONS,
    buildNewClientSummary,
    buildResponse,
    buildTicketSummary,
    maskEmail,
    nameInputRequest,
} from "../chat.responses.js";
import type { AiToolCall, ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";

const AI_UNAVAILABLE_MESSAGE =
    "El asistente inteligente no está disponible en este momento, pero puedes continuar utilizando las opciones del menú.";

const LOOSE_EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

export async function handleAiConversationStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const text = input.text?.trim();

    if (!text) {
        return buildResponse(
            session,
            "Contame en qué puedo ayudarte: registrar un ticket nuevo o consultar el estado de uno existente.",
            MENU_OPTIONS
        );
    }

    let debugSuffix = "";

    if (
        !session.clientGuessAttempted &&
        session.aiHistory.length === 0 &&
        !LOOSE_EMAIL_PATTERN.test(text)
    ) {
        session.clientGuessAttempted = true;

        const { client: guess, debug } = await guessClientFromFirstMessage(text);

        debugSuffix = `\n\n[DEBUG client-guess] ${debug}`;

        if (guess) {
            session.pendingClientGuess = { ...guess, originalText: text };
            session.step = "confirm_guessed_client_email";

            return buildResponse(
                session,
                `Encontré un registro a nombre de "${guess.name}" con el correo ${maskEmail(
                    guess.email
                )}. ¿Es tu correo de contacto?${debugSuffix}`,
                CONFIRM_GUESSED_CLIENT_OPTIONS
            );
        }
    }

    const result = await runAgentTurn(session, text);

    switch (result.kind) {
        case "reply":
            return buildResponse(session, result.text + debugSuffix, MENU_OPTIONS);

        case "staged":
            return session.step === "ticket_summary"
                ? buildResponse(session, buildTicketSummary(session), SUMMARY_OPTIONS)
                : buildResponse(
                      session,
                      buildNewClientSummary(session),
                      CONFIRM_NEW_CLIENT_OPTIONS
                  );

        case "capped":
            return downgradeToFallback(session);

        case "unavailable":
            if (session.aiStats.consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
                return downgradeToFallback(session);
            }

            return buildResponse(
                session,
                "El asistente inteligente tuvo un problema para responder. ¿Podés escribir tu mensaje de nuevo, por favor?",
                MENU_OPTIONS
            );
    }
}

export async function handleConfirmGuessedClientEmailStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const guess = session.pendingClientGuess;

    session.pendingClientGuess = undefined;
    session.step = "ai_conversation";

    if (!guess) {
        return buildResponse(session, "¿En qué puedo ayudarte?", MENU_OPTIONS);
    }

    if (input.optionId === "confirm_guess_yes") {
        session.aiHistory.push({
            role: "assistant",
            content: null,
            tool_calls: [
                {
                    id: "guessed-client-email",
                    type: "function",
                    function: {
                        name: "find_client_by_email",
                        arguments: JSON.stringify({ email: guess.email }),
                    },
                },
            ],
        });

        session.aiHistory.push({
            role: "tool",
            tool_call_id: "guessed-client-email",
            name: "find_client_by_email",
            content: JSON.stringify({
                found: true,
                clientId: guess.id,
                clientName: guess.name,
            }),
        });
    }

    return handleAiConversationStep(session, { text: guess.originalText });
}

async function downgradeToFallback(session: SessionState): Promise<ChatResponse> {
    session.mode = "fallback";

    const knownEmail = extractKnownEmail(session);

    session.aiHistory = [];
    session.ticketQuery = {};
    session.lostTicketSearch = {};
    session.pendingClientGuess = undefined;

    if (!knownEmail) {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(session, AI_UNAVAILABLE_MESSAGE, MENU_OPTIONS);
    }

    session.ticketDraft = { clientEmail: knownEmail };

    try {
        const client = await findThirdPartyByEmail(knownEmail);

        if (client) {
            session.ticketDraft.clientId = client.id;
            session.ticketDraft.clientName = client.name;
            session.step = "confirm_existing_client";

            return buildResponse(
                session,
                `${AI_UNAVAILABLE_MESSAGE}\n\nEncontré a "${client.name}". ¿Es correcto?`,
                CONFIRM_CLIENT_OPTIONS
            );
        }

        session.step = "waiting_new_client_name";

        return buildResponse(
            session,
            `${AI_UNAVAILABLE_MESSAGE}\n\nNo encontramos un cliente con ese correo. ¿Qué nombre querés registrar?`,
            [],
            nameInputRequest()
        );
    } catch {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(session, AI_UNAVAILABLE_MESSAGE, MENU_OPTIONS);
    }
}

function extractKnownEmail(session: SessionState): string | undefined {
    for (let i = session.aiHistory.length - 1; i >= 0; i--) {
        const entry = session.aiHistory[i];

        if (entry.role !== "assistant" || !entry.tool_calls) {
            continue;
        }

        const email = findEmailInToolCalls(entry.tool_calls);

        if (email) {
            return email;
        }
    }

    return undefined;
}

function findEmailInToolCalls(toolCalls: AiToolCall[]): string | undefined {
    for (const call of toolCalls) {
        if (
            call.function.name !== "find_client_by_email" &&
            call.function.name !== "find_tickets_by_email" &&
            call.function.name !== "stage_ticket_draft"
        ) {
            continue;
        }

        try {
            const args = JSON.parse(call.function.arguments);
            const email = args.email ?? args.clientEmail;

            if (typeof email === "string" && EMAIL_PATTERN.test(email.trim())) {
                return email.trim().toLowerCase();
            }
        } catch {
            continue;
        }
    }

    return undefined;
}
