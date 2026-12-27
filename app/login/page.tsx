"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import AuthShell from "@/components/auth/AuthShell";
import { authField, BackButton, GoogleButton, LastMethod, PasswordField, rememberPendingMethod, SubmitButton } from "@/components/auth/parts";
import TextField, { FormMessage } from "@/components/forms/TextField";
import { useAuth } from "@/contexts/AuthContext";
import { keepLoggedIn, supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRemembered, setIsRemembered] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) router.replace("/account");
  }, [loading, user, router]);

  const logIn = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setIsBusy(true);
    keepLoggedIn(isRemembered);
    rememberPendingMethod("Email & Password");
    const { error: refusal } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setIsBusy(false);
    if (refusal) return setError(refusal.message);
    toast.success("Logged in");
    router.replace("/account");
  };

  return (
    <AuthShell title="Login to your account" intro="Access your orders, addresses, and preferences." welcome={["Welcome to", "Tulsi Grocery", "Taste Of India"]} back={<BackButton />}>
      <LastMethod />
      <form onSubmit={logIn} className="space-y-4">
        <FormMessage error={error} />
        <TextField name="email" label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} placeholder="you@email.com" className={authField} />
        <PasswordField name="password" label="Password" autoComplete="current-password" value={password} onChange={setPassword} />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={isRemembered} onChange={(event) => setIsRemembered(event.target.checked)} className="w-4 h-4" />
            Remember me
          </label>
          <Link href="/forgot-password" className="text-sm text-gray-600 underline hover:text-black">Forgot password?</Link>
        </div>
        <SubmitButton disabled={isBusy}>{isBusy ? "Logging in..." : "Login"}</SubmitButton>
      </form>
      <GoogleButton text="or sign in with" onError={setError} />
      <p className="text-center text-gray-600 mt-6">
        Don’t have an account? <Link href="/signup" className="text-black font-semibold underline">Create account</Link>
      </p>
      <div className="mt-4 flex justify-center">
        <Link href="/guest-orders" className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:text-black hover:bg-gray-50 transition-colors">
          View guest orders
        </Link>
      </div>
    </AuthShell>
  );
}
