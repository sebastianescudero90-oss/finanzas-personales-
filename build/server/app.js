import cors from "cors";
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "./db.js";
import { migrateFinance, ensureLocalUser } from "./finance-db.js";
import { handleError } from "./http.js";
import { financeRouter } from "./routes/finance.routes.js";
await migrate();
await migrateFinance();
await ensureLocalUser();
export function createApp(options = {}) {
    const app = express();
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const distClientPath = path.resolve(__dirname, "../../dist");
    const distIndexPath = path.join(distClientPath, "index.html");
    app.use(cors());
    app.use(express.json({ limit: "10mb" }));
    app.get("/api/health", (_req, res) => {
        res.json({ ok: true });
    });
    app.use("/api", financeRouter);
    if (options.serveStatic && existsSync(distClientPath)) {
        app.use(express.static(distClientPath));
        app.get(/^(?!\/api).*/, (_req, res) => {
            res.sendFile(distIndexPath);
        });
    }
    app.use(handleError);
    return app;
}
