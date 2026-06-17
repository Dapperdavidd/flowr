// Centralized client config + on-chain call targets.
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID as string;

export const SUI_NETWORK = (import.meta.env.VITE_SUI_NETWORK ?? "testnet") as
  | "testnet"
  | "mainnet"
  | "devnet"
  | "localnet";

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? "http://localhost:4000") as string;
export const BACKEND_WS = (import.meta.env.VITE_BACKEND_WS ?? "ws://localhost:4000") as string;

// Coin type used across the app (demo runs on SUI; contract is generic over T).
export const SUI_TYPE = "0x2::sui::SUI";
export const MIST_PER_SUI = 1_000_000_000;

// Fully-qualified Move call targets: `${package}::module::function`.
export const TARGETS = {
  initialize: `${PACKAGE_ID}::flowr_wallet::initialize`,
  createRule: `${PACKAGE_ID}::split_rule::create_rule`,
  executeSplit: `${PACKAGE_ID}::split_rule::execute_split`,
  lockPayment: `${PACKAGE_ID}::escrow_vault::lock_payment`,
  release: `${PACKAGE_ID}::escrow_vault::release`,
} as const;

export const EXPLORER = {
  tx: (digest: string) => `https://suiscan.xyz/testnet/tx/${digest}`,
  object: (id: string) => `https://suiscan.xyz/testnet/object/${id}`,
  address: (addr: string) => `https://suiscan.xyz/testnet/account/${addr}`,
};
