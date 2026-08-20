import { api } from "./client";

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

export interface StartChatResponse extends ChatResponse {
    sessionId: string;
}

export interface SendChatMessageInput {
    sessionId: string;
    optionId?: string;
    text?: string;
}

export async function startChat(): Promise<StartChatResponse> {
    const response = await api.post<StartChatResponse>("/chat/start");

    return response.data;
}

export async function sendChatMessage(
    input: SendChatMessageInput
): Promise<ChatResponse> {
    const response = await api.post<ChatResponse>("/chat/message", input);

    return response.data;
}
