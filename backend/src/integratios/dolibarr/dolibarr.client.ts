import { env } from "../../config/env.js";
import { DolibarrError } from "./dolibarr.error.js";

class DolibarrClient {
    private readonly baseUrl: string;
    private readonly apiKey: string;

    constructor() {
        if (!env.dolibarrUrl) {
            throw new Error("DOLIBARR_URL no está configurada.");
        }

        if (!env.dolibarrApiKey) {
            throw new Error("DOLIBARR_API_KEY no está configurada.");
        }

        // Remueve cualquier sufijo '/api/index.php' o '/' al final para evitar duplicaciones
        this.baseUrl = env.dolibarrUrl
            .replace(/\/+$/, "")
            .replace(/\/api\/index\.php$/i, "");
            
        this.apiKey = env.dolibarrApiKey;
    }

    async get<T>(path: string): Promise<T> {
        let response: Response;

        try {
            response = await fetch(`${this.baseUrl}${path}`, {
                method: "GET",
                headers: {
                    DOLAPIKEY: this.apiKey,
                    Accept: "application/json",
                },
            });
        } catch (error) {
            console.error(`[DEBUG] No se pudo conectar con Dolibarr (GET ${path}):`, error);
            throw error;
        }

        if (!response.ok) {
            const errorBody = await response.text();

            console.error(`[DEBUG] Dolibarr respondió HTTP ${response.status} (GET ${path}): ${errorBody}`);

            throw new DolibarrError(
                response.status,
                `Dolibarr respondió con HTTP ${response.status}: ${errorBody}`
            );
        }

        return response.json() as Promise<T>;
    }

    async post<T>(path: string, body: unknown): Promise<T> {
        const response = await fetch(`${this.baseUrl}${path}`, {
            method: "POST",
            headers: {
                DOLAPIKEY: this.apiKey,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorBody = await response.text();

            throw new DolibarrError(
                response.status,
                `Dolibarr respondió con HTTP ${response.status}: ${errorBody}`
            );
        }

        return response.json() as Promise<T>;
    }

    async put<T>(path: string, body: unknown): Promise<T> {
        const response = await fetch(`${this.baseUrl}${path}`, {
            method: "PUT",
            headers: {
                DOLAPIKEY: this.apiKey,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorBody = await response.text();

            throw new Error(
                `Dolibarr respondió con HTTP ${response.status}: ${errorBody}`
            );
        }

        return response.json() as Promise<T>;
    }

}



export const dolibarrClient = new DolibarrClient();