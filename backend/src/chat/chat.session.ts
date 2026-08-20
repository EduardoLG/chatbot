import { randomUUID } from "node:crypto";
import type { SessionState } from "./chat.types.js";

const sessions = new Map<string, SessionState>();

export function createEmptySession(): {
    sessionId: string;
    session: SessionState;
} {
    const sessionId = randomUUID();

    const session: SessionState = {
        step: "menu",
        ticketDraft: {},
        ticketQuery: {},
        lostTicketSearch: {},
        createdAt: Date.now(),
    };

    sessions.set(sessionId, session);

    return { sessionId, session };
}

export function getSession(sessionId: string): SessionState | undefined {
    return sessions.get(sessionId);
}
