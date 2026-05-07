import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { asyncHandler, HttpError } from "../http.js";
import { copyMonthFromSource, createMonth, deleteById, deleteMonth, exportMonthWorkbook, exportTransactionsCsv, getAnnualSummary, getDashboardPayload, getMonthDetail, getMonthList, getSettingsData, importWorkbookBuffer, saveGoal, saveIncome, saveNamedBudgetRow, savePlannedPayment, saveTransaction, updateMonth, upsertCategory } from "../finance-db.js";
import { analyzeWorkbookFromBuffer } from "../excel.js";
const upload = multer({ storage: multer.memoryStorage() });
export const financeRouter = Router();
const idParam = z.object({ id: z.coerce.number().int().positive() });
financeRouter.get("/months", asyncHandler(async (_req, res) => {
    res.json(await getMonthList());
}));
financeRouter.get("/months/:id", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    res.json(await getMonthDetail(id));
}));
financeRouter.post("/months", asyncHandler(async (req, res) => {
    const payload = z.object({
        year: z.number().int().min(2020).max(2100),
        monthNumber: z.number().int().min(1).max(12),
        name: z.string().min(2),
        periodStartDate: z.string().min(10),
        periodEndDate: z.string().min(10)
    }).refine((value) => value.periodEndDate >= value.periodStartDate, {
        message: "La fecha final no puede ser anterior a la fecha inicial",
        path: ["periodEndDate"]
    }).parse(req.body);
    res.status(201).json(await createMonth(payload));
}));
financeRouter.put("/months/:id", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    const payload = z.object({
        name: z.string().min(2),
        periodStartDate: z.string().min(10),
        periodEndDate: z.string().min(10)
    }).refine((value) => value.periodEndDate >= value.periodStartDate, {
        message: "La fecha final no puede ser anterior a la fecha inicial",
        path: ["periodEndDate"]
    }).parse(req.body);
    res.json(await updateMonth({ id, ...payload }));
}));
financeRouter.delete("/months/:id", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    await deleteMonth(id);
    res.status(204).end();
}));
financeRouter.post("/months/:id/copy", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    const payload = z.object({ sourceMonthId: z.number().int().positive() }).parse(req.body);
    res.json(await copyMonthFromSource(payload.sourceMonthId, id));
}));
financeRouter.get("/dashboard/:id", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    res.json(await getDashboardPayload(id));
}));
financeRouter.get("/annual/:year", asyncHandler(async (req, res) => {
    const year = z.coerce.number().int().parse(req.params.year);
    res.json(await getAnnualSummary(year));
}));
financeRouter.get("/settings", asyncHandler(async (_req, res) => {
    res.json(await getSettingsData());
}));
financeRouter.post("/categories", asyncHandler(async (req, res) => {
    const payload = z.object({
        name: z.string().min(2),
        type: z.enum(["planned_payment", "monthly_budget", "saving", "debt", "income", "uncategorized"]),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        isRecurrent: z.boolean().default(false)
    }).parse(req.body);
    res.status(201).json({ id: await upsertCategory(payload) });
}));
financeRouter.post("/goals", asyncHandler(async (req, res) => {
    const payload = z.object({
        id: z.number().int().positive().optional(),
        name: z.string().min(2),
        targetAmount: z.number().positive(),
        currentAmount: z.number().nonnegative(),
        targetDate: z.string().nullable(),
        status: z.string().default("active")
    }).parse(req.body);
    res.status(201).json({ id: await saveGoal(payload) });
}));
financeRouter.post("/income-items", asyncHandler(async (req, res) => {
    const payload = z.object({
        id: z.number().int().positive().optional(),
        monthId: z.number().int().positive(),
        name: z.string().min(2),
        incomeDate: z.string().nullable(),
        expectedAmount: z.number().nonnegative(),
        realAmount: z.number().nonnegative(),
        financialMonthStart: z.string().nullable()
    }).parse(req.body);
    res.status(201).json({ id: await saveIncome(payload) });
}));
financeRouter.post("/planned-payments", asyncHandler(async (req, res) => {
    const payload = z.object({
        id: z.number().int().positive().optional(),
        monthId: z.number().int().positive(),
        categoryName: z.string().min(2),
        scheduledDate: z.string().nullable(),
        budgetAmount: z.number().nonnegative(),
        completed: z.boolean().default(false)
    }).parse(req.body);
    res.status(201).json({ id: await savePlannedPayment(payload) });
}));
for (const table of ["monthly_budget_items", "savings_items", "debt_items"]) {
    financeRouter.post(`/${table}`, asyncHandler(async (req, res) => {
        const payload = z.object({
            id: z.number().int().positive().optional(),
            monthId: z.number().int().positive(),
            categoryName: z.string().min(2),
            budgetAmount: z.number().nonnegative()
        }).parse(req.body);
        res.status(201).json({ id: await saveNamedBudgetRow(table, payload) });
    }));
}
financeRouter.post("/transactions", asyncHandler(async (req, res) => {
    const payload = z.object({
        id: z.number().int().positive().optional(),
        monthId: z.number().int().positive(),
        occurredAt: z.string().min(10),
        totalAmount: z.number().refine((value) => value >= 0, "No se permiten montos negativos salvo ajustes futuros"),
        categoryName: z.string().nullable(),
        description: z.string().nullable()
    }).parse(req.body);
    res.status(201).json({ id: await saveTransaction(payload) });
}));
financeRouter.delete("/:table/:id", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    const table = String(req.params.table);
    const allowed = ["income_items", "planned_payments", "monthly_budget_items", "savings_items", "debt_items", "transactions", "financial_goals"];
    if (!allowed.includes(table))
        throw new HttpError(400, "Tabla no permitida");
    await deleteById(table, id);
    res.status(204).end();
}));
financeRouter.post("/excel/analyze", upload.single("file"), asyncHandler((req, res) => {
    if (!req.file)
        throw new HttpError(400, "Archivo requerido");
    res.json(analyzeWorkbookFromBuffer(req.file.buffer, req.file.originalname));
}));
financeRouter.post("/excel/import", upload.single("file"), asyncHandler(async (req, res) => {
    if (!req.file)
        throw new HttpError(400, "Archivo requerido");
    res.json(await importWorkbookBuffer(req.file.buffer));
}));
financeRouter.get("/export/:id.xlsx", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    const buffer = await exportMonthWorkbook(id);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename=mes-${id}.xlsx`);
    res.send(Buffer.from(buffer));
}));
financeRouter.get("/export/:id.csv", asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=transacciones-${id}.csv`);
    res.send(await exportTransactionsCsv(id));
}));
