import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import type { SessionState } from "./chat.types.js";

const SESSION_TTL_MS = 30 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

const sessions = new Map<string, SessionState>();

function isExpired(session: SessionState): boolean {
    return Date.now() - session.createdAt > SESSION_TTL_MS;
}

setInterval(() => {
    const now = Date.now();

    for (const [sessionId, session] of sessions) {
        if (now - session.createdAt > SESSION_TTL_MS) {
            sessions.delete(sessionId);
        }
    }
}, CLEANUP_INTERVAL_MS).unref();

export function createEmptySession(): {
    sessionId: string;
    session: SessionState;
} {
    const sessionId = randomUUID();

    const session: SessionState = {
        step: "menu",
        mode: env.groqApiKey && env.aiChatEnabled ? "ai" : "fallback",
        ticketDraft: {},
        ticketQuery: {},
        lostTicketSearch: {},
        aiHistory: [],
        aiStats: {
            toolCallsThisSession: 0,
            consecutiveFailures: 0,
            serviceCatalogSent: false,
            serviceInterestNotified: false,
            nameLookupAttempted: false,
        },
        createdAt: Date.now(),
    };

    sessions.set(sessionId, session);

    return { sessionId, session };
}

export function getSession(sessionId: string): SessionState | undefined {
    const session = sessions.get(sessionId);

    if (session && isExpired(session)) {
        sessions.delete(sessionId);
        return undefined;
    }

    return session;
}
