import { api } from "./client";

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

export async function getTicketById(id: string): Promise<Ticket> {
    const response = await api.get<Ticket>(`/tickets/${encodeURIComponent(id)}`);

    return response.data;
}