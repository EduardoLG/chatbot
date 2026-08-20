import { dolibarrClient } from "../integratios/dolibarr/index.js";
import { DolibarrError } from "../integratios/dolibarr/dolibarr.error.js";

export interface ThirdParty {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    code_client?: string;
    idprof1?: string;
}

export async function getThirdParties(): Promise<ThirdParty[]> {
    const data = await dolibarrClient.get<any[]>(
        "/api/index.php/thirdparties"
    );

    return data.map(mapThirdParty);
}
export async function getThirdPartyById(
    id: string
): Promise<ThirdParty> {
    const data = await dolibarrClient.get<any>(
        `/api/index.php/thirdparties/${encodeURIComponent(id)}`
    );

    return mapThirdParty(data);
}

function mapThirdParty(data: any): ThirdParty {
    return {
        id: String(data.id),
        name: data.name,
        email: data.email || undefined,
        phone: data.phone || undefined,
        code_client: data.code_client || undefined,
        idprof1: data.idprof1 || undefined,
    };
}

export interface CreateThirdPartyInput {
    name: string;
    email?: string;
    phone?: string;
}

export async function createThirdParty(
    data: CreateThirdPartyInput
): Promise<ThirdParty> {
    const createdId = await dolibarrClient.post<number>(
        "/api/index.php/thirdparties",
        {
            name: data.name,
            email: data.email,
            phone: data.phone,
        }
    );

    return getThirdPartyById(String(createdId));
}

export async function searchThirdParties(
    query: string
): Promise<ThirdParty[]> {
    const escapedQuery = query.replace(/'/g, "''");

    const filter = `t.nom:=:'${escapedQuery}'`;

    const encodedFilter = encodeURIComponent(filter);

    return searchThirdPartiesByFilter(encodedFilter);
}

export async function findThirdPartyByEmail(
    email: string
): Promise<ThirdParty | null> {
    const escapedEmail = email.replace(/'/g, "''");

    const filter = `t.email:=:'${escapedEmail}'`;

    const encodedFilter = encodeURIComponent(filter);

    const results = await searchThirdPartiesByFilter(encodedFilter);

    return results[0] ?? null;
}

async function searchThirdPartiesByFilter(
    encodedFilter: string
): Promise<ThirdParty[]> {
    try {
        const data = await dolibarrClient.get<any[]>(
            `/api/index.php/thirdparties?sqlfilters=${encodedFilter}`
        );

        return data.map(mapThirdParty);
    } catch (error) {
        // Cuando no hay coincidencias, este endpoint responde 404 en vez de
        // una lista vacía.
        if (error instanceof DolibarrError && error.statusCode === 404) {
            return [];
        }

        throw error;
    }
}