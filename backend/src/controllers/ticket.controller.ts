import { Request, Response, NextFunction } from "express";
import {
    getTickets,
    getTicketById,
    createTicket,
    updateTicketStatus,
    getTicketByRef
} from "../services/ticket.service.js";
import { updateTicketStatusSchema } from "../validators/ticket.validation.js";

export async function listTickets(
    _req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const tickets = await getTickets();

        res.json(tickets);
    } catch (error) {
        next(error);
    }
}

export async function getTicket(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const id = String(req.params.id);

        if (!id || !/^\d+$/.test(id)) {
            res.status(400).json({
                error: "El ID del ticket no es válido.",
            });
            return;
        }

        const ticket = await getTicketById(id);

        res.json(ticket);
    } catch (error) {
        next(error);
    }
}

export async function createTicketController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const ticket = await createTicket(req.body);

        res.status(201).json(ticket);
    } catch (error) {
        next(error);
    }
}

export async function updateTicket(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const id = String(req.params.id);

        if (!/^\d+$/.test(id)) {
            res.status(400).json({
                error: "El ID del ticket no es válido.",
            });
            return;
        }

        const result = updateTicketStatusSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                error: "El estado enviado no es válido.",
                details: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
            return;
        }

        const ticket = await updateTicketStatus(
            id,
            result.data.status
        );

        res.json(ticket);
    } catch (error) {
        next(error);
    }
}

export async function getTicketByReference(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const ref = String(req.params.ref).trim();

        if (!/^TS\d{4}-\d{4}$/.test(ref)) {
            res.status(400).json({
                error: "La referencia del ticket no es válida.",
            });
            return;
        }

        const ticket = await getTicketByRef(ref);

        res.json(ticket);
    } catch (error) {
        next(error);
    }
}