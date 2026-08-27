export type ChatStep =
    | "menu"
    | "ai_conversation"
    | "confirm_guessed_client_email"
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

export type ChatMode = "ai" | "fallback";

export interface AiToolCall {
    id: string;
    type: "function";
    function: { name: string; arguments: string };
}

export type AiConversationMessage =
    | { role: "user"; content: string }
    | { role: "assistant"; content: string | null; tool_calls?: AiToolCall[] }
    | { role: "tool"; tool_call_id: string; name: string; content: string };

export interface AiSessionStats {
    toolCallsThisSession: number;
    consecutiveFailures: number;
    serviceCatalogSent: boolean;
    serviceInterestNotified: boolean;
}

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

export interface PendingClientGuess {
    id: string;
    name: string;
    email: string;
    originalText: string;
}

export interface SessionState {
    step: ChatStep;
    mode: ChatMode;
    ticketDraft: TicketDraft;
    ticketQuery: TicketQuery;
    lostTicketSearch: LostTicketSearch;
    aiHistory: AiConversationMessage[];
    aiStats: AiSessionStats;
    pendingClientGuess?: PendingClientGuess;
    clientGuessAttempted: boolean;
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
