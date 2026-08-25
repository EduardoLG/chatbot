import { DolibarrError } from "../../integratios/dolibarr/dolibarr.error.js";
import { matchTicketByDescription } from "../../services/ai/ticket-matcher.service.js";
import { findThirdPartyByEmail } from "../../services/thirdparty.service.js";
import { getTicketsByClient } from "../../services/ticket.service.js";
import {
    EMAIL_PATTERN,
    MENU_OPTIONS,
    buildResponse,
    buildTicketDetails,
    emailInputRequest,
    messageInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";

export function startLostTicketSearch(session: SessionState): ChatResponse {
    session.step = "waiting_lost_ticket_email";
    session.ticketQuery = {};

    return buildResponse(
        session,
        "Sin problema. Puedes decirme tu correo electrónico para buscar entre tus tickets, por favor.",
        [],
        emailInputRequest()
    );
}

export async function handleLostTicketEmailStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const email = input.text?.trim().toLowerCase();

    if (!email) {
        return buildResponse(
            session,
            "Necesito un correo electrónico para continuar.",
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

    try {
        const client = await findThirdPartyByEmail(email);

        if (!client) {
            return buildResponse(
                session,
                "No encontramos ningún cliente con ese correo. Verificalo e intentá nuevamente.",
                [],
                emailInputRequest()
            );
        }

        const tickets = await getTicketsByClient(client.id);

        if (tickets.length === 0) {
            session.step = "menu";
            session.lostTicketSearch = {};

            return buildResponse(
                session,
                "No encontramos ningún ticket registrado con ese correo.",
                MENU_OPTIONS
            );
        }

        session.lostTicketSearch = {
            clientId: client.id,
            candidates: tickets.map((ticket) => ({
                ref: ticket.ref,
                subject: ticket.subject,
            })),
        };
        session.step = "waiting_lost_ticket_description";

        return buildResponse(
            session,
            "Cuentame brevemente cuál era tu problema y buscaré entre tus tickets.",
            [],
            messageInputRequest()
        );
    } catch (error) {
        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos buscar tus tickets en este momento. Intentá nuevamente más tarde.",
                [],
                emailInputRequest()
            );
        }

        throw error;
    }
}

export async function handleLostTicketDescriptionStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const description = input.text?.trim();

    if (!description) {
        return buildResponse(
            session,
            "Cuentame brevemente cuál era tu problema, por favor.",
            [],
            messageInputRequest()
        );
    }

    const candidates = session.lostTicketSearch.candidates ?? [];
    const clientId = session.lostTicketSearch.clientId;

    if (!clientId) {
        session.step = "menu";
        session.lostTicketSearch = {};

        return buildResponse(
            session,
            "Lo siento a ocurrido un error inesperado. Por favor puedes darme los datos de nuevo",
            MENU_OPTIONS
        );
    }

    try {
        const matchedRef = await matchTicketByDescription(description, candidates);

        if (!matchedRef) {
            return buildResponse(
                session,
                "No encontramos ningún ticket que coincida con esa descripción. Podés intentar describirlo de otra forma, o volver al menú.",
                [],
                messageInputRequest()
            );
        }

        const tickets = await getTicketsByClient(clientId);
        const ticket = tickets.find((t) => t.ref === matchedRef);

        if (!ticket) {
            return buildResponse(
                session,
                "No encontramos ningún ticket que coincida con esa descripción. Podés intentar describirlo de otra forma, o volver al menú.",
                [],
                messageInputRequest()
            );
        }

        session.step = "menu";
        session.lostTicketSearch = {};

        return buildResponse(
            session,
            `¡Lo encontramos! ${buildTicketDetails(ticket)}`,
            MENU_OPTIONS
        );
    } catch (error) {
        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos completar la búsqueda en este momento. Intentá nuevamente más tarde.",
                [],
                messageInputRequest()
            );
        }

        throw error;
    }
}
