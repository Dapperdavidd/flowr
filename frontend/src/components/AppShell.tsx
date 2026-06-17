// Responsive app chrome: desktop sidebar, mobile top bar + bottom tab nav.
// Gates the app behind a wallet connection.
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useCurrentAccount, useDisconnectWallet } from "@mysten/dapp-kit";
import { Icon } from "./Icon";
import { CopyButton } from "./ui";
import { ConnectGate } from "./ConnectGate";
import { truncateAddress } from "../lib/format";

const NAV = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/rules", label: "Rules", icon: "account_tree", end: false },
  { to: "/escrow", label: "Escrow", icon: "contract", end: false },
  { to: "/history", label: "History", icon: "history", end: false },
];

function deskItem(isActive: boolean) {
  return `flex items-center gap-md px-md py-sm rounded-r-lg transition-all ease-flow ${
    isActive
      ? "bg-primary-container/10 text-primary border-l-2 border-primary"
      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low border-l-2 border-transparent"
  }`;
}

export function AppShell() {
  const account = useCurrentAccount();
  const navigate = useNavigate();
  const { mutate: disconnect } = useDisconnectWallet();

  return (
    <div>
      {/* Desktop sidebar */}
      <aside className="fixed h-full w-[248px] left-0 top-0 bg-surface-container-lowest border-r border-outline-variant flex-col py-xl z-40 hidden md:flex">
        <div className="px-md mb-xl">
          <h1 className="font-display text-h1 tracking-tight text-primary">flowr</h1>
          {account && (
            <div className="mt-xs flex items-center gap-xs">
              <span className="font-mono-data text-label text-on-surface-variant">
                {truncateAddress(account.address)}
              </span>
              <CopyButton value={account.address} className="text-[14px] text-on-surface-variant" />
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => deskItem(isActive)}>
              <Icon name={n.icon} />
              <span className="font-label">{n.label}</span>
            </NavLink>
          ))}
        </nav>

        {account && (
          <div className="px-md mb-lg">
            <button
              onClick={() => navigate("/escrow")}
              className="w-full py-sm bg-primary text-on-primary font-label rounded uppercase tracking-wider hover:opacity-90 active:scale-[0.98] transition-all ease-flow"
            >
              New Flow
            </button>
          </div>
        )}

        <footer className="mt-auto pt-lg border-t border-outline-variant/30 space-y-1">
          <NavLink to="/settings" className={({ isActive }) => deskItem(isActive)}>
            <Icon name="settings" />
            <span className="font-label">Settings</span>
          </NavLink>
          <NavLink to="/support" className={({ isActive }) => deskItem(isActive)}>
            <Icon name="help_outline" />
            <span className="font-label">Support</span>
          </NavLink>
          {account && (
            <button
              onClick={() => disconnect()}
              className="w-full flex items-center gap-md px-md py-sm text-on-surface-variant hover:text-danger hover:bg-surface-container-low transition-all ease-flow"
            >
              <Icon name="logout" />
              <span className="font-label">Disconnect</span>
            </button>
          )}
        </footer>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden flex justify-between items-center px-margin-mobile w-full h-14 bg-background border-b border-outline-variant fixed top-0 z-50">
        <h1 className="font-display text-h2 tracking-tight text-primary">flowr</h1>
        {account && (
          <div className="flex items-center gap-sm">
            <span className="font-mono-data text-label text-on-surface-variant">
              {truncateAddress(account.address)}
            </span>
            <button
              onClick={() => disconnect()}
              className="w-8 h-8 rounded bg-surface-container-high border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-danger"
              aria-label="Disconnect wallet"
            >
              <Icon name="logout" className="text-[16px]" />
            </button>
          </div>
        )}
      </header>

      {/* Main canvas */}
      <main className="md:ml-[248px] pt-14 md:pt-0 min-h-screen pb-24 md:pb-0">
        <div className="max-w-[1120px] mx-auto px-margin-mobile md:px-xl py-xl">
          {account ? <Outlet /> : <ConnectGate />}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-16 bg-surface-container-lowest border-t border-outline-variant z-50 flex justify-around items-center">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 ${
                isActive ? "text-primary" : "text-on-surface-variant"
              }`
            }
          >
            <Icon name={n.icon} />
            <span className="font-label text-[10px]">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
