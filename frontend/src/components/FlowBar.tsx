// The signature Flow Bar: a segmented bar showing the tax/savings/liquid split.
// Variant A ("rule") shows only %; variant B (with `amounts`) shows amounts too.
import { formatSui } from "../lib/format";

type Props = {
  taxBps: number;
  savingsBps: number;
  liquidBps: number;
  amounts?: { tax: string; savings: string; liquid: string };
  showLegend?: boolean;
  thin?: boolean;
};

export function FlowBar({
  taxBps,
  savingsBps,
  liquidBps,
  amounts,
  showLegend = true,
  thin = false,
}: Props) {
  const total = taxBps + savingsBps + liquidBps || 1;
  const segs = [
    { key: "Tax", bps: taxBps, color: "bg-tax", amt: amounts?.tax },
    { key: "Savings", bps: savingsBps, color: "bg-savings", amt: amounts?.savings },
    { key: "Liquid", bps: liquidBps, color: "bg-liquid", amt: amounts?.liquid },
  ];

  return (
    <div>
      <div
        className={`w-full bg-[#161B24] flex gap-[2px] overflow-hidden ${
          thin ? "h-2 rounded-full" : "h-11 rounded-xl"
        }`}
      >
        {segs.map((s) => (
          <div
            key={s.key}
            className={`${s.color} h-full transition-[width] duration-300 ease-flow`}
            style={{ width: `${(s.bps / total) * 100}%` }}
            title={`${s.key} ${s.bps / 100}%`}
          />
        ))}
      </div>

      {showLegend && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md mt-lg">
          {segs.map((s) => (
            <div key={s.key} className="flex items-center justify-between md:justify-start gap-md">
              <div className="flex items-center gap-sm">
                <div className={`w-1.5 h-1.5 rounded-full ${s.color}`} />
                <span className="font-body text-on-surface">{s.key}</span>
              </div>
              <span className="font-mono-data text-on-surface-variant">
                {s.bps / 100}%{s.amt ? ` (${formatSui(s.amt)} SUI)` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
