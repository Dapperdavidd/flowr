// Centralized, validated environment config. Importing "dotenv/config" here
// loads backend/.env once for the whole process.
import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

type SuiNetwork = "mainnet" | "testnet" | "devnet" | "localnet";

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  network: (process.env.SUI_NETWORK ?? "testnet") as SuiNetwork,
  packageId: required("PACKAGE_ID"),
  port: Number(process.env.PORT ?? 4000),
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS ?? 3000),
};
