import { DolibarrError } from "../../integratios/dolibarr/dolibarr.error.js";
import { createTicket } from "../../services/ticket.service.js";
import { sendTicketCreatedNotifications } from "../../services/ticket-notifications.service.js";
import {
    MENU_OPTIONS,
    MESSAGE_MAX_LENGTH,
    SUBJECT_MAX_LENGTH,
    SUMMARY_OPTIONS,
    buildResponse,
    buildTicketSummary,
    messageInputRequest,
    subjectInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";

export function handleTicketSubjectStep(
    session: SessionState,
    input: ChatMessageInput
): ChatResponse {
    const subject = input.text?.trim();

    if (!subject) {
        return buildResponse(
            session,
            "Me podrias escribir el asunto del ticket para poder continuar, por favor.",
            [],
            subjectInputRequest()
        );
    }

    if (subject.length > SUBJECT_MAX_LENGTH) {
        return buildResponse(
            session,
            `El asunto es demasiado largo (máximo ${SUBJECT_MAX_LENGTH} caracteres).`,
            [],
            subjectInputRequest()
        );
    }

    session.ticketDraft.subject = subject;
    session.step = "waiting_ticket_message";

    return buildResponse(
        session,
        "Me podrias describir brevemente el problema, por favor.",
        [],
        messageInputRequest()
    );
}

export function handleTicketMessageStep(
    session: SessionState,
    input: ChatMessageInput
): ChatResponse {
    const message = input.text?.trim();

    if (!message) {
        return buildResponse(
            session,
            "Puedes darme una descripción del problema para continuar, por favor.",
            [],
            messageInputRequest()
        );
    }

    if (message.length > MESSAGE_MAX_LENGTH) {
        return buildResponse(
            session,
            `La descripción es demasiado larga (máximo ${MESSAGE_MAX_LENGTH} caracteres).`,
            [],
            messageInputRequest()
        );
    }

    session.ticketDraft.message = message;
    session.step = "ticket_summary";

    return buildResponse(session, buildTicketSummary(session), SUMMARY_OPTIONS);
}

export async function handleTicketSummaryStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    if (input.optionId === "cancel_ticket") {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(session, "Operación cancelada.", MENU_OPTIONS);
    }

    if (input.optionId !== "confirm_ticket") {
        return buildResponse(session, buildTicketSummary(session), SUMMARY_OPTIONS);
    }

    const { subject, message, clientId, clientName, clientEmail } = session.ticketDraft;

    if (!subject || !message || !clientId) {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(
            session,
            "Lo siento, a ocurrido un error inesperado. Puedes darme los datos del ticket nuevamente o puedes volver a intentarlo más tarde.",
            MENU_OPTIONS
        );
    }

    try {
        const ticket = await createTicket({
            subject,
            message,
            fk_soc: clientId,
        });

        await sendTicketCreatedNotifications({ ticket, clientName, clientEmail });

        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(
            session,
            `¡Listo! Tu ticket fue creado.\n\nReferencia: ${ticket.ref}\nEstado: ${ticket.statusLabel}`,
            MENU_OPTIONS
        );
    } catch (error) {
        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos crear el ticket en este momento. Intentá nuevamente más tarde.",
                SUMMARY_OPTIONS
            );
        }

        throw error;
    }
}
