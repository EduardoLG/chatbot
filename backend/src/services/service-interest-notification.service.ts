import { env } from "../config/env.js";
import { getDolibarrUserEmail } from "./dolibarr-user.service.js";
import { sendEmail } from "./email.service.js";

export interface ServiceInterestInput {
    email: string;
    name?: string;
    interestSummary: string;
}

export async function sendServiceInterestNotification(
    input: ServiceInterestInput
): Promise<void> {
    const managerEmail = await getDolibarrUserEmail(env.ticketManagerUserId);

    if (!managerEmail) {
        console.error(
            "[service-interest] No se encontró el correo del encargado (usuario",
            env.ticketManagerUserId,
            ")"
        );

        return;
    }

    await sendEmail({
        to: managerEmail,
        subject: `Cliente interesado en servicios: ${input.name ?? input.email}`,
        text: [
            "Un usuario del chat mostró interés en los servicios de la empresa.",
            "",
            `Nombre: ${input.name ?? "N/D"}`,
            `Correo: ${input.email}`,
            `Interés: ${input.interestSummary}`,
            "",
            "Contactalo para darle seguimiento.",
        ].join("\n"),
    });
}
