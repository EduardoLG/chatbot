interface ChatMessageProps {
    sender: "bot" | "user";
    children: React.ReactNode;
}

export function ChatMessage({
    sender,
    children,
}: ChatMessageProps) {
    return (
        <div>
            <strong>{sender === "bot" ? "Bot" : "Vos"}:</strong>{" "}
            {children}
        </div>
    );
}