import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { Card, CardHeader, Badge, EmptyState, Skeleton, CopyButton } from "../components/ui";
import { Icon } from "../components/Icon";
import { useRecipientEscrows } from "../lib/hooks";
import { formatSui, relativeTime } from "../lib/format";

export function Escrow() {
  const account = useCurrentAccount();
  const [amount, setAmount] = useState("");
  const [milestone, setMilestone] = useState("");
  const escrowsQ = useRecipientEscrows(account?.address);
  const escrows = escrowsQ.data ?? [];

  const link = useMemo(() => {
    if (!account || !amount || Number(amount) <= 0) return "";
    const params = new URLSearchParams({ to: account.address, amount, milestone });
    return `${window.location.origin}/e/new?${params.toString()}`;
  }, [account, amount, milestone]);

  return (
    <>
      <header className="mb-xl flex flex-col items-start gap-xs">
        <h1 className="font-h1 text-h1 text-on-surface">Request escrow</h1>
        <p className="font-body text-on-surface-variant">
          Lock client funds against a milestone. Release when the work is approved.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
        {/* Form + generated link */}
        <div className="space-y-lg">
          <Card className="p-lg space-y-md">
            <div>
              <label className="font-label text-on-surface-variant block mb-xs">Amount</label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-md pr-14 h-11 font-mono-data text-on-surface focus:border-primary focus:outline-none"
                />
                <span className="absolute right-md top-1/2 -translate-y-1/2 font-mono-data text-on-surface-variant text-sm">
                  SUI
                </span>
              </div>
            </div>
            <div>
              <label className="font-label text-on-surface-variant block mb-xs">Milestone description</label>
              <textarea
                value={milestone}
                onChange={(e) => setMilestone(e.target.value)}
                placeholder="e.g. Landing page design — final delivery"
                rows={3}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-sm font-body text-on-surface focus:border-primary focus:outline-none resize-none"
              />
            </div>
            <div>
              <label className="font-label text-on-surface-variant block mb-xs">Recipient (you)</label>
              <div className="flex items-center gap-sm bg-surface-container-low border border-outline-variant rounded-lg px-md h-11">
                <Icon name="lock" className="text-on-surface-variant text-[16px]" />
                <span className="font-mono-data text-on-surface text-sm truncate">
                  {account ? account.address : "—"}
                </span>
              </div>
            </div>
          </Card>

          {link && (
            <Card className="p-lg">
              <h2 className="font-h2 text-h2 text-on-surface mb-md">Share with your client</h2>
              <div className="flex flex-col md:flex-row gap-lg items-start">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&bgcolor=10141B&color=E2E2E8&qzone=1&data=${encodeURIComponent(link)}`}
                  alt="Escrow link QR code"
                  className="w-[160px] h-[160px] rounded-xl border border-outline-variant"
                />
                <div className="flex-1 min-w-0 space-y-sm">
                  <div className="flex items-center gap-sm bg-surface-container-low border border-outline-variant rounded-lg px-md h-11">
                    <span className="font-mono-data text-on-surface text-sm truncate flex-1">{link}</span>
                    <CopyButton value={link} className="text-on-surface-variant" />
                  </div>
                  <p className="font-body text-label text-on-surface-variant">
                    Your client opens this link, reviews the milestone, and locks the funds. You release
                    them when the work is approved.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Existing escrows */}
        <Card>
          <CardHeader title="Your escrows" />
          {escrowsQ.isLoading ? (
            <div className="p-lg space-y-md">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : escrows.length === 0 ? (
            <EmptyState icon="contract" title="No escrows yet" subtitle="Generate a link to request your first milestone payment." />
          ) : (
            <div className="divide-y divide-outline-variant/30">
              {escrows.map((e) => (
                <Link
                  key={e.id}
                  to={`/e/${e.id}`}
                  className="px-lg py-md flex items-center gap-md hover:bg-surface-container-low/30 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-mono-data text-on-surface">{formatSui(e.amount)} SUI</div>
                    <div className="text-label text-on-surface-variant truncate">{e.milestone || "—"}</div>
                  </div>
                  <Badge className={e.released ? "bg-savings/10 text-savings" : "bg-amber-500/10 text-amber-500"}>
                    {e.released ? "Released" : "Locked"}
                  </Badge>
                  <div className="text-right text-label text-on-surface-variant w-16">
                    {relativeTime(e.lockedAtMs)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
