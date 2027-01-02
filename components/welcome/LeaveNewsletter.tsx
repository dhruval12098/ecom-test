"use client";

import { useState } from "react";
import { mainButton } from "@/components/ui/styles";
import ApiService from "@/lib/api";

/** Opened from the link in our emails. A click is needed, because mail programs open links by themselves to check them. */
export default function LeaveNewsletter() {
  const [state, setState] = useState<"ask" | "busy" | "done" | "failed">("ask");
  const leave = async () => {
    setState("busy");
    try {
      await ApiService.leaveNewsletter(window.location.hash.slice(1));
      setState("done");
    } catch {
      setState("failed");
    }
  };
  if (state === "done") return <p role="status" className="mt-3 text-gray-700">You will get no more news from us by email. You still get emails about your orders.</p>;
  return (
    <>
      <p className="mt-3 text-gray-700">Do you want to stop getting news and offers from Tulsi by email?</p>
      <button type="button" onClick={leave} disabled={state === "busy"} className={`${mainButton} mt-5`}>{state === "busy" ? "One moment..." : "Stop the emails"}</button>
      {state === "failed" && <p role="alert" className="mt-3 text-sm text-red-700">That did not work. Please try again.</p>}
    </>
  );
}
