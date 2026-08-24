import {
    MENU_OPTIONS,
    NO_TICKET_NUMBER_OPTION,
    buildResponse,
    emailInputRequest,
    refInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";

export function handleMenuStep(
    session: SessionState,
    input: ChatMessageInput
): ChatResponse {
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

        default:
            return buildResponse(
                session,
                "No reconozco esa opción. Elegí una del menú.",
                MENU_OPTIONS
            );
    }
}
