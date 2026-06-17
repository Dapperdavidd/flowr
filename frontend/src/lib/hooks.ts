// Data + transaction hooks. Reads come from the backend index (fast, shaped)
// and from chain (live balance via dapp-kit); writes go through the wallet.
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
  useSuiClientQuery,
} from "@mysten/dapp-kit";
import type { Transaction } from "@mysten/sui/transactions";
import { api } from "./api";
import { BACKEND_WS, EXPLORER } from "../config";
import { useToast } from "../components/Toast";

const REFETCH = 15_000;

/** The connected user's FlowrWallet + active rule (from the indexer). */
export function useFlowrWallet() {
  const account = useCurrentAccount();
  return useQuery({
    queryKey: ["wallet", account?.address],
    enabled: !!account?.address,
    queryFn: () => api.walletByOwner(account!.address),
    refetchInterval: REFETCH,
  });
}

export function usePayments(walletId: string | undefined) {
  return useQuery({
    queryKey: ["payments", walletId],
    enabled: !!walletId,
    queryFn: () => api.payments(walletId!),
    refetchInterval: REFETCH,
  });
}

export function useRecipientEscrows(address: string | undefined) {
  return useQuery({
    queryKey: ["escrows", "recipient", address],
    enabled: !!address,
    queryFn: () => api.recipientEscrows(address!),
    refetchInterval: REFETCH,
  });
}

export function useEscrow(id: string | undefined) {
  return useQuery({
    queryKey: ["escrow", id],
    enabled: !!id,
    queryFn: () => api.escrow(id!),
    refetchInterval: 5_000,
  });
}

/** Live on-chain SUI balance for an address (MIST string in .totalBalance). */
export function useSuiBalance(address: string | undefined) {
  return useSuiClientQuery(
    "getBalance",
    { owner: address ?? "" },
    { enabled: !!address, refetchInterval: REFETCH },
  );
}

/** Subscribe to backend WebSocket; refresh queries when events arrive. */
export function useLiveEvents() {
  const qc = useQueryClient();
  useEffect(() => {
    let ws: WebSocket | null = null;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout>;
    const connect = () => {
      try {
        ws = new WebSocket(BACKEND_WS);
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg?.type && msg.type !== "CONNECTED") qc.invalidateQueries();
          } catch {
            /* ignore malformed */
          }
        };
        ws.onclose = () => {
          if (!stopped) retry = setTimeout(connect, 2000);
        };
        ws.onerror = () => ws?.close();
      } catch {
        if (!stopped) retry = setTimeout(connect, 2000);
      }
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      ws?.close();
    };
  }, [qc]);
}

/**
 * Run a Transaction with full toast lifecycle + query invalidation.
 * Returns the executed result (incl. digest) or throws.
 */
export function useRunTx() {
  const { mutateAsync } = useSignAndExecuteTransaction();
  const client = useSuiClient();
  const toast = useToast();
  const qc = useQueryClient();

  return async function runTx(
    tx: Transaction,
    opts: { pending?: string; success?: string } = {},
  ): Promise<{ digest: string }> {
    const id = toast.push({ kind: "info", message: opts.pending ?? "Awaiting signature…" });
    try {
      const res = await mutateAsync({ transaction: tx });
      // Wait until the fullnode has indexed it so subsequent reads are fresh.
      await client.waitForTransaction({ digest: res.digest });
      toast.update(id, {
        kind: "success",
        message: opts.success ?? "Transaction confirmed",
        link: { label: "View on explorer", href: EXPLORER.tx(res.digest) },
      });
      // Give the backend indexer a beat, then refresh everything.
      setTimeout(() => qc.invalidateQueries(), 1500);
      return { digest: res.digest };
    } catch (e) {
      const message = e instanceof Error ? e.message : "Transaction failed";
      toast.update(id, { kind: "error", message });
      throw e;
    }
  };
}
