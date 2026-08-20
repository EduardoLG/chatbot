import { Router } from "express";
import {
    listTickets,
    getTicket,
    createTicketController,
    updateTicket,
    getTicketByReference
} from "../controllers/ticket.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createTicketSchema } from "../validators/ticket.validation.js";

const router = Router();

router.get("/", listTickets);

router.get("/ref/:ref", getTicketByReference);

router.get("/:id", getTicket);

router.post(
    "/",
    validate(createTicketSchema),
    createTicketController
);
router.patch("/:id", updateTicket);

export default router;