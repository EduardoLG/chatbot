export type ChatStep =
    | "menu"
    | "waiting_ticket_email"
    | "confirm_existing_client"
    | "waiting_new_client_name"
    | "confirm_new_client"
    | "waiting_ticket_subject"
    | "waiting_ticket_message"
    | "ticket_summary"
    | "waiting_ticket_ref"
    | "waiting_ticket_query_email"
    | "waiting_lost_ticket_email"
    | "waiting_lost_ticket_description";

export interface TicketDraft {
    clientId?: string;
    clientName?: string;
    clientEmail?: string;
    pendingClientName?: string;
    subject?: string;
    message?: string;
}

export interface TicketQuery {
    ref?: string;
}

export interface LostTicketCandidate {
    ref: string;
    subject: string;
}

export interface LostTicketSearch {
    clientId?: string;
    candidates?: LostTicketCandidate[];
}

export interface SessionState {
    step: ChatStep;
    ticketDraft: TicketDraft;
    ticketQuery: TicketQuery;
    lostTicketSearch: LostTicketSearch;
    createdAt: number;
}

export interface ChatOption {
    id: string;
    label: string;
}

export interface ChatInputRequest {
    field: string;
    label: string;
    type: "text" | "textarea";
    placeholder?: string;
}

export interface ChatResponse {
    message: string;
    options: ChatOption[];
    inputRequest?: ChatInputRequest;
}

export interface ChatMessageInput {
    optionId?: string;
    text?: string;
}
