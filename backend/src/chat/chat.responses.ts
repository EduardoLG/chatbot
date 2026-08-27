import type {
    ChatInputRequest,
    ChatOption,
    ChatResponse,
    SessionState,
} from "./chat.types.js";
import type { Ticket } from "../services/ticket.service.js";

export const MENU_OPTIONS: ChatOption[] = [
    { id: "create_ticket", label: "Registrar ticket" },
    { id: "query_ticket", label: "Consultar ticket" },
    { id: "view_services", label: "Servicios y Soluciones" },
];

export const BACK_TO_MENU_OPTION: ChatOption = {
    id: "back_to_menu",
    label: "Volver al menú",
};

export const CONFIRM_CLIENT_OPTIONS: ChatOption[] = [
    { id: "confirm_client_yes", label: "Sí, soy yo" },
    { id: "confirm_client_no", label: "No, usar otro correo" },
];

export const CONFIRM_NEW_CLIENT_OPTIONS: ChatOption[] = [
    { id: "confirm_new_client", label: "Sí, registrarme" },
    { id: "cancel_new_client", label: "Cancelar" },
];

export const CONFIRM_GUESSED_CLIENT_OPTIONS: ChatOption[] = [
    { id: "confirm_guess_yes", label: "Sí, es mío" },
    { id: "confirm_guess_no", label: "No, no es mío" },
];

export const SUMMARY_OPTIONS: ChatOption[] = [
    { id: "confirm_ticket", label: "Sí, crear ticket" },
    { id: "cancel_ticket", label: "Cancelar" },
];

export const NO_TICKET_NUMBER_OPTION: ChatOption = {
    id: "no_ticket_number",
    label: "No tengo el número",
};

export const TICKET_REF_PATTERN = /^TS\d{4}-\d{4}$/;
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const SUBJECT_MAX_LENGTH = 150;
export const MESSAGE_MAX_LENGTH = 2000;
export const NAME_MAX_LENGTH = 150;

export function buildResponse(
    session: SessionState,
    message: string,
    options: ChatOption[] = [],
    inputRequest?: ChatInputRequest
): ChatResponse {
    const finalOptions =
        session.step === "menu" ? options : [...options, BACK_TO_MENU_OPTION];

    return { message, options: finalOptions, inputRequest };
}

export function buildTicketSummary(session: SessionState): string {
    return [
        "Resumen del ticket",
        "",
        `Cliente: ${session.ticketDraft.clientName}`,
        `Asunto: ${session.ticketDraft.subject}`,
        `Descripción: ${session.ticketDraft.message}`,
        "",
        "¿Deseás crear este ticket?",
    ].join("\n");
}

export function buildNewClientSummary(session: SessionState): string {
    return [
        "Resumen del registro",
        "",
        `Nombre: ${session.ticketDraft.pendingClientName}`,
        `Correo: ${session.ticketDraft.clientEmail}`,
        "",
        "¿Deseás registrarte con estos datos?",
    ].join("\n");
}

export function buildTicketDetails(ticket: Ticket): string {
    return [
        `Tu ticket ${ticket.ref} está actualmente en estado: ${ticket.statusLabel}.`,
        "",
        ticket.statusMessage,
    ].join("\n");
}

export function subjectInputRequest(): ChatInputRequest {
    return {
        field: "subject",
        label: "Asunto del ticket",
        type: "text",
        placeholder: "Ejemplo: Problema con mi computadora",
    };
}

export function messageInputRequest(): ChatInputRequest {
    return {
        field: "message",
        label: "Describe el problema",
        type: "textarea",
        placeholder: "Escribe aquí el problema...",
    };
}

export function refInputRequest(): ChatInputRequest {
    return {
        field: "ref",
        label: "Número de referencia del ticket",
        type: "text",
        placeholder: "Ejemplo: TS2501-0001",
    };
}

export function emailInputRequest(): ChatInputRequest {
    return {
        field: "email",
        label: "Correo electrónico",
        type: "text",
        placeholder: "Ejemplo: correo@empresa.com",
    };
}

export function maskEmail(email: string): string {
    const [user, domain] = email.split("@");

    if (!domain) {
        return email;
    }

    const visible = user.slice(0, 4);

    return `${visible}${"*".repeat(Math.max(user.length - visible.length, 1))}@${domain}`;
}

export function nameInputRequest(): ChatInputRequest {
    return {
        field: "name",
        label: "Nombre o razón social",
        type: "text",
        placeholder: "Ejemplo: Distribuidora X",
    };
}
