import type { AiToolDefinition } from "./groq.client.js";
import { findThirdPartiesByName, findThirdPartyByEmail } from "../thirdparty.service.js";
import { getTicketsByClient } from "../ticket.service.js";
import {
    sendServiceCatalogToClient,
    sendServiceInterestNotification,
} from "../service-interest-notification.service.js";
import {
    EMAIL_PATTERN,
    MESSAGE_MAX_LENGTH,
    NAME_MAX_LENGTH,
    SUBJECT_MAX_LENGTH,
} from "../../chat/chat.responses.js";
import type { SessionState } from "../../chat/chat.types.js";

export const AGENT_TOOLS: AiToolDefinition[] = [
    {
        type: "function",
        function: {
            name: "find_client_by_email",
            description:
                "Busca un cliente existente en Dolibarr por correo electrónico. Úsala en cuanto el usuario dé o confirme un correo, antes de asumir que es cliente nuevo o de armar un ticket.",
            parameters: {
                type: "object",
                properties: {
                    email: {
                        type: "string",
                        description: "Correo electrónico exacto proporcionado por el usuario.",
                    },
                },
                required: ["email"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "find_client_by_name",
            description:
                "Busca un cliente existente en Dolibarr por nombre o razón social. Úsala apenas el usuario se presente con su nombre/empresa (ej. 'soy Cindy de Corporativa Guayacán') y todavía no tengas su correo, ANTES de pedirle el correo directamente. Si matchCount es 1, NUNCA repitas ni muestres el correo (clientEmail) en tu respuesta al usuario: solo confirmá el nombre de la empresa encontrada (ej. '¿Confirmás que sos de Corporativa Guayacán?') y, si te lo confirma, usá ese correo internamente en las demás herramientas sin volver a pedirlo ni mencionarlo. Si matchCount es 0 o mayor a 1, o si el match no tiene correo registrado, pedí el correo normalmente como si no hubieras encontrado nada.",
            parameters: {
                type: "object",
                properties: {
                    name: {
                        type: "string",
                        description: "Nombre de la persona o empresa mencionado por el usuario.",
                    },
                },
                required: ["name"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "find_tickets_by_email",
            description:
                "Busca todos los tickets de un cliente identificado por correo, con referencia, asunto y estado real. Úsala tanto si el usuario dio un número de ticket (para verificar que existe y le pertenece) como si solo describió el problema sin número (para encontrar coincidencia por asunto). Nunca afirmes un estado de ticket sin haber llamado antes a esta función.",
            parameters: {
                type: "object",
                properties: {
                    email: {
                        type: "string",
                        description: "Correo electrónico proporcionado por el usuario.",
                    },
                },
                required: ["email"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "stage_ticket_draft",
            description:
                "Prepara (NO crea) un borrador de ticket para que el usuario lo confirme con un botón. Llámala solo cuando ya tengas correo del cliente, asunto y descripción del problema, y ya hayas llamado a find_client_by_email. Después de llamarla no generes más texto: el sistema muestra el resumen y los botones de confirmación automáticamente.",
            parameters: {
                type: "object",
                properties: {
                    clientEmail: { type: "string" },
                    newClientName: {
                        type: ["string", "null"],
                        description:
                            "Nombre o razón social a registrar, solo si find_client_by_email indicó que el cliente no existe. Null si el cliente ya existe.",
                    },
                    subject: { type: "string", description: "Máximo 150 caracteres." },
                    message: { type: "string", description: "Máximo 2000 caracteres." },
                },
                required: ["clientEmail", "subject", "message"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "notify_service_interest",
            description:
                "Notifica por correo al equipo comercial que un usuario mostró interés en los servicios/soluciones de la empresa. NO crea ningún ticket ni cliente en Dolibarr. Llamala SOLO cuando ya tengas nombre, correo del usuario, y un resumen breve de en qué mostró interés — los tres son obligatorios, pedilos si no los tenés.",
            parameters: {
                type: "object",
                properties: {
                    email: {
                        type: "string",
                        description: "Correo del usuario para que el equipo comercial lo contacte.",
                    },
                    name: {
                        type: "string",
                        description: "Nombre del usuario. Obligatorio, pedíselo si no lo dio.",
                    },
                    interestSummary: {
                        type: "string",
                        description:
                            "Resumen breve (una o dos frases, en tus propias palabras) de qué servicio o solución preguntó.",
                    },
                },
                required: ["email", "name", "interestSummary"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "send_service_catalog",
            description:
                "Envía por correo al usuario el catálogo completo y detallado de servicios/soluciones de la empresa. Llamala SOLO cuando el usuario confirme explícitamente que quiere el detalle completo por correo, y ya tengas su correo.",
            parameters: {
                type: "object",
                properties: {
                    email: {
                        type: "string",
                        description: "Correo al que se envía el catálogo detallado.",
                    },
                },
                required: ["email"],
            },
        },
    },
];

interface TicketToolResult {
    ref: string;
    subject: string;
    statusLabel: string;
    statusMessage: string;
}

export async function executeTool(
    name: string,
    argsJson: string,
    session: SessionState
): Promise<Record<string, unknown>> {
    let args: Record<string, unknown>;

    try {
        args = JSON.parse(argsJson || "{}");
    } catch {
        return { error: "invalid_arguments" };
    }

    console.log(`[ai-tool] llamando ${name}`, argsJson);

    switch (name) {
        case "find_client_by_email":
            return executeFindClientByEmail(args);
        case "find_client_by_name":
            return executeFindClientByName(args);
        case "find_tickets_by_email":
            return executeFindTicketsByEmail(args);
        case "stage_ticket_draft":
            return executeStageTicketDraft(session, args);
        case "notify_service_interest":
            return executeNotifyServiceInterest(session, args);
        case "send_service_catalog":
            return executeSendServiceCatalog(session, args);
        default:
            return { error: "unknown_tool" };
    }
}

async function executeFindClientByEmail(
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";

    if (!EMAIL_PATTERN.test(email)) {
        return { error: "invalid_email" };
    }

    const client = await findThirdPartyByEmail(email);

    if (!client) {
        return { found: false };
    }

    return { found: true, clientId: client.id, clientName: client.name };
}

async function executeFindClientByName(
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    const name = typeof args.name === "string" ? args.name.trim() : "";

    if (!name || name.length > NAME_MAX_LENGTH) {
        return { error: "invalid_name" };
    }

    const matches = await findThirdPartiesByName(name);

    console.log(
        `[find_client_by_name] buscado="${name}" matches=${matches.length}`,
        matches.map((m) => m.name)
    );

    if (matches.length !== 1) {
        return { matchCount: matches.length };
    }

    const client = matches[0];

    if (!client.email) {
        console.log(`[find_client_by_name] match sin correo: "${client.name}" (id ${client.id})`);
        return { matchCount: 1, hasEmail: false };
    }

    return {
        matchCount: 1,
        hasEmail: true,
        clientId: client.id,
        clientName: client.name,
        clientEmail: client.email,
    };
}

async function executeFindTicketsByEmail(
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";

    if (!EMAIL_PATTERN.test(email)) {
        return { error: "invalid_email" };
    }

    const client = await findThirdPartyByEmail(email);

    if (!client) {
        return { clientFound: false, tickets: [] };
    }

    const tickets = await getTicketsByClient(client.id);

    const ticketResults: TicketToolResult[] = tickets.map((ticket) => ({
        ref: ticket.ref,
        subject: ticket.subject,
        statusLabel: ticket.statusLabel,
        statusMessage: ticket.statusMessage,
    }));

    return { clientFound: true, tickets: ticketResults };
}

async function executeStageTicketDraft(
    session: SessionState,
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    const clientEmail =
        typeof args.clientEmail === "string" ? args.clientEmail.trim().toLowerCase() : "";
    const subject = typeof args.subject === "string" ? args.subject.trim() : "";
    const message = typeof args.message === "string" ? args.message.trim() : "";
    const newClientName =
        typeof args.newClientName === "string" ? args.newClientName.trim() : undefined;

    if (!EMAIL_PATTERN.test(clientEmail)) {
        return { error: "invalid_email" };
    }

    if (!subject || subject.length > SUBJECT_MAX_LENGTH) {
        return { error: "invalid_subject" };
    }

    if (!message || message.length > MESSAGE_MAX_LENGTH) {
        return { error: "invalid_message" };
    }

    const client = await findThirdPartyByEmail(clientEmail);

    session.ticketDraft.clientEmail = clientEmail;
    session.ticketDraft.subject = subject;
    session.ticketDraft.message = message;

    if (client) {
        session.ticketDraft.clientId = client.id;
        session.ticketDraft.clientName = client.name;
        session.ticketDraft.pendingClientName = undefined;
        session.step = "ticket_summary";

        return { staged: true, mode: "existing_client" };
    }

    if (!newClientName || newClientName.length > NAME_MAX_LENGTH) {
        return { error: "missing_new_client_name" };
    }

    session.ticketDraft.clientId = undefined;
    session.ticketDraft.clientName = undefined;
    session.ticketDraft.pendingClientName = newClientName;
    session.step = "confirm_new_client";

    return { staged: true, mode: "new_client" };
}

async function executeNotifyServiceInterest(
    session: SessionState,
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    if (session.aiStats.serviceInterestNotified) {
        return { error: "already_notified" };
    }

    const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";
    const name = typeof args.name === "string" ? args.name.trim() : "";
    const interestSummary =
        typeof args.interestSummary === "string" ? args.interestSummary.trim() : "";

    if (!EMAIL_PATTERN.test(email)) {
        return { error: "invalid_email" };
    }

    if (!name || name.length > NAME_MAX_LENGTH) {
        return { error: "invalid_name" };
    }

    if (!interestSummary) {
        return { error: "missing_summary" };
    }

    await sendServiceInterestNotification({ email, name, interestSummary });
    session.aiStats.serviceInterestNotified = true;

    return { notified: true };
}

async function executeSendServiceCatalog(
    session: SessionState,
    args: Record<string, unknown>
): Promise<Record<string, unknown>> {
    if (session.aiStats.serviceCatalogSent) {
        return { error: "already_sent" };
    }

    const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";

    if (!EMAIL_PATTERN.test(email)) {
        return { error: "invalid_email" };
    }

    await sendServiceCatalogToClient(email);
    session.aiStats.serviceCatalogSent = true;

    return { sent: true };
}
