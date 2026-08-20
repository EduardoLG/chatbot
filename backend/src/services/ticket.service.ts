import { dolibarrClient } from "../integratios/dolibarr/index.js";
import { DolibarrError } from "../integratios/dolibarr/dolibarr.error.js";
import { TICKET_STATUS } from "../services/ticket-status.service.js";

export interface Ticket {
    id: string;
    ref: string;
    subject: string;
    message: string;
    status: number;
    statusLabel: string;
    statusMessage: string;
    fk_soc?: string;
}

export interface CreateTicketInput {
    subject: string;
    message: string;
    fk_soc?: string;
    type_code?: string;
    category_code?: string;
    severity_code?: string;
}

export async function getTickets(): Promise<Ticket[]> {
    const data = await dolibarrClient.get<any[]>(
        "/api/index.php/tickets"
    );

    return data.map(mapTicket);
}

export async function getTicketById(
    id: string
): Promise<Ticket> {
    const data = await dolibarrClient.get<any>(
        `/api/index.php/tickets/${encodeURIComponent(id)}`
    );

    return mapTicket(data);
}

export async function createTicket(
    data: CreateTicketInput
): Promise<Ticket> {
    const createdId = await dolibarrClient.post<string>(
        "/api/index.php/tickets",
        data
    );

    const created = await getTicketById(String(createdId));

    return created;
}

function mapTicket(data: any): Ticket {
    const status = Number(data.status);
    const statusInfo = TICKET_STATUS[status];

    return {
        id: String(data.id),
        ref: data.ref,
        subject: data.subject,
        message: data.message,
        status,
        statusLabel: statusInfo?.label ?? "Estado desconocido",
        statusMessage:
            statusInfo?.message ??
            "No podemos determinar el estado actual de tu ticket.",
        fk_soc: data.fk_soc ? String(data.fk_soc) : undefined,
    };
}
export async function updateTicketStatus(
    id: string,
    status: number
): Promise<Ticket> {
    await dolibarrClient.put(
        `/api/index.php/tickets/${encodeURIComponent(id)}`,
        {
            fk_statut: status,
        }
    );

    const updated = await getTicketById(id);

    return updated;
}
export async function getTicketByRef(
    ref: string
): Promise<Ticket> {
    // No usamos GET /tickets/ref/{ref}: en esta instancia de Dolibarr ese
    // endpoint siempre responde con un ticket de ejemplo (id "0", ref
    // "TI0501-001"), incluso para referencias reales. Buscamos por
    // sqlfilters en su lugar, igual que ya hace thirdparty.service.ts.
    const escapedRef = ref.replace(/'/g, "''");
    const filter = `t.ref:=:'${escapedRef}'`;
    const encodedFilter = encodeURIComponent(filter);

    const data = await dolibarrClient.get<any[]>(
        `/api/index.php/tickets?sqlfilters=${encodedFilter}`
    );

    if (data.length === 0) {
        throw new DolibarrError(
            404,
            `No existe un ticket con la referencia ${ref}.`
        );
    }

    return mapTicket(data[0]);
}

export async function getTicketsByClient(
    clientId: string
): Promise<Ticket[]> {
    const filter = `t.fk_soc:=:${Number(clientId)}`;
    const encodedFilter = encodeURIComponent(filter);

    const data = await dolibarrClient.get<any[]>(
        `/api/index.php/tickets?sqlfilters=${encodedFilter}`
    );

    return data.map(mapTicket);
}