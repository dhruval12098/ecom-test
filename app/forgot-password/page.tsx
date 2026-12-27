"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import { authField, SubmitButton } from "@/components/auth/parts";
import TextField, { FormMessage } from "@/components/forms/TextField";
import { supabase } from "@/lib/supabaseClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    setIsBusy(true);
    const { error: refusal } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setIsBusy(false);
    if (refusal) setError(refusal.message);
    else setInfo("If an account exists for this email, a reset link has been sent.");
  };

  return (
    <AuthShell title="Forgot password" intro="Enter your email to receive a password reset link.">
      <form onSubmit={send} className="space-y-4">
        <FormMessage error={error} info={info} />
        <TextField name="email" label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} placeholder="you@email.com" className={authField} />
        <SubmitButton disabled={isBusy}>{isBusy ? "Sending..." : "Send reset link"}</SubmitButton>
      </form>
      <p className="text-center text-gray-600 mt-6">
        Remembered your password? <Link href="/login" className="text-black font-semibold underline">Back to login</Link>
      </p>
    </AuthShell>
  );
}
