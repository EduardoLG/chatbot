import { useState, type KeyboardEvent } from "react";

interface ChatComposerProps {
    placeholder: string;
    multiline: boolean;
    disabled: boolean;
    onSubmit: (text: string) => void;
}

export function ChatComposer({
    placeholder,
    multiline,
    disabled,
    onSubmit,
}: ChatComposerProps) {
    const [value, setValue] = useState("");

    function handleSubmit() {
        if (!value.trim() || disabled) return;

        onSubmit(value);
        setValue("");
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSubmit();
        }
    }

    return (
        <form
            className="chat-composer"
            onSubmit={(event) => {
                event.preventDefault();
                handleSubmit();
            }}
        >
            <textarea
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                rows={multiline ? 2 : 1}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={handleKeyDown}
            />

            <button type="submit" disabled={disabled || !value.trim()} aria-label="Enviar">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2 11 13" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M22 2 15 22l-4-9-9-4 20-7Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
        </form>
    );
}
