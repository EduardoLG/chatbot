import { env } from "../config/env.js";
import { getDolibarrUserEmail } from "./dolibarr-user.service.js";
import { sendEmail } from "./email.service.js";
import { paragraph, renderEmailLayout, renderFieldsTable } from "./email-template.service.js";
import type { Ticket } from "./ticket.service.js";

export interface TicketNotificationInput {
    ticket: Ticket;
    clientName?: string;
    clientEmail?: string;
}

export async function sendTicketCreatedNotifications(
    input: TicketNotificationInput
): Promise<void> {
    await Promise.all([notifyTicketManager(input), notifyClient(input)]);
}

async function notifyTicketManager(input: TicketNotificationInput): Promise<void> {
    const managerEmail = await getDolibarrUserEmail(env.ticketManagerUserId);

    if (!managerEmail) {
        console.error(
            "[ticket-notifications] No se encontró el correo del encargado de tickets (usuario",
            env.ticketManagerUserId,
            ")"
        );

        return;
    }

    const bodyHtml =
        paragraph("Se registró un nuevo ticket de soporte que requiere atención.") +
        renderFieldsTable([
            { label: "Referencia", value: input.ticket.ref },
            { label: "Cliente", value: input.clientName ?? "N/D" },
            { label: "Correo del cliente", value: input.clientEmail ?? "N/D" },
            { label: "Asunto", value: input.ticket.subject },
            { label: "Descripción", value: input.ticket.message, multiline: true },
            { label: "Estado", value: input.ticket.statusLabel },
        ]);

    await sendEmail({
        to: managerEmail,
        subject: `Nuevo ticket registrado: ${input.ticket.ref}`,
        text: [
            "Se registró un nuevo ticket de soporte.",
            "",
            `Referencia: ${input.ticket.ref}`,
            `Cliente: ${input.clientName ?? "N/D"}`,
            `Correo del cliente: ${input.clientEmail ?? "N/D"}`,
            `Asunto: ${input.ticket.subject}`,
            `Descripción: ${input.ticket.message}`,
            `Estado: ${input.ticket.statusLabel}`,
        ].join("\n"),
        html: renderEmailLayout({
            previewText: `Nuevo ticket ${input.ticket.ref} registrado por ${input.clientName ?? "un cliente"}`,
            heading: "Nuevo ticket de soporte",
            bodyHtml,
        }),
    });
}

async function notifyClient(input: TicketNotificationInput): Promise<void> {
    if (!input.clientEmail) {
        return;
    }

    const bodyHtml =
        paragraph(`Hola${input.clientName ? " " + input.clientName : ""},`) +
        paragraph("Registramos tu ticket de soporte con los siguientes datos:") +
        renderFieldsTable([
            { label: "Referencia", value: input.ticket.ref },
            { label: "Asunto", value: input.ticket.subject },
            { label: "Descripción", value: input.ticket.message, multiline: true },
            { label: "Estado actual", value: input.ticket.statusLabel },
        ]) +
        paragraph("Te avisaremos ante cualquier actualización.");

    await sendEmail({
        to: input.clientEmail,
        subject: `Confirmación de tu ticket ${input.ticket.ref}`,
        text: [
            `Hola${input.clientName ? " " + input.clientName : ""},`,
            "",
            "Registramos tu ticket de soporte con los siguientes datos:",
            "",
            `Referencia: ${input.ticket.ref}`,
            `Asunto: ${input.ticket.subject}`,
            `Descripción: ${input.ticket.message}`,
            `Estado actual: ${input.ticket.statusLabel}`,
            "",
            "Te avisaremos ante cualquier actualización.",
        ].join("\n"),
        html: renderEmailLayout({
            previewText: `Confirmación de tu ticket ${input.ticket.ref}`,
            heading: "Confirmación de tu ticket",
            bodyHtml,
        }),
    });
}
