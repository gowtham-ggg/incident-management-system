import type { NextFunction, Request, Response } from "express";
import type { AnyZodObject, ZodEffects } from "zod";

type ValidatableSchema = AnyZodObject | ZodEffects<AnyZodObject>;

export const validate =
  (schema: ValidatableSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    req.body = schema.parse(req.body);
    next();
  };
