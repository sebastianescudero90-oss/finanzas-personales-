import { existsSync } from "node:fs";
import { importWorkbookFile } from "./finance-db.js";

const path = "C:/Users/sescudero/Downloads/PLANEADOR MENSUAL 2026.xlsx";

if (!existsSync(path)) {
  throw new Error(`No se encontro el archivo base en ${path}`);
}

const result = await importWorkbookFile(path);
console.log(JSON.stringify(result, null, 2));
