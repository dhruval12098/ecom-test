"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import AuthShell from "@/components/auth/AuthShell";
import { PasswordField, SubmitButton } from "@/components/auth/parts";
import { FormMessage } from "@/components/forms/TextField";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabaseClient";

export default function ResetPasswordPage() {
  const router = useRouter();
  // The link in the email logs the customer in.
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== repeated) return setError("Passwords do not match.");
    setError("");
    setIsBusy(true);
    const { error: refusal } = await supabase.auth.updateUser({ password });
    setIsBusy(false);
    if (refusal) return setError(refusal.message);
    toast.success("Password updated");
    router.replace("/account");
  };

  return (
    <AuthShell title="Reset password" intro="Set your new password below.">
      {loading ? (
        <FormMessage info="Checking reset link..." />
      ) : !user ? (
        <>
          <FormMessage error="Reset link is invalid or expired. Please request a new one." />
          <p className="text-center mt-6"><Link href="/forgot-password" className="text-black font-semibold underline">Request a new link</Link></p>
        </>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <FormMessage error={error} />
          <PasswordField name="password" label="New Password" autoComplete="new-password" value={password} onChange={setPassword} />
          <PasswordField name="repeated" label="Confirm Password" autoComplete="new-password" value={repeated} onChange={setRepeated} />
          <SubmitButton disabled={isBusy}>{isBusy ? "Updating..." : "Update password"}</SubmitButton>
        </form>
      )}
      <p className="text-center mt-6"><Link href="/login" className="text-black font-semibold underline">Back to login</Link></p>
    </AuthShell>
  );
}
