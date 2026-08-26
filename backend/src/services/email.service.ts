import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
    if (!env.smtp.user || !env.smtp.pass) {
        return null;
    }

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: env.smtp.host,
            port: env.smtp.port,
            secure: env.smtp.port === 465,
            auth: {
                user: env.smtp.user,
                pass: env.smtp.pass,
            },
        });
    }

    return transporter;
}

export interface SendEmailInput {
    to: string;
    subject: string;
    text: string;
    html?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
    const client = getTransporter();

    if (!client) {
        console.error("[email] SMTP no configurado, no se pudo enviar:", input.subject);
        return;
    }

    try {
        await client.sendMail({
            from: env.smtp.from,
            to: input.to,
            subject: input.subject,
            text: input.text,
            html: input.html,
        });
    } catch (error) {
        console.error("[email] Falló el envío:", input.subject, error);
    }
}
