// Standalone public page reached via a shared escrow link.
//  - /e/new?to&amount&milestone  → client reviews + locks funds (creates a vault)
//  - /e/:vaultId                 → shows vault status; payer can release
import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ConnectButton, useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { Icon } from "../components/Icon";
import { Button } from "../components/ui";
import { useEscrow, useRunTx } from "../lib/hooks";
import { buildLockPayment, buildRelease } from "../lib/tx";
import { formatSui, suiToMist, truncateAddress } from "../lib/format";
import { EXPLORER } from "../config";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-margin-mobile py-xl">
      <h1 className="font-display text-h1 tracking-tight text-primary mb-lg">flowr</h1>
      <div className="w-full max-w-[440px] bg-[#10141B] border border-outline-variant rounded-lg p-lg">
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-md">
      <div className="font-label text-on-surface-variant uppercase tracking-widest mb-xs">{label}</div>
      <div className="font-mono-data text-on-surface">{children}</div>
    </div>
  );
}

export function EscrowLinkPage() {
  const { vaultId } = useParams();
  const [params] = useSearchParams();
  const account = useCurrentAccount();
  const client = useSuiClient();
  const runTx = useRunTx();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const escrowQ = useEscrow(vaultId);

  // ---- LOCK mode (/e/new) ----
  if (!vaultId) {
    const to = params.get("to") ?? "";
    const amount = params.get("amount") ?? "";
    const milestone = params.get("milestone") ?? "";

    if (!to || !amount) {
      return (
        <Shell>
          <div className="flex items-center gap-sm text-danger">
            <Icon name="error" /> This escrow link is invalid or incomplete.
          </div>
        </Shell>
      );
    }

    async function lock() {
      setBusy(true);
      try {
        const { digest } = await runTx(
          buildLockPayment({ recipient: to, milestone, amountMist: suiToMist(Number(amount)) }),
          { pending: "Locking funds…", success: "Funds locked in escrow" },
        );
        const tb = await client.getTransactionBlock({ digest, options: { showObjectChanges: true } });
        const created = tb.objectChanges?.find(
          (c) => c.type === "created" && c.objectType.includes("::escrow_vault::EscrowVault"),
        );
        if (created && "objectId" in created) navigate(`/e/${created.objectId}`);
      } catch {
        /* toast shown */
      } finally {
        setBusy(false);
      }
    }

    return (
      <Shell>
        <h2 className="font-h2 text-h2 text-on-surface mb-lg">Escrow payment request</h2>
        <Field label="To (recipient)">{truncateAddress(to, 10, 8)}</Field>
        <Field label="Amount">
          <span className="text-display">{Number(amount).toLocaleString()} SUI</span>
        </Field>
        {milestone && <Field label="Milestone">{milestone}</Field>}
        <p className="font-body text-label text-on-surface-variant mb-lg">
          Funds are held by the contract until released — neither party can touch them in between.
        </p>
        {account ? (
          <Button className="w-full h-12" icon="lock" loading={busy} onClick={lock}>
            Lock funds
          </Button>
        ) : (
          <div className="[&_button]:!w-full [&_button]:!justify-center">
            <ConnectButton connectText="Connect wallet to continue" />
          </div>
        )}
      </Shell>
    );
  }

  // ---- VAULT mode (/e/:vaultId) ----
  if (escrowQ.isLoading) {
    return (
      <Shell>
        <div className="animate-pulse space-y-md">
          <div className="h-4 w-24 bg-surface-container-high/60 rounded" />
          <div className="h-8 w-40 bg-surface-container-high/60 rounded" />
          <div className="h-10 w-full bg-surface-container-high/60 rounded" />
        </div>
      </Shell>
    );
  }
  const escrow = escrowQ.data;
  if (!escrow) {
    return (
      <Shell>
        <div className="flex items-center gap-sm text-danger">
          <Icon name="error" /> This escrow link is invalid or expired.
        </div>
      </Shell>
    );
  }

  const isPayer = account?.address === escrow.payer;

  async function release() {
    setBusy(true);
    try {
      await runTx(buildRelease({ vaultId: vaultId! }), { pending: "Releasing…", success: "Funds released" });
    } catch {
      /* toast shown */
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      {escrow.released ? (
        <div className="flex flex-col items-center text-center py-md">
          <Icon name="check_circle" className="text-success text-[40px] mb-sm" />
          <h2 className="font-h2 text-h2 text-on-surface mb-xs">Funds released</h2>
          <p className="font-mono-data text-display text-on-surface mb-md">{formatSui(escrow.amount)} SUI</p>
          <a className="font-label text-primary hover:underline" href={EXPLORER.object(escrow.id)} target="_blank" rel="noreferrer">
            View vault on explorer
          </a>
        </div>
      ) : (
        <>
          <h2 className="font-h2 text-h2 text-on-surface mb-lg">Escrow vault</h2>
          <Field label="Amount">
            <span className="text-display">{formatSui(escrow.amount)} SUI</span>
          </Field>
          <Field label="Recipient">{truncateAddress(escrow.recipient, 10, 8)}</Field>
          {escrow.milestone && <Field label="Milestone">{escrow.milestone}</Field>}
          <Field label="Status">
            <span className="text-amber-500">Locked — awaiting release</span>
          </Field>

          {!account ? (
            <div className="[&_button]:!w-full [&_button]:!justify-center mt-md">
              <ConnectButton connectText="Connect wallet" />
            </div>
          ) : isPayer ? (
            <>
              <Button variant="danger" className="w-full h-12 mt-sm" icon="lock_open" loading={busy} onClick={release}>
                Release funds
              </Button>
              <p className="font-body text-label text-on-surface-variant mt-sm text-center">
                Releasing is final and cannot be undone.
              </p>
            </>
          ) : (
            <p className="font-body text-label text-on-surface-variant mt-md text-center">
              Only the payer can release these funds.
            </p>
          )}
        </>
      )}
    </Shell>
  );
}
