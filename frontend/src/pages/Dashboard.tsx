import { Link } from "react-router-dom";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { Icon } from "../components/Icon";
import { Card, CardHeader, Button, EmptyState, Skeleton, CopyButton, Badge } from "../components/ui";
import { FlowBar } from "../components/FlowBar";
import { StatCard } from "../components/StatCard";
import { useFlowrWallet, usePayments, useRunTx } from "../lib/hooks";
import { buildInitialize } from "../lib/tx";
import { formatSui, relativeTime, truncateAddress } from "../lib/format";
import { EXPLORER } from "../config";

function sum(values: string[]): bigint {
  return values.reduce((acc, v) => acc + BigInt(v), 0n);
}

export function Dashboard() {
  const account = useCurrentAccount();
  const walletQ = useFlowrWallet();
  const wallet = walletQ.data?.wallet ?? null;
  const rule = walletQ.data?.rule ?? null;
  const paymentsQ = usePayments(wallet?.id);
  const payments = paymentsQ.data ?? [];
  const runTx = useRunTx();

  const liquid = sum(payments.map((p) => p.liquidAmt));
  const savings = sum(payments.map((p) => p.savingsAmt));
  const tax = sum(payments.map((p) => p.taxAmt));

  return (
    <>
      <header className="mb-xl flex flex-col items-start gap-xs">
        <h1 className="font-h1 text-h1 text-on-surface">Dashboard</h1>
        {account && (
          <div className="flex items-center gap-sm text-on-surface-variant">
            <span className="font-mono-data text-body">{truncateAddress(account.address)}</span>
            <CopyButton value={account.address} className="text-[16px]" />
          </div>
        )}
      </header>

      {/* No FlowrWallet yet → offer to create one */}
      {walletQ.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter mb-xl">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="p-lg">
              <Skeleton className="h-3 w-20 mb-md" />
              <Skeleton className="h-8 w-36" />
            </Card>
          ))}
        </div>
      ) : !wallet ? (
        <Card className="mb-xl">
          <EmptyState
            icon="account_balance_wallet"
            title="Create your Flowr wallet"
            subtitle="A one-time, on-chain object that anchors your rules and history. Free to create on testnet."
            action={
              <Button
                icon="add"
                onClick={() =>
                  runTx(buildInitialize(), {
                    pending: "Creating your wallet…",
                    success: "Flowr wallet created",
                  })
                }
              >
                Create wallet
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Bucket stat cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter mb-xl">
            <StatCard label="Liquid" dotClass="bg-liquid" amount={`${formatSui(liquid)} SUI`} sublabel="Spendable funds" icon="account_balance_wallet" />
            <StatCard label="Savings" dotClass="bg-savings" amount={`${formatSui(savings)} SUI`} sublabel="Set aside for goals" icon="savings" />
            <StatCard label="Tax" dotClass="bg-tax" amount={`${formatSui(tax)} SUI`} sublabel="Reserved for obligations" icon="account_balance" />
          </section>

          {/* Active rule */}
          <section className="mb-xl">
            <Card>
              <CardHeader
                title="Your split rule"
                action={
                  rule && (
                    <Link
                      to="/rules"
                      className="font-label text-primary border border-primary/20 px-md py-sm rounded hover:bg-primary/5 transition-colors"
                    >
                      Edit
                    </Link>
                  )
                }
              />
              <div className="p-lg">
                {rule ? (
                  <FlowBar taxBps={rule.taxBps} savingsBps={rule.savingsBps} liquidBps={rule.liquidBps} />
                ) : (
                  <EmptyState
                    icon="account_tree"
                    title="No rule set"
                    subtitle="Decide how every incoming payment should flow."
                    action={
                      <Link to="/rules">
                        <Button icon="add">Set up your split</Button>
                      </Link>
                    }
                  />
                )}
              </div>
            </Card>
          </section>

          {/* Recent activity */}
          <section className="mb-xl">
            <Card>
              <CardHeader
                title="Recent activity"
                action={
                  <Link to="/history" className="font-label text-on-surface-variant hover:text-on-surface transition-colors uppercase tracking-wider">
                    View all
                  </Link>
                }
              />
              {paymentsQ.isLoading ? (
                <div className="p-lg space-y-md">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : payments.length === 0 ? (
                <EmptyState
                  icon="receipt_long"
                  title="No payments yet"
                  subtitle="Share your address to get paid — splits will appear here in real time."
                  action={account && <CopyButton value={account.address} label="Copy address" className="font-label text-primary" />}
                />
              ) : (
                <div className="divide-y divide-outline-variant/30">
                  {payments.slice(0, 5).map((p) => (
                    <div
                      key={p.txDigest}
                      className="px-lg py-md flex flex-wrap md:flex-nowrap items-center gap-md group hover:bg-surface-container-low/30 transition-colors"
                    >
                      <div className="w-full md:w-24">
                        <Badge className="bg-primary/10 text-primary">SPLIT</Badge>
                      </div>
                      <div className="flex-1 min-w-[120px]">
                        <div className="font-mono-data text-on-surface text-lg">+{formatSui(p.total)} SUI</div>
                        <div className="text-label text-on-surface-variant uppercase">{truncateAddress(p.payer)}</div>
                      </div>
                      <div className="hidden md:block flex-1 max-w-[200px]">
                        {/* Proportions from actual split amounts (FlowBar normalizes by total). */}
                        <FlowBar
                          taxBps={Number(p.taxAmt)}
                          savingsBps={Number(p.savingsAmt)}
                          liquidBps={Number(p.liquidAmt)}
                          showLegend={false}
                          thin
                        />
                      </div>
                      <div className="text-right">
                        <div className="text-label text-on-surface-variant">{relativeTime(p.timestampMs)}</div>
                        <a
                          href={EXPLORER.tx(p.txDigest)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono-data text-[10px] text-outline opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1"
                        >
                          {truncateAddress(p.txDigest, 6, 4)}
                          <Icon name="open_in_new" className="text-[12px]" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </>
      )}
    </>
  );
}
