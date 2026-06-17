// Typed client for the Flowr backend indexer (REST). Shapes mirror the
// Prisma models; BigInt fields arrive as strings (BigInt-safe serialization).
import { BACKEND_URL } from "../config";

export type Wallet = {
  id: string;
  owner: string;
  splitRuleActive: boolean;
  createdAtMs: string | null;
  txDigest: string;
};

export type Rule = {
  id: string;
  walletId: string;
  owner: string;
  taxBps: number;
  savingsBps: number;
  liquidBps: number;
  taxAddress: string;
  savingsAddress: string;
  txDigest: string;
};

export type Payment = {
  id: number;
  ruleId: string;
  walletId: string;
  payer: string;
  total: string;
  taxAmt: string;
  savingsAmt: string;
  liquidAmt: string;
  timestampMs: string;
  txDigest: string;
};

export type Escrow = {
  id: string;
  payer: string;
  recipient: string;
  amount: string;
  milestone: string;
  released: boolean;
  lockedAtMs: string | null;
  releasedAtMs: string | null;
  txDigest: string;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

export const api = {
  walletByOwner: (owner: string) => get<{ wallet: Wallet | null; rule: Rule | null }>(`/wallets/${owner}`),
  payments: (walletId: string) => get<Payment[]>(`/wallets/${walletId}/payments`),
  escrow: (id: string) => get<Escrow>(`/escrows/${id}`),
  recipientEscrows: (address: string) => get<Escrow[]>(`/recipients/${address}/escrows`),
};
