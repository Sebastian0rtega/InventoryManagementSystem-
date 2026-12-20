import { Request, Response, NextFunction } from "express";
import * as dashboardService from "../services/dashboardService";
import { UnauthorizedError } from "../utils/errors";
import type { DashboardQuery } from "../validators/dashboard";

export const summary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError("No autenticado.");
    }
    const query = req.query as unknown as DashboardQuery;
    const result = await dashboardService.getDashboardSummary(query, req.user);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const exportExcel = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new UnauthorizedError("No autenticado.");
    }
    const query = req.query as unknown as DashboardQuery;
    const { buffer, filename } = await dashboardService.buildDashboardExcel(
      query,
      req.user,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
};
