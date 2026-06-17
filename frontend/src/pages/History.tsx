import { useState } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { Card, Badge, EmptyState, Skeleton } from "../components/ui";
import { Icon } from "../components/Icon";
import { FlowBar } from "../components/FlowBar";
import { useFlowrWallet, usePayments, useRecipientEscrows } from "../lib/hooks";
import { formatSui, relativeTime, truncateAddress } from "../lib/format";
import { EXPLORER } from "../config";

type Filter = "all" | "splits" | "escrow";

type Item =
  | { kind: "split"; time: number; amount: string; counterparty: string; txDigest: string; tax: string; savings: string; liquid: string }
  | { kind: "escrow"; time: number; amount: string; counterparty: string; txDigest: string; milestone: string; released: boolean; id: string };

export function History() {
  const account = useCurrentAccount();
  const walletQ = useFlowrWallet();
  const wallet = walletQ.data?.wallet ?? null;
  const paymentsQ = usePayments(wallet?.id);
  const escrowsQ = useRecipientEscrows(account?.address);
  const [filter, setFilter] = useState<Filter>("all");

  const items: Item[] = [
    ...(paymentsQ.data ?? []).map<Item>((p) => ({
      kind: "split",
      time: Number(p.timestampMs),
      amount: p.total,
      counterparty: p.payer,
      txDigest: p.txDigest,
      tax: p.taxAmt,
      savings: p.savingsAmt,
      liquid: p.liquidAmt,
    })),
    ...(escrowsQ.data ?? []).map<Item>((e) => ({
      kind: "escrow",
      time: Number(e.lockedAtMs ?? 0),
      amount: e.amount,
      counterparty: e.payer,
      txDigest: e.txDigest,
      milestone: e.milestone,
      released: e.released,
      id: e.id,
    })),
  ].sort((a, b) => b.time - a.time);

  const filtered = items.filter((i) =>
    filter === "all" ? true : filter === "splits" ? i.kind === "split" : i.kind === "escrow",
  );

  const loading = paymentsQ.isLoading || escrowsQ.isLoading;

  const TABS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "splits", label: "Splits" },
    { key: "escrow", label: "Escrow" },
  ];

  return (
    <>
      <header className="mb-xl flex flex-col md:flex-row md:items-center md:justify-between gap-md">
        <h1 className="font-h1 text-h1 text-on-surface">Activity</h1>
        <div className="inline-flex bg-surface-container-low border border-outline-variant rounded-lg p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`px-md py-1.5 rounded font-label transition-colors ${
                filter === t.key ? "bg-primary-container/15 text-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <Card>
        {loading ? (
          <div className="p-lg space-y-md">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            title={filter === "escrow" ? "No escrow activity yet" : filter === "splits" ? "No splits yet" : "No activity yet"}
            subtitle="On-chain events will appear here in real time."
          />
        ) : (
          <div className="divide-y divide-outline-variant/30">
            {filtered.map((i) => (
              <div
                key={i.txDigest}
                className="px-lg py-md flex flex-wrap md:flex-nowrap items-center gap-md group hover:bg-surface-container-low/30 transition-colors"
              >
                <div className="w-full md:w-28">
                  {i.kind === "split" ? (
                    <Badge className="bg-primary/10 text-primary">SPLIT</Badge>
                  ) : (
                    <Badge className={i.released ? "bg-savings/10 text-savings" : "bg-amber-500/10 text-amber-500"}>
                      {i.released ? "ESCROW ✓" : "ESCROW LOCK"}
                    </Badge>
                  )}
                </div>
                <div className="flex-1 min-w-[120px]">
                  <div className="font-mono-data text-on-surface text-lg">{formatSui(i.amount)} SUI</div>
                  <div className="text-label text-on-surface-variant uppercase">{truncateAddress(i.counterparty)}</div>
                </div>
                <div className="hidden md:block flex-1 max-w-[200px]">
                  {i.kind === "split" ? (
                    <FlowBar taxBps={Number(i.tax)} savingsBps={Number(i.savings)} liquidBps={Number(i.liquid)} showLegend={false} thin />
                  ) : (
                    <span className="text-label text-on-surface-variant italic">{i.milestone || "—"}</span>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-label text-on-surface-variant" title={new Date(i.time).toLocaleString()}>
                    {relativeTime(i.time)}
                  </div>
                  <a
                    href={EXPLORER.tx(i.txDigest)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-data text-[10px] text-outline opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1"
                  >
                    {truncateAddress(i.txDigest, 6, 4)}
                    <Icon name="open_in_new" className="text-[12px]" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
