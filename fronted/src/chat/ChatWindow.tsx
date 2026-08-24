import { useEffect, useRef } from "react";
import { ChatMessage } from "../components/ChatMessage";
import { ChatOption } from "../components/ChatOption";
import { ChatComposer } from "./ChatComposer";
import { TypingIndicator } from "./TypingIndicator";
import { useChatSession } from "./useChatSession";

export function ChatWindow() {
    const { log, options, inputRequest, loading, error, selectOption, submitText } =
        useChatSession();
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [log, loading]);

    return (
        <div className="chat-window">
            <header className="chat-header">
                <div className="chat-avatar"></div>

                <div>
                    <p className="chat-title">Asistente virtual</p>
                    <p className="chat-subtitle">Soporte técnico</p>
                </div>
            </header>

            <div className="chat-messages">
                {log.map((entry, index) => (
                    <ChatMessage key={index} sender={entry.sender}>
                        {entry.text.split("\n").map((line, lineIndex) => (
                            <p key={lineIndex}>{line}</p>
                        ))}
                    </ChatMessage>
                ))}

                {loading && <TypingIndicator />}

                {error && <p className="chat-error">{error}</p>}

                {!loading && options.length > 0 && (
                    <div className="chat-options">
                        {options.map((option) => (
                            <ChatOption
                                key={option.id}
                                onClick={() => selectOption(option)}
                            >
                                {option.label}
                            </ChatOption>
                        ))}
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            <div className="chat-composer-container">
                <ChatComposer
                    placeholder={
                        inputRequest?.placeholder ?? "Escribí un mensaje..."
                    }
                    multiline={inputRequest?.type === "textarea"}
                    disabled={loading}
                    onSubmit={submitText}
                />
            </div>
        </div>
    );
}