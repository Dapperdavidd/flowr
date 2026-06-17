// PTB (Programmable Transaction Block) builders — one per on-chain action.
// These return a Transaction the wallet will sign & execute via dapp-kit.
import { Transaction } from "@mysten/sui/transactions";
import { TARGETS, SUI_TYPE } from "../config";

/** Create the user's FlowrWallet (flowr_wallet::initialize). */
export function buildInitialize(): Transaction {
  const tx = new Transaction();
  tx.moveCall({ target: TARGETS.initialize });
  return tx;
}

/** Create + share a SplitRule (split_rule::create_rule). */
export function buildCreateRule(p: {
  walletId: string;
  taxBps: number;
  savingsBps: number;
  liquidBps: number;
  taxAddress: string;
  savingsAddress: string;
}): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: TARGETS.createRule,
    arguments: [
      tx.object(p.walletId),
      tx.pure.u64(p.taxBps),
      tx.pure.u64(p.savingsBps),
      tx.pure.u64(p.liquidBps),
      tx.pure.address(p.taxAddress),
      tx.pure.address(p.savingsAddress),
    ],
  });
  return tx;
}

/**
 * Atomic split: peel `amountMist` off the gas coin and run it through a rule
 * (split_rule::execute_split). Mirrors PTB Flow 1.
 */
export function buildExecuteSplit(p: { ruleId: string; amountMist: bigint }): Transaction {
  const tx = new Transaction();
  const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(p.amountMist)]);
  tx.moveCall({
    target: TARGETS.executeSplit,
    typeArguments: [SUI_TYPE],
    arguments: [tx.object(p.ruleId), coin],
  });
  return tx;
}

/** Client locks funds into a new escrow vault (escrow_vault::lock_payment). */
export function buildLockPayment(p: {
  recipient: string;
  milestone: string;
  amountMist: bigint;
}): Transaction {
  const tx = new Transaction();
  const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(p.amountMist)]);
  const milestoneBytes = Array.from(new TextEncoder().encode(p.milestone));
  tx.moveCall({
    target: TARGETS.lockPayment,
    typeArguments: [SUI_TYPE],
    arguments: [tx.pure.address(p.recipient), tx.pure.vector("u8", milestoneBytes), coin],
  });
  return tx;
}

/** Payer releases a vault to its recipient (escrow_vault::release). */
export function buildRelease(p: { vaultId: string }): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: TARGETS.release,
    typeArguments: [SUI_TYPE],
    arguments: [tx.object(p.vaultId)],
  });
  return tx;
}
