import { DolibarrError } from "../../integratios/dolibarr/dolibarr.error.js";
import { looksLikeLostTicketNumber } from "../../services/ai/lost-ticket-intent.service.js";
import { getThirdPartyById } from "../../services/thirdparty.service.js";
import { getTicketByRef } from "../../services/ticket.service.js";
import {
    EMAIL_PATTERN,
    MENU_OPTIONS,
    NO_TICKET_NUMBER_OPTION,
    TICKET_REF_PATTERN,
    buildResponse,
    buildTicketDetails,
    emailInputRequest,
    refInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";
import { startLostTicketSearch } from "./lost-ticket.flow.js";

const TICKET_NOT_FOUND_MESSAGE =
    "No encontramos un ticket asociado a esos datos. Verificá el número y el correo, e intentá nuevamente.";

export async function handleTicketRefStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    if (input.optionId === "no_ticket_number") {
        return startLostTicketSearch(session);
    }

    const ref = input.text?.trim();

    if (!ref) {
        return buildResponse(
            session,
            "Indicá el número de referencia del ticket.",
            [NO_TICKET_NUMBER_OPTION],
            refInputRequest()
        );
    }

    if (TICKET_REF_PATTERN.test(ref)) {
        session.ticketQuery.ref = ref;
        session.step = "waiting_ticket_query_email";

        return buildResponse(
            session,
            "Para verificar que el ticket te pertenece, por favor indica el correo con el que lo registraste.",
            [],
            emailInputRequest()
        );
    }

    if (await looksLikeLostTicketNumber(ref)) {
        return startLostTicketSearch(session);
    }

    return buildResponse(
        session,
        "El formato no es válido. Ejemplo: TS2501-0001.",
        [NO_TICKET_NUMBER_OPTION],
        refInputRequest()
    );
}

export async function handleTicketQueryEmailStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const email = input.text?.trim().toLowerCase();

    if (!email) {
        return buildResponse(
            session,
            "Necesito el correo para continuar.",
            [],
            emailInputRequest()
        );
    }

    if (!EMAIL_PATTERN.test(email)) {
        return buildResponse(
            session,
            "El correo ingresado no tiene un formato válido.",
            [],
            emailInputRequest()
        );
    }

    const ref = session.ticketQuery.ref;

    if (!ref) {
        session.step = "menu";
        session.ticketQuery = {};

        return buildResponse(
            session,
            "Lo siento a ocurrido un error inesperado. Por favor puedes darme los datos de nuevo",
            MENU_OPTIONS
        );
    }

    try {
        const ticket = await getTicketByRef(ref);
        const owner = ticket.fk_soc
            ? await getThirdPartyById(ticket.fk_soc)
            : null;

        if (!owner?.email || owner.email.toLowerCase() !== email) {
            return rejectTicketQuery(session);
        }

        session.step = "menu";
        session.ticketQuery = {};

        return buildResponse(session, buildTicketDetails(ticket), MENU_OPTIONS);
    } catch (error) {
        if (error instanceof DolibarrError && error.statusCode === 404) {
            return rejectTicketQuery(session);
        }

        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos completar la consulta en este momento. Intentá nuevamente más tarde.",
                [],
                emailInputRequest()
            );
        }

        throw error;
    }
}

function rejectTicketQuery(session: SessionState): ChatResponse {
    session.step = "waiting_ticket_ref";
    session.ticketQuery = {};

    return buildResponse(session, TICKET_NOT_FOUND_MESSAGE, [], refInputRequest());
}
