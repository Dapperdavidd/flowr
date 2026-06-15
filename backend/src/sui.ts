// A single shared read-only Sui RPC client. The backend never signs anything —
// it only reads chain state. All money movement is signed by users on-chain.
import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { env } from "./env";

export const suiClient = new SuiClient({ url: getFullnodeUrl(env.network) });
