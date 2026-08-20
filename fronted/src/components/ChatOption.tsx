interface ChatOptionProps {
    children: React.ReactNode;
    onClick: () => void;
}

export function ChatOption({ children, onClick }: ChatOptionProps) {
    return (
        <button type="button" className="chat-option" onClick={onClick}>
            {children}
        </button>
    );
}
