import {
    MENU_OPTIONS,
    NO_TICKET_NUMBER_OPTION,
    buildResponse,
    emailInputRequest,
    refInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";
import { handleAiConversationStep } from "./ai-agent.flow.js";

export async function handleMenuStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    switch (input.optionId) {
        case "create_ticket":
            session.step = "waiting_ticket_email";
            session.ticketDraft = {};

            return buildResponse(
                session,
                "Para registrar un ticket necesito un correo electrónico, por favor.",
                [],
                emailInputRequest()
            );

        case "query_ticket":
            session.step = "waiting_ticket_ref";
            session.ticketQuery = {};
            session.lostTicketSearch = {};

            return buildResponse(
                session,
                "Indicá el número de referencia del ticket (ejemplo: TS2501-0001).",
                [NO_TICKET_NUMBER_OPTION],
                refInputRequest()
            );

        case "view_services": {
            if (session.mode !== "ai") {
                return buildResponse(
                    session,
                    "Esa opción no está disponible en este momento. Por favor, elegí registrar un ticket o consultar uno existente.",
                    MENU_OPTIONS
                );
            }

            session.step = "ai_conversation";
            session.clientGuessAttempted = true;

            return handleAiConversationStep(session, {
                text: "Quiero información sobre los servicios y soluciones de la empresa.",
            });
        }

        default:
            return buildResponse(
                session,
                "No reconozco esa opción. Elegí una del menú.",
                MENU_OPTIONS
            );
    }
}
