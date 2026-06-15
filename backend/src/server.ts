// REST API. Thin read-only layer over the local index so the frontend gets
// fast, shaped responses instead of crawling Sui RPC itself.
import express from "express";
import cors from "cors";
import { prisma } from "./db";

export function createServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // BigInt -> string when serializing JSON responses (MIST amounts are 64-bit).
  app.set("json replacer", (_key: string, value: unknown) =>
    typeof value === "bigint" ? value.toString() : value,
  );

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  // A user's wallet + active rule, by owner address.
  app.get("/wallets/:owner", async (req, res) => {
    const wallet = await prisma.wallet.findFirst({ where: { owner: req.params.owner } });
    const rule = wallet ? await prisma.rule.findFirst({ where: { walletId: wallet.id } }) : null;
    res.json({ wallet, rule });
  });

  // Payment history (SplitExecuted feed) for a wallet, newest first.
  app.get("/wallets/:walletId/payments", async (req, res) => {
    const payments = await prisma.payment.findMany({
      where: { walletId: req.params.walletId },
      orderBy: { timestampMs: "desc" },
    });
    res.json(payments);
  });

  // A single escrow vault by object ID (used by the shareable link).
  app.get("/escrows/:id", async (req, res) => {
    const escrow = await prisma.escrow.findUnique({ where: { id: req.params.id } });
    if (!escrow) {
      res.status(404).json({ error: "escrow not found" });
      return;
    }
    res.json(escrow);
  });

  // All escrows where an address is the recipient (freelancer's inbox).
  app.get("/recipients/:address/escrows", async (req, res) => {
    const escrows = await prisma.escrow.findMany({
      where: { recipient: req.params.address },
      orderBy: { lockedAtMs: "desc" },
    });
    res.json(escrows);
  });

  return app;
}
