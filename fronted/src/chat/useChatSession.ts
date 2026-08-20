import { useEffect, useState } from "react";
import {
    sendChatMessage,
    startChat,
    type ChatInputRequest,
    type ChatOption,
} from "../api/chat";

export interface ChatLogEntry {
    sender: "bot" | "user";
    text: string;
}

interface ChatSessionState {
    log: ChatLogEntry[];
    options: ChatOption[];
    inputRequest?: ChatInputRequest;
    loading: boolean;
    error: string;
}

export function useChatSession() {
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [state, setState] = useState<ChatSessionState>({
        log: [],
        options: [],
        loading: true,
        error: "",
    });

    useEffect(() => {
        let cancelled = false;

        async function init() {
            try {
                const result = await startChat();

                if (cancelled) return;

                setSessionId(result.sessionId);
                setState({
                    log: [{ sender: "bot", text: result.message }],
                    options: result.options,
                    inputRequest: result.inputRequest,
                    loading: false,
                    error: "",
                });
            } catch {
                if (cancelled) return;

                setState((prev) => ({
                    ...prev,
                    loading: false,
                    error: "No pudimos conectar con el servidor. Intentá recargar la página.",
                }));
            }
        }

        init();

        return () => {
            cancelled = true;
        };
    }, []);

    async function send(payload: { optionId?: string; text?: string }, userLabel: string) {
        if (!sessionId || state.loading) return;

        setState((prev) => ({
            ...prev,
            log: [...prev.log, { sender: "user", text: userLabel }],
            loading: true,
            error: "",
        }));

        try {
            const response = await sendChatMessage({ sessionId, ...payload });

            setState((prev) => ({
                log: [...prev.log, { sender: "bot", text: response.message }],
                options: response.options,
                inputRequest: response.inputRequest,
                loading: false,
                error: "",
            }));
        } catch {
            setState((prev) => ({
                ...prev,
                loading: false,
                error: "No pudimos enviar tu mensaje. Intentá nuevamente.",
            }));
        }
    }

    function selectOption(option: ChatOption) {
        void send({ optionId: option.id }, option.label);
    }

    function submitText(text: string) {
        const trimmed = text.trim();

        if (!trimmed) return;

        void send({ text: trimmed }, trimmed);
    }

    return {
        log: state.log,
        options: state.options,
        inputRequest: state.inputRequest,
        loading: state.loading,
        error: state.error,
        selectOption,
        submitText,
    };
}
