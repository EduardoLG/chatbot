interface ChatOptionProps {
    children: React.ReactNode;
    onClick: () => void;
}

export function ChatOption({
    children,
    onClick,
}: ChatOptionProps) {
    return (
        <button onClick={onClick}>
            {children}
        </button>
    );
}