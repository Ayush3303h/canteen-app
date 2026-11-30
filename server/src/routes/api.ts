import { Router } from "express";
import { deleteItem, getItems, postItem, putItem } from "../controllers/itemController";
import { getDaily, getHome, getMonthly, getOneDay } from "../controllers/reportController";
import { getSales, putSales } from "../controllers/saleController";
import { asyncHandler } from "../middleware/http";

export const api = Router();

api.get("/items", asyncHandler(getItems));
api.post("/items", asyncHandler(postItem));
api.put("/items/:id", asyncHandler(putItem));
api.delete("/items/:id", asyncHandler(deleteItem));

api.get("/sales", asyncHandler(getSales));
api.put("/sales/:date", asyncHandler(putSales));

api.get("/reports/daily", asyncHandler(getDaily));
api.get("/reports/daily/:date", asyncHandler(getOneDay));
api.get("/reports/monthly", asyncHandler(getMonthly));
api.get("/dashboard", asyncHandler(getHome));
