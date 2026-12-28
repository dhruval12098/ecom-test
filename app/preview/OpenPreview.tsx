"use client";

import { useEffect, useRef, useState } from "react";

const NO_CODE = "This link is not complete. Make a new one in the admin.";
const FAILED = "The link could not be checked. Please try again.";

/** The code stands behind the # of the link, so it only reaches our own server, from here. */
export default function OpenPreview() {
  const [problem, setProblem] = useState("");
  const isStarted = useRef(false);

  useEffect(() => {
    // The code works once, so it must be sent once.
    if (isStarted.current) return;
    isStarted.current = true;
    const code = window.location.hash.slice(1);
    const open = async () => {
      if (!code) return setProblem(NO_CODE);
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      // A full page load, so nothing of the closed shop is left in memory.
      if (response.ok) return window.location.replace("/");
      setProblem((await response.json().catch(() => null))?.error || FAILED);
    };
    open().catch(() => setProblem(FAILED));
  }, []);

  return <p role="status" className="text-neutral-600">{problem || "Opening the shop…"}</p>;
}
