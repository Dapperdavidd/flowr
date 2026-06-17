// Shown in the main canvas when no wallet is connected.
import { ConnectButton } from "@mysten/dapp-kit";
import { Icon } from "./Icon";

const TICKS = ["Auto-split every payment", "Milestone escrow", "Non-custodial"];

export function ConnectGate() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-full max-w-[420px] bg-[#10141B] border border-outline-variant rounded-lg p-xl">
        <h1 className="font-display text-h1 tracking-tight text-primary mb-md">flowr</h1>
        <h2 className="font-h1 text-h1 text-on-surface mb-sm">Set the rules. Let your money flow.</h2>
        <p className="font-body text-on-surface-variant mb-lg">
          Programmable payments for freelancers on Sui.
        </p>
        <ul className="space-y-sm mb-xl">
          {TICKS.map((t) => (
            <li key={t} className="flex items-center gap-sm font-body text-on-surface-variant">
              <Icon name="check_circle" className="text-success text-[18px]" />
              {t}
            </li>
          ))}
        </ul>
        <div className="[&_button]:!w-full [&_button]:!justify-center">
          <ConnectButton connectText="Connect Wallet" />
        </div>
      </div>
    </div>
  );
}
