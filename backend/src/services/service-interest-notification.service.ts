import { env } from "../config/env.js";
import { getDolibarrUserEmail } from "./dolibarr-user.service.js";
import { sendEmail } from "./email.service.js";

export interface ServiceInterestInput {
    email: string;
    name: string;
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
        subject: `Cliente interesado en servicios: ${input.name}`,
        text: [
            "Un usuario del chat mostró interés en los servicios de la empresa.",
            "",
            `Nombre: ${input.name}`,
            `Correo: ${input.email}`,
            `Interés: ${input.interestSummary}`,
            "",
            "Contactalo para darle seguimiento.",
        ].join("\n"),
    });
}

const SERVICE_CATALOG_TEXT = [
    "Catálogo de servicios y soluciones",
    "",
    "REDES E INFRAESTRUCTURA IT",
    "- Gestión de redes",
    "- Cableado estructurado",
    "- Routers/switches de acceso",
    "- Soluciones WiFi y BYOD",
    "",
    "COMUNICACIONES UNIFICADAS",
    "- Sistema de videoconferencias",
    "- Plantas telefónicas",
    "- Contact center",
    "- Servidores de voz IP",
    "- Tarificación celular y fija",
    "",
    "SOLUCIONES DE CARRIER / TELECOMUNICACIONES",
    "- Productos ópticos ADVA para WDM, Ethernet Access y conectividad SAN",
    "- Acceso GPON de Adtran con servicios triple play con RF return",
    "- Acceso a cobre con Mini DSLAM (ADSL2+ y VDSL)",
    "- Acceso banda ancha en fibra para todo tipo de aplicación (FTTH/B/P)",
    "- Cable de fibra óptica y accesorios para planta externa",
    "- Gateways GSM de voz y datos",
    "",
    "SERVICIOS EN LA NUBE",
    "- Servicios en la nube para empresas",
    "",
    "DATA CENTER Y VIRTUALIZACIÓN",
    "- Equipamiento para Data Center / servidores y almacenamiento",
    "- Soluciones SAN/NAS/DAS",
    "- Soluciones de centros de impresión",
    "- Software Red Hat para virtualización",
    "- PCs, laptops y tablets",
    "",
    "SEGURIDAD INFORMÁTICA",
    "- Pruebas de penetración (Ethical Hacking)",
    "- Antivirus, firewall y sistemas operativos",
    "- Lead Auditor",
    "- Proofpoint",
    "- Forescout",
    "- Seguridad para bases de datos / dispositivos móviles",
    "- CCTV y control de acceso",
    "- Seguridad perimetral / sistema automatizado de alarmas",
    "",
    "INFRAESTRUCTURA ELÉCTRICA",
    "- UPS",
    "- Redes de tierra",
    "- Tableros eléctricos",
    "",
    "Si querés más información sobre alguno de estos puntos, respondé este correo o contactá a nuestro equipo comercial.",
].join("\n");

export async function sendServiceCatalogToClient(email: string): Promise<void> {
    await sendEmail({
        to: email,
        subject: "Catálogo de servicios y soluciones",
        text: SERVICE_CATALOG_TEXT,
    });
}
