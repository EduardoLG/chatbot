import { Request, Response, NextFunction } from "express";
import { DolibarrError } from "../integratios/dolibarr/dolibarr.error.js";

export function errorMiddleware(
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
) {
    console.error(error);

    if (error instanceof DolibarrError) {
        if (error.statusCode === 404) {
            return res.status(404).json({
                error: "El recurso solicitado no fue encontrado.",
            });
        }

        return res.status(error.statusCode).json({
            error: "Dolibarr no pudo procesar la solicitud.",
        });
    }

    return res.status(500).json({
        error: "Ocurrió un error interno en el servidor.",
    });
}