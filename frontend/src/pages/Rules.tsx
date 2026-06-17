import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { Card, Button, CopyButton } from "../components/ui";
import { FlowBar } from "../components/FlowBar";
import { useFlowrWallet, useRunTx } from "../lib/hooks";
import { buildCreateRule } from "../lib/tx";
import { isSuiAddress } from "../lib/format";

type Bucket = "tax" | "savings" | "liquid";
const COLOR: Record<Bucket, string> = { tax: "#FFBF00", savings: "#4ADE80", liquid: "#38BDF8" };
const EXAMPLE = 1000; // SUI

export function Rules() {
  const account = useCurrentAccount();
  const walletQ = useFlowrWallet();
  const wallet = walletQ.data?.wallet ?? null;
  const rule = walletQ.data?.rule ?? null;
  const runTx = useRunTx();
  const navigate = useNavigate();

  const [pct, setPct] = useState<Record<Bucket, number>>({ tax: 30, savings: 20, liquid: 50 });
  const [taxAddr, setTaxAddr] = useState("");
  const [savingsAddr, setSavingsAddr] = useState("");
  const [saving, setSaving] = useState(false);

  // Pre-fill from an existing rule, or default addresses to the user's wallet.
  useEffect(() => {
    if (rule) {
      setPct({ tax: rule.taxBps / 100, savings: rule.savingsBps / 100, liquid: rule.liquidBps / 100 });
      setTaxAddr(rule.taxAddress);
      setSavingsAddr(rule.savingsAddress);
    } else if (account) {
      setTaxAddr((a) => a || account.address);
      setSavingsAddr((a) => a || account.address);
    }
  }, [rule, account]);

  const total = pct.tax + pct.savings + pct.liquid;
  const valid = total === 100 && isSuiAddress(taxAddr) && isSuiAddress(savingsAddr) && !!wallet;

  const setBucket = (b: Bucket, v: number) => setPct((p) => ({ ...p, [b]: Math.max(0, Math.min(100, v)) }));

  async function save() {
    if (!wallet || !valid) return;
    setSaving(true);
    try {
      await runTx(
        buildCreateRule({
          walletId: wallet.id,
          taxBps: pct.tax * 100,
          savingsBps: pct.savings * 100,
          liquidBps: pct.liquid * 100,
          taxAddress: taxAddr.trim(),
          savingsAddress: savingsAddr.trim(),
        }),
        { pending: "Awaiting signature…", success: "Split rule saved" },
      );
      navigate("/");
    } catch {
      /* toast already shown */
    } finally {
      setSaving(false);
    }
  }

  const rows: { key: Bucket; label: string }[] = [
    { key: "tax", label: "Tax" },
    { key: "savings", label: "Savings" },
    { key: "liquid", label: "Liquid" },
  ];

  return (
    <>
      <header className="mb-xl flex flex-col items-start gap-xs">
        <h1 className="font-h1 text-h1 text-on-surface">Split rule</h1>
        <p className="font-body text-on-surface-variant">
          Decide how every incoming payment is divided. Percentages must total 100%.
        </p>
      </header>

      {!wallet && !walletQ.isLoading && (
        <Card className="p-lg mb-lg">
          <p className="font-body text-on-surface-variant">
            Create your Flowr wallet on the Dashboard first, then set a rule here.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-lg">
          <Card className="p-lg space-y-lg">
            {rows.map((r) => (
              <div key={r.key} className="flex items-center gap-md">
                <div className="flex items-center gap-sm w-24 shrink-0">
                  <div className="w-2 h-2 rounded-full" style={{ background: COLOR[r.key] }} />
                  <span className="font-body text-on-surface">{r.label}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={pct[r.key]}
                  onChange={(e) => setBucket(r.key, Number(e.target.value))}
                  className="flex-1 cursor-pointer"
                  style={{ accentColor: COLOR[r.key] }}
                />
                <div className="flex items-center gap-1 w-20 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={pct[r.key]}
                    onChange={(e) => setBucket(r.key, Number(e.target.value))}
                    className="w-14 text-right bg-surface-container-low border border-outline-variant rounded px-2 h-9 font-mono-data text-on-surface focus:border-primary focus:outline-none"
                  />
                  <span className="font-mono-data text-on-surface-variant">%</span>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between pt-md border-t border-outline-variant/30">
              <button
                className="font-label text-on-surface-variant hover:text-on-surface transition-colors"
                onClick={() => setPct({ tax: 34, savings: 33, liquid: 33 })}
              >
                Even split
              </button>
              <span
                className={`font-mono-data text-lg ${total === 100 ? "text-success" : "text-danger"}`}
              >
                {total === 100 ? "100%" : `${total}% · ${total < 100 ? "add" : "remove"} ${Math.abs(100 - total)}%`}
              </span>
            </div>
          </Card>

          <Card className="p-lg space-y-md">
            {[
              { label: "Tax destination", val: taxAddr, set: setTaxAddr },
              { label: "Savings destination", val: savingsAddr, set: setSavingsAddr },
            ].map((f) => (
              <div key={f.label}>
                <label className="font-label text-on-surface-variant block mb-xs">{f.label}</label>
                <div className="flex gap-sm">
                  <input
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    placeholder="0x…"
                    className={`flex-1 bg-surface-container-low border rounded-lg px-md h-11 font-mono-data text-on-surface focus:outline-none ${
                      f.val && !isSuiAddress(f.val) ? "border-danger" : "border-outline-variant focus:border-primary"
                    }`}
                  />
                  {account && (
                    <Button variant="secondary" onClick={() => f.set(account.address)}>
                      Use mine
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <p className="font-body text-label text-on-surface-variant">
              Liquid always returns to your connected wallet.
            </p>
          </Card>
        </div>

        {/* Live preview */}
        <div className="lg:col-span-5 space-y-lg">
          <Card className="p-lg">
            <h2 className="font-h2 text-h2 text-on-surface mb-lg">Preview</h2>
            <FlowBar taxBps={pct.tax * 100} savingsBps={pct.savings * 100} liquidBps={pct.liquid * 100} />
            <div className="mt-lg pt-lg border-t border-outline-variant/30 font-mono-data text-on-surface-variant text-sm leading-relaxed">
              On a {EXAMPLE.toLocaleString()} SUI payment →
              <br />
              <span className="text-tax">{((EXAMPLE * pct.tax) / 100).toLocaleString()} Tax</span> ·{" "}
              <span className="text-savings">{((EXAMPLE * pct.savings) / 100).toLocaleString()} Savings</span> ·{" "}
              <span className="text-liquid">{((EXAMPLE * pct.liquid) / 100).toLocaleString()} Liquid</span>
            </div>
          </Card>

          <Button className="w-full h-12" disabled={!valid} loading={saving} onClick={save} icon="check">
            Save rule
          </Button>
          {account && (
            <div className="flex justify-center">
              <CopyButton value={account.address} label="Copy my address" className="font-label text-on-surface-variant" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
