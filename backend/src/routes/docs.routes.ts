import { Router } from "express";
import { docsController } from "../controllers/docs.controller";

export const docsRouter = Router();

docsRouter.get("/openapi.json", docsController.openApi.bind(docsController));
docsRouter.get("/docs", docsController.docs.bind(docsController));
