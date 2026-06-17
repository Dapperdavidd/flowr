import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Splash } from "./components/Splash";
import { useLiveEvents } from "./lib/hooks";
import { Dashboard } from "./pages/Dashboard";
import { Rules } from "./pages/Rules";
import { Escrow } from "./pages/Escrow";
import { History } from "./pages/History";
import { Settings } from "./pages/Settings";
import { Support } from "./pages/Support";
import { EscrowLinkPage } from "./pages/EscrowLinkPage";

export default function App() {
  useLiveEvents();

  return (
    <>
      <Splash />
      <Routes>
      {/* Standalone public escrow link pages (no app chrome) */}
      <Route path="/e/new" element={<EscrowLinkPage />} />
      <Route path="/e/:vaultId" element={<EscrowLinkPage />} />

      {/* Main app behind the shell + connect gate */}
      <Route element={<AppShell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/escrow" element={<Escrow />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/support" element={<Support />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      </Routes>
    </>
  );
}
