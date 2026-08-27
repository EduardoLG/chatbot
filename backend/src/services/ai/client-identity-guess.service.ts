import { listThirdPartiesWithEmail } from "../thirdparty.service.js";
import { matchClientByName } from "./client-name-matcher.service.js";

const MAX_SHORTLIST_SIZE = 20;
const MIN_TOKEN_LENGTH = 3;

const STOPWORDS = new Set([
    "soy", "de", "la", "el", "los", "las", "del", "mi", "mis", "me", "yo", "somos",
    "empresa", "compania", "con", "por", "para", "que", "como", "hola", "buenas",
    "buenos", "dias", "tardes", "noches", "necesito", "tengo", "quiero", "favor",
    "porfavor", "gracias", "un", "una", "unos", "unas", "se", "no", "es", "esta",
    "este", "esto", "en", "y", "o", "al", "su", "sus", "desde", "hace", "ya", "muy",
    "mas", "les", "nos", "fue", "ha", "les", "usted", "ustedes", "les", "nuestra",
]);

export interface GuessedClient {
    id: string;
    name: string;
    email: string;
}

export interface GuessClientResult {
    client: GuessedClient | null;
    debug: string;
}

function normalize(text: string): string {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function tokenize(text: string): string[] {
    return normalize(text)
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= MIN_TOKEN_LENGTH && !STOPWORDS.has(token));
}

export async function guessClientFromFirstMessage(text: string): Promise<GuessClientResult> {
    try {
        const userTokens = new Set(tokenize(text));
        const tokensLine = `tokens=[${[...userTokens].join(",") || "ninguno"}]`;

        if (userTokens.size === 0) {
            return { client: null, debug: `${tokensLine} -> sin tokens, no se buscó` };
        }

        const clients = await listThirdPartiesWithEmail();
        const clientsLine = `dolibarr_clientes_con_correo=${clients.length}`;

        const shortlist = clients
            .map((client) => {
                const nameTokens = tokenize(client.name);
                const overlap = nameTokens.filter((token) => userTokens.has(token)).length;

                return { client, overlap };
            })
            .filter((entry) => entry.overlap > 0)
            .sort((a, b) => b.overlap - a.overlap)
            .slice(0, MAX_SHORTLIST_SIZE)
            .map((entry) => entry.client);

        const shortlistLine = `shortlist=[${shortlist.map((c) => `${c.id}:${c.name}`).join(" | ") || "vacio"
            }]`;

        if (shortlist.length === 0) {
            return { client: null, debug: `${tokensLine}; ${clientsLine}; ${shortlistLine}` };
        }

        const matchedId = await matchClientByName(
            text,
            shortlist.map((client) => ({ id: client.id, name: client.name }))
        );

        const matchLine = `matcher_clientId=${matchedId}`;
        const debug = `${tokensLine}; ${clientsLine}; ${shortlistLine}; ${matchLine}`;

        if (!matchedId) {
            return { client: null, debug };
        }

        const matched = shortlist.find((client) => client.id === matchedId);

        return {
            client: matched ? { id: matched.id, name: matched.name, email: matched.email } : null,
            debug,
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        return { client: null, debug: `error=${errorMessage}` };
    }
}
