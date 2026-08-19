import { Router } from "express";
import {
    listThirdParties,
    getThirdParty,
    createThirdPartyController,
    searchThirdParty
} from "../controllers/thirdparty.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createThirdPartySchema } from "../validators/thirdparty.validator.js";
const router = Router();

router.get("/", listThirdParties);
router.get("/search", searchThirdParty);
router.get("/:id", getThirdParty);
router.post(
    "/",
    validate(createThirdPartySchema),
    createThirdPartyController
);

export default router;