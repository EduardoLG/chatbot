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
        name: data.name || data.name_alias || "Cliente sin nombre registrado",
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

export async function findThirdPartyByEmail(
    email: string
): Promise<ThirdParty | null> {
    try {
        const data = await dolibarrClient.get<any>(
            `/api/index.php/thirdparties/email/${encodeURIComponent(email)}`
        );

        return mapThirdParty(data);
    } catch (error) {
        if (error instanceof DolibarrError && error.statusCode === 404) {
            return null;
        }

        throw error;
    }
}

export async function findThirdPartiesByName(
    name: string
): Promise<ThirdParty[]> {
    const data = await dolibarrClient.get<any[]>(
        "/api/index.php/thirdparties?limit=1000"
    );

    const needle = name.trim().toLowerCase();

    if (!needle) {
        return [];
    }

    return data
        .filter(
            (item) => typeof item.name === "string" && item.name.toLowerCase().includes(needle)
        )
        .map(mapThirdParty);
}