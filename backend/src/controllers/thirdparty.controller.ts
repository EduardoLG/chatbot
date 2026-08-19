import { Request, Response, NextFunction } from "express";
import {
    getThirdParties,
    getThirdPartyById,
    createThirdParty,
    searchThirdParties
} from "../services/thirdparty.service.js";



export async function listThirdParties(
    _req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const thirdParties = await getThirdParties();

        res.json(thirdParties);
    } catch (error) {
        next(error);
    }
}

export async function getThirdParty(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const id = String(req.params.id);

        if (!id || !/^\d+$/.test(id)) {
            res.status(400).json({
                error: "El ID del tercero no es válido.",
            });
            return;
        }

        const thirdParty = await getThirdPartyById(id);

        res.json(thirdParty);
    } catch (error) {
        next(error);
    }
}

export async function createThirdPartyController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const { name, email, phone } = req.body;

        const thirdParty = await createThirdParty({
            name,
            email,
            phone,
        });

        res.status(201).json(thirdParty);
    } catch (error) {
        next(error);
    }
}

export async function searchThirdParty(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const query = String(req.query.query || "").trim();

        if (!query) {
            res.status(400).json({
                error: "Debes proporcionar un término de búsqueda.",
            });
            return;
        }

        const thirdParties = await searchThirdParties(query);

        res.json(thirdParties);
    } catch (error) {
        next(error);
    }
}