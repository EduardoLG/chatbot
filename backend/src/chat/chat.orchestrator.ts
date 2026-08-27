import { MENU_OPTIONS, buildResponse } from "./chat.responses.js";
import { createEmptySession, getSession } from "./chat.session.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "./chat.types.js";
import {
    handleAiConversationStep,
    handleConfirmGuessedClientEmailStep,
} from "./flows/ai-agent.flow.js";
import {
    handleConfirmExistingClientStep,
    handleConfirmNewClientStep,
    handleNewClientNameStep,
    handleTicketEmailStep,
} from "./flows/client-identity.flow.js";
import {
    handleLostTicketDescriptionStep,
    handleLostTicketEmailStep,
} from "./flows/lost-ticket.flow.js";
import { handleMenuStep } from "./flows/menu.flow.js";
import {
    handleTicketMessageStep,
    handleTicketSubjectStep,
    handleTicketSummaryStep,
} from "./flows/ticket-create.flow.js";
import {
    handleTicketQueryEmailStep,
    handleTicketRefStep,
} from "./flows/ticket-query.flow.js";

export class ChatSessionNotFoundError extends Error { }

export function startChatSession(): {
    sessionId: string;
    response: ChatResponse;
} {
    const { sessionId, session } = createEmptySession();

    return {
        sessionId,
        response: buildResponse(session, "Hola. ¿En qué puedo ayudarte?", MENU_OPTIONS),
    };
}

export async function handleChatMessage(
    sessionId: string,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const session = getSession(sessionId);

    if (!session) {
        throw new ChatSessionNotFoundError();
    }

    if (input.optionId === "back_to_menu") {
        return resetToMenu(session);
    }

    switch (session.step) {
        case "menu":
            if (!input.optionId && input.text && session.mode === "ai") {
                session.step = "ai_conversation";
                return handleAiConversationStep(session, input);
            }
            return handleMenuStep(session, input);
        case "ai_conversation":
            return handleAiConversationStep(session, input);
        case "confirm_guessed_client_email":
            return handleConfirmGuessedClientEmailStep(session, input);
        case "waiting_ticket_email":
            return handleTicketEmailStep(session, input);
        case "confirm_existing_client":
            return handleConfirmExistingClientStep(session, input);
        case "waiting_new_client_name":
            return handleNewClientNameStep(session, input);
        case "confirm_new_client":
            return handleConfirmNewClientStep(session, input);
        case "waiting_ticket_subject":
            return handleTicketSubjectStep(session, input);
        case "waiting_ticket_message":
            return handleTicketMessageStep(session, input);
        case "ticket_summary":
            return handleTicketSummaryStep(session, input);
        case "waiting_ticket_ref":
            return handleTicketRefStep(session, input);
        case "waiting_ticket_query_email":
            return handleTicketQueryEmailStep(session, input);
        case "waiting_lost_ticket_email":
            return handleLostTicketEmailStep(session, input);
        case "waiting_lost_ticket_description":
            return handleLostTicketDescriptionStep(session, input);
        default:
            return resetToMenu(session);
    }
}

function resetToMenu(session: SessionState): ChatResponse {
    session.step = "menu";
    session.ticketDraft = {};
    session.ticketQuery = {};
    session.lostTicketSearch = {};
    session.aiHistory = [];
    session.pendingClientGuess = undefined;
    session.clientGuessAttempted = false;

    return buildResponse(
        session,
        "Volviste al menú principal. ¿Qué necesitás hacer?",
        MENU_OPTIONS
    );
}
