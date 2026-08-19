export interface TicketStatusInfo {
    label: string;
    message: string;
}
export const TICKET_STATUS: Record<number, TicketStatusInfo> = {
    0: {
        label: "No leído",
        message:
            "Tu ticket todavía no ha sido procesado por nuestro equipo. Por favor, ten paciencia.",
    },

    1: {
        label: "Leído",
        message:
            "Tu ticket ha sido recibido y está pendiente de asignación.",
    },

    2: {
        label: "Asignado",
        message:
            "Tu ticket ya fue asignado a nuestro equipo y será revisado.",
    },

    3: {
        label: "En proceso",
        message:
            "Tu ticket está siendo evaluado por nuestros técnicos.",
    },

    7: {
        label: "En espera",
        message:
            "Tu solicitud se encuentra temporalmente en espera. Te avisaremos cuando continúe el proceso.",
    },

    8: {
        label: "Resuelto",
        message:
            "Tu ticket ha sido marcado como resuelto.",
    },

    9: {
        label: "Cancelado",
        message:
            "Tu ticket fue cancelado.",
    },
};
