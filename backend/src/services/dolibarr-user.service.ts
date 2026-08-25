import { dolibarrClient } from "../integratios/dolibarr/index.js";
import { DolibarrError } from "../integratios/dolibarr/dolibarr.error.js";

export async function getDolibarrUserEmail(userId: string): Promise<string | null> {
    try {
        const data = await dolibarrClient.get<any>(
            `/api/index.php/users/${encodeURIComponent(userId)}`
        );

        return typeof data?.email === "string" && data.email ? data.email : null;
    } catch (error) {
        if (error instanceof DolibarrError) {
            console.error(
                "[dolibarr-user] No se pudo obtener el correo del usuario",
                userId,
                error.message
            );

            return null;
        }

        throw error;
    }
}
