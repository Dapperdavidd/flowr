import { Card } from "../components/ui";
import { Icon } from "../components/Icon";

const LINKS = [
  { label: "Sui documentation", href: "https://docs.sui.io", icon: "menu_book" },
  { label: "Sui testnet explorer", href: "https://suiscan.xyz/testnet", icon: "travel_explore" },
  { label: "Get testnet SUI (faucet)", href: "https://faucet.sui.io", icon: "water_drop" },
  { label: "What is a Programmable Transaction Block?", href: "https://docs.sui.io/concepts/transactions/prog-txn-blocks", icon: "account_tree" },
];

export function Support() {
  return (
    <>
      <header className="mb-xl flex flex-col items-start gap-xs">
        <h1 className="font-h1 text-h1 text-on-surface">Support</h1>
        <p className="font-body text-on-surface-variant">
          Flowr is non-custodial — your funds only move through transactions you sign. Helpful resources below.
        </p>
      </header>

      <Card>
        <div className="divide-y divide-outline-variant/30">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="px-lg py-md flex items-center gap-md hover:bg-surface-container-low/30 transition-colors"
            >
              <Icon name={l.icon} className="text-on-surface-variant" />
              <span className="font-body text-on-surface flex-1">{l.label}</span>
              <Icon name="open_in_new" className="text-on-surface-variant text-[16px]" />
            </a>
          ))}
        </div>
      </Card>
    </>
  );
}
