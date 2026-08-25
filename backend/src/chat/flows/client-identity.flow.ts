import { DolibarrError } from "../../integratios/dolibarr/dolibarr.error.js";
import {
    createThirdParty,
    findThirdPartyByEmail,
} from "../../services/thirdparty.service.js";
import {
    CONFIRM_CLIENT_OPTIONS,
    CONFIRM_NEW_CLIENT_OPTIONS,
    EMAIL_PATTERN,
    MENU_OPTIONS,
    NAME_MAX_LENGTH,
    SUMMARY_OPTIONS,
    buildNewClientSummary,
    buildResponse,
    buildTicketSummary,
    emailInputRequest,
    nameInputRequest,
    subjectInputRequest,
} from "../chat.responses.js";
import type { ChatMessageInput, ChatResponse, SessionState } from "../chat.types.js";

export async function handleTicketEmailStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    const email = input.text?.trim().toLowerCase();

    if (!email) {
        return buildResponse(
            session,
            "Necesito tu correo electrónico para continuar.",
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

    session.ticketDraft.clientEmail = email;

    try {
        const client = await findThirdPartyByEmail(email);

        if (client) {
            session.ticketDraft.clientId = client.id;
            session.ticketDraft.clientName = client.name;
            session.step = "confirm_existing_client";

            return buildResponse(
                session,
                `Encontré a "${client.name}". ¿Es correcto?`,
                CONFIRM_CLIENT_OPTIONS
            );
        }

        session.step = "waiting_new_client_name";

        return buildResponse(
            session,
            "No encontramos un cliente con ese correo. ¿Qué nombre quiere registrar?",
            [],
            nameInputRequest()
        );
    } catch (error) {
        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos verificar tu correo en este momento. Intentá nuevamente más tarde.",
                [],
                emailInputRequest()
            );
        }

        throw error;
    }
}

export function handleConfirmExistingClientStep(
    session: SessionState,
    input: ChatMessageInput
): ChatResponse {
    if (input.optionId === "confirm_client_yes") {
        session.step = "waiting_ticket_subject";

        return buildResponse(
            session,
            "¿Cuál es el asunto del ticket?",
            [],
            subjectInputRequest()
        );
    }

    if (input.optionId === "confirm_client_no") {
        session.ticketDraft.clientId = undefined;
        session.ticketDraft.clientName = undefined;
        session.ticketDraft.clientEmail = undefined;
        session.step = "waiting_ticket_email";

        return buildResponse(
            session,
            "Indicá el correo electrónico, por favor.",
            [],
            emailInputRequest()
        );
    }

    return buildResponse(
        session,
        `Encontré a "${session.ticketDraft.clientName}". ¿Es correcto?`,
        CONFIRM_CLIENT_OPTIONS
    );
}

export function handleNewClientNameStep(
    session: SessionState,
    input: ChatMessageInput
): ChatResponse {
    const name = input.text?.trim();

    if (!name) {
        return buildResponse(
            session,
            "Necesito que me indiques el nombre registrado, por favor.",
            [],
            nameInputRequest()
        );
    }

    if (name.length > NAME_MAX_LENGTH) {
        return buildResponse(
            session,
            `El nombre es demasiado largo (máximo ${NAME_MAX_LENGTH} caracteres).`,
            [],
            nameInputRequest()
        );
    }

    session.ticketDraft.pendingClientName = name;
    session.step = "confirm_new_client";

    return buildResponse(
        session,
        buildNewClientSummary(session),
        CONFIRM_NEW_CLIENT_OPTIONS
    );
}

export async function handleConfirmNewClientStep(
    session: SessionState,
    input: ChatMessageInput
): Promise<ChatResponse> {
    if (input.optionId === "cancel_new_client") {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(session, "Operación cancelada.", MENU_OPTIONS);
    }

    if (input.optionId !== "confirm_new_client") {
        return buildResponse(
            session,
            buildNewClientSummary(session),
            CONFIRM_NEW_CLIENT_OPTIONS
        );
    }

    const { pendingClientName, clientEmail } = session.ticketDraft;

    if (!pendingClientName || !clientEmail) {
        session.step = "menu";
        session.ticketDraft = {};

        return buildResponse(
            session,
            "No pudimos completar el registro. Puedes darme los datos nuevamente o volver a intentarlo más tarde, por favor.",
            MENU_OPTIONS
        );
    }

    try {
        const client = await createThirdParty({
            name: pendingClientName,
            email: clientEmail,
        });

        session.ticketDraft.clientId = client.id;
        session.ticketDraft.clientName = client.name;
        session.ticketDraft.pendingClientName = undefined;

        if (session.ticketDraft.subject && session.ticketDraft.message) {
            session.step = "ticket_summary";

            return buildResponse(session, buildTicketSummary(session), SUMMARY_OPTIONS);
        }

        session.step = "waiting_ticket_subject";

        return buildResponse(
            session,
            "¡Listo! Registrado correctamente. ¿Cuál es el asunto del ticket?",
            [],
            subjectInputRequest()
        );
    } catch (error) {
        if (error instanceof DolibarrError) {
            return buildResponse(
                session,
                "No pudimos completar tu registro en este momento. Intentá nuevamente más tarde.",
                CONFIRM_NEW_CLIENT_OPTIONS
            );
        }

        throw error;
    }
}
