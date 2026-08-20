interface ChatMessageProps {
    sender: "bot" | "user";
    children: React.ReactNode;
}

export function ChatMessage({ sender, children }: ChatMessageProps) {
    return (
        <div className={`chat-row chat-row--${sender}`}>
            <div className={`chat-bubble chat-bubble--${sender}`}>{children}</div>
        </div>
    );
}
