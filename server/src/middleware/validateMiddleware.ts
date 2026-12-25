import { Request, Response, NextFunction } from 'express';
import { AnyZodObject } from 'zod';

export const validate =
  (schema: AnyZodObject, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse(req[source]);
    if (source === 'body') {
      req.body = parsed;
    } else if (source === 'query') {
      req.query = parsed;
    } else {
      req.params = parsed;
    }
    next();
  };
