"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function Experience() {
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState("light");

  if (typeof navigator !== "undefined" && !("gpu" in navigator)) {
    return (
      <main>
        <div className="unsupported">
          <p>This experience requires WebGPU.</p>
        </div>
      </main>
    );
  }

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };

  return (
    <main>
      <Scene theme={theme} onReady={() => setReady(true)} />

      <div className="panel">
        {!ready ? (
          <>
            <p className="panel__title">Loading…</p>
            <span className="loader" />
          </>
        ) : (
          <>
            <label className="toggle">
              <input type="checkbox" checked={theme === "dark"} onChange={toggleTheme} />
              <span className="toggle__track" />
              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </label>
          </>
        )}
      </div>
    </main>
  );
}
