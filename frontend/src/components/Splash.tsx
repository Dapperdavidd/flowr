// Brief boot reveal shown on first app mount, then fades into the app.
// Adapted from the reference's loading screen, toned to the brand's calm.
import { useEffect, useState } from "react";
import { SUI_NETWORK } from "../config";

export function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "done">("show");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setPhase("fade"), reduce ? 150 : 1300);
    const t2 = setTimeout(() => setPhase("done"), reduce ? 300 : 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#0A0C10] transition-opacity duration-500 ease-flow ${
        phase === "fade" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <svg width="150" height="150" viewBox="0 0 200 200" fill="none" aria-hidden="true">
        <circle className="flowr-pulse" cx="100" cy="100" r="40" stroke="#2dd4bf" strokeWidth="1" />
        <circle
          className="flowr-pulse"
          cx="100"
          cy="100"
          r="30"
          stroke="#2dd4bf"
          strokeWidth="0.5"
          style={{ animationDelay: "0.5s" }}
        />
        <text
          x="50%"
          y="55%"
          textAnchor="middle"
          fontSize="32"
          fill="#2dd4bf"
          style={{
            fontFamily: "Geist, sans-serif",
            fontWeight: 700,
            letterSpacing: "-0.05em",
            filter: "drop-shadow(0 0 12px rgba(45,212,191,0.4))",
          }}
        >
          flowr
        </text>
      </svg>
      <div className="mt-lg w-[150px] h-[2px] bg-surface-container-high overflow-hidden rounded-full">
        <div className="h-full bg-primary flowr-progress" />
      </div>
      <p className="mt-md font-mono-data text-label text-on-surface-variant uppercase tracking-widest">
        Connecting · {SUI_NETWORK}
      </p>
    </div>
  );
}
