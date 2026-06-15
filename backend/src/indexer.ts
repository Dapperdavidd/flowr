// The indexer: cursor-based polling of on-chain events.
//
// Sui deprecated WebSocket event subscriptions on public fullnodes, so instead
// we periodically ask `queryEvents` for anything new since our last cursor,
// persist the cursor (per module), and project each event into our tables.
// On restart we resume from the saved cursor instead of replaying history.
import type { SuiEvent } from "@mysten/sui/client";
import { suiClient } from "./sui";
import { prisma } from "./db";
import { env } from "./env";
import { broadcast } from "./ws";

const MODULES = ["flowr_wallet", "split_rule", "escrow_vault"] as const;
type ModuleName = (typeof MODULES)[number];

type EventCursor = { txDigest: string; eventSeq: string };

async function loadCursor(module: ModuleName): Promise<EventCursor | null> {
  const row = await prisma.cursor.findUnique({ where: { module } });
  return row ? { txDigest: row.txDigest, eventSeq: row.eventSeq } : null;
}

async function saveCursor(module: ModuleName, cursor: EventCursor): Promise<void> {
  await prisma.cursor.upsert({
    where: { module },
    create: { module, ...cursor },
    update: cursor,
  });
}

/** Page through every new event for one module, oldest first. */
async function pollModule(module: ModuleName): Promise<void> {
  let cursor = await loadCursor(module);

  for (;;) {
    const page = await suiClient.queryEvents({
      query: { MoveEventModule: { package: env.packageId, module } },
      cursor,
      order: "ascending",
      limit: 50,
    });

    for (const ev of page.data) {
      try {
        await handleEvent(ev);
      } catch (e) {
        console.error(`[indexer] failed to handle ${ev.type}:`, e);
      }
    }

    if (page.nextCursor) {
      cursor = page.nextCursor;
      await saveCursor(module, page.nextCursor);
    }
    if (!page.hasNextPage) break;
  }
}

/** Project a single on-chain event into our local tables + push to clients. */
async function handleEvent(ev: SuiEvent): Promise<void> {
  const name = ev.type.split("::").pop(); // "WalletCreated", "SplitExecuted", ...
  const json = ev.parsedJson as Record<string, any>;
  const txDigest = ev.id.txDigest;
  const timestampMs = ev.timestampMs ? BigInt(ev.timestampMs) : 0n;

  switch (name) {
    case "WalletCreated":
      await prisma.wallet.upsert({
        where: { id: json.wallet_id },
        create: { id: json.wallet_id, owner: json.owner, createdAtMs: timestampMs, txDigest },
        update: {},
      });
      break;

    case "RuleCreated": {
      const fields = await fetchRuleFields(json.rule_id);
      await prisma.rule.upsert({
        where: { id: json.rule_id },
        create: { id: json.rule_id, walletId: json.wallet_id, owner: json.owner, txDigest, ...fields },
        update: fields,
      });
      await prisma.wallet.updateMany({
        where: { id: json.wallet_id },
        data: { splitRuleActive: true },
      });
      break;
    }

    case "SplitExecuted":
      await prisma.payment.upsert({
        where: { txDigest },
        create: {
          ruleId: json.rule_id,
          walletId: json.wallet_id,
          payer: json.payer,
          total: BigInt(json.total),
          taxAmt: BigInt(json.tax_amt),
          savingsAmt: BigInt(json.savings_amt),
          liquidAmt: BigInt(json.liquid_amt),
          timestampMs,
          txDigest,
        },
        update: {},
      });
      break;

    case "EscrowLocked": {
      const milestone = await fetchEscrowMilestone(json.vault_id);
      await prisma.escrow.upsert({
        where: { id: json.vault_id },
        create: {
          id: json.vault_id,
          payer: json.payer,
          recipient: json.recipient,
          amount: BigInt(json.amount),
          milestone,
          released: false,
          lockedAtMs: timestampMs,
          txDigest,
        },
        update: {},
      });
      break;
    }

    case "EscrowReleased":
      await prisma.escrow.updateMany({
        where: { id: json.vault_id },
        data: { released: true, releasedAtMs: timestampMs },
      });
      break;

    default:
      return; // event we don't track — ignore, don't broadcast
  }

  broadcast({ type: name, payload: json, txDigest, timestampMs: timestampMs.toString() });
  console.log(`[indexer] ${name} @ ${txDigest}`);
}

// --- Enrichment: some events don't carry every field, so we read the object.

async function fetchRuleFields(ruleId: string) {
  const obj = await suiClient.getObject({ id: ruleId, options: { showContent: true } });
  const f = ((obj.data?.content as any)?.fields ?? {}) as Record<string, any>;
  return {
    taxBps: Number(f.tax_bps ?? 0),
    savingsBps: Number(f.savings_bps ?? 0),
    liquidBps: Number(f.liquid_bps ?? 0),
    taxAddress: String(f.tax_address ?? ""),
    savingsAddress: String(f.savings_address ?? ""),
  };
}

async function fetchEscrowMilestone(vaultId: string): Promise<string> {
  try {
    const obj = await suiClient.getObject({ id: vaultId, options: { showContent: true } });
    const m = ((obj.data?.content as any)?.fields ?? {}).milestone;
    if (Array.isArray(m)) return Buffer.from(m).toString("utf8");
    if (typeof m === "string") return m;
    return "";
  } catch {
    return "";
  }
}

/** Start the poll loop: one immediate pass, then every POLL_INTERVAL_MS. */
export async function startIndexer(): Promise<void> {
  console.log(`[indexer] watching ${env.packageId} on ${env.network}`);
  const tick = async () => {
    for (const m of MODULES) {
      try {
        await pollModule(m);
      } catch (e) {
        console.error(`[indexer] poll error (${m}):`, e);
      }
    }
  };
  await tick();
  setInterval(tick, env.pollIntervalMs);
}
