import { useCurrentAccount, useDisconnectWallet } from "@mysten/dapp-kit";
import { Card, CardHeader, Button, CopyButton, Badge } from "../components/ui";
import { Icon } from "../components/Icon";
import { PACKAGE_ID, SUI_NETWORK, EXPLORER } from "../config";
import { truncateAddress } from "../lib/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-lg py-md flex items-center justify-between border-b border-outline-variant/30 last:border-0">
      <span className="font-label text-on-surface-variant uppercase tracking-widest">{label}</span>
      <div className="flex items-center gap-sm font-mono-data text-on-surface">{children}</div>
    </div>
  );
}

export function Settings() {
  const account = useCurrentAccount();
  const { mutate: disconnect } = useDisconnectWallet();

  return (
    <>
      <header className="mb-xl">
        <h1 className="font-h1 text-h1 text-on-surface">Settings</h1>
      </header>

      <Card className="mb-lg">
        <CardHeader title="Connection" />
        <Row label="Network">
          <Badge className="bg-primary-container/15 text-primary normal-case tracking-normal">{SUI_NETWORK}</Badge>
        </Row>
        <Row label="Wallet">
          {account ? (
            <>
              {truncateAddress(account.address)}
              <CopyButton value={account.address} className="text-on-surface-variant" />
              <a href={EXPLORER.address(account.address)} target="_blank" rel="noreferrer" className="text-on-surface-variant hover:text-primary">
                <Icon name="open_in_new" className="text-[16px]" />
              </a>
            </>
          ) : (
            <span className="text-on-surface-variant">Not connected</span>
          )}
        </Row>
        <Row label="Package">
          {truncateAddress(PACKAGE_ID)}
          <CopyButton value={PACKAGE_ID} className="text-on-surface-variant" />
          <a href={EXPLORER.object(PACKAGE_ID)} target="_blank" rel="noreferrer" className="text-on-surface-variant hover:text-primary">
            <Icon name="open_in_new" className="text-[16px]" />
          </a>
        </Row>
      </Card>

      {account && (
        <Button variant="secondary" icon="logout" onClick={() => disconnect()}>
          Disconnect wallet
        </Button>
      )}
    </>
  );
}
