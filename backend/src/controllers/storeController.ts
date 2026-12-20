import { Request, Response, NextFunction } from "express";
import * as storeService from "../services/storeService";
import { UnauthorizedError, ValidationError } from "../utils/errors";

export const list = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError("No autenticado.");
    }
    const stores = await storeService.listStores(req.user);
    res.status(200).json(stores);
  } catch (err) {
    next(err);
  }
};

export const get = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError("No autenticado.");
    }
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      throw new ValidationError("Invalid request data", [
        "El ID debe ser un número entero válido.",
      ]);
    }
    const store = await storeService.getStoreById(id, req.user);
    res.status(200).json(store);
  } catch (err) {
    next(err);
  }
};
