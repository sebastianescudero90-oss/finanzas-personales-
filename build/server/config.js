import "dotenv/config";
const isVercel = Boolean(process.env.VERCEL);
export const config = {
    host: process.env.HOST ?? "0.0.0.0",
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret-change-me",
    postgresUrl: process.env.SUPABASE_DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL ?? "",
    databaseSsl: process.env.DATABASE_SSL !== "false",
    databasePath: process.env.DATABASE_PATH ?? (isVercel ? "/tmp/finance.db" : "./data/finance.db"),
    seedDatabasePath: process.env.SEED_DATABASE_PATH ?? (isVercel ? "./data/finance.db" : "")
};
