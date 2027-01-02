"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import AuthShell from "@/components/auth/AuthShell";
import { authField, BackButton, GoogleButton, LastMethod, PasswordField, rememberPendingMethod, SubmitButton } from "@/components/auth/parts";
import TextField, { FormMessage } from "@/components/forms/TextField";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";
import { formatPhone, isValidPhone, PHONE_HELP } from "@/lib/phone";
import { supabase } from "@/lib/supabaseClient";

export default function SignupPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [hasAgreed, setHasAgreed] = useState(false);
  const [wantsNews, setWantsNews] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    // The profile is saved first; the form itself goes on afterwards.
    if (!loading && user && !isBusy) router.replace("/account");
  }, [loading, user, isBusy, router]);

  const change = (field: keyof typeof form) => (value: string) => setForm({ ...form, [field]: value });

  const signUp = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    if (!isValidPhone(form.phone)) return setError(`Enter a valid phone number. ${PHONE_HELP}`);
    setIsBusy(true);
    rememberPendingMethod("Email & Password");
    const email = form.email.trim();
    const profile = { full_name: form.name.trim(), phone: formatPhone(form.phone) };
    try {
      // Kept with the login too, so the profile is complete even when the email is confirmed later.
      const { data, error: refusal } = await supabase.auth.signUp({ email, password: form.password, options: { data: { ...profile, wants_news: wantsNews } } });
      if (refusal) return setError(refusal.message);
      if (!data.session) return setInfo("Almost done. We sent you an email: open the link in it to confirm your account.");
      await ApiService.upsertCustomer({ ...profile, email });
      toast.success("Account created");
      router.replace("/account");
    } catch {
      setError("Your account is made, but your details could not be saved. Please add them on your account page.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" intro="Save orders, addresses, and faster checkout." welcome={["Join", "Tulsi Grocery", "Your Indian Pantry"]} back={<BackButton />}>
      <LastMethod />
      <form onSubmit={signUp} className="space-y-4">
        <FormMessage error={error} info={info} />
        <TextField name="name" label="Name" autoComplete="name" maxLength={120} required value={form.name} onChange={change("name")} placeholder="Your full name" className={authField} />
        <TextField name="email" label="Email" type="email" autoComplete="email" required value={form.email} onChange={change("email")} placeholder="you@email.com" className={authField} />
        <TextField name="phone" label="Phone" type="tel" autoComplete="tel" maxLength={20} required value={form.phone} onChange={change("phone")} placeholder="+32 4xx xx xx xx" className={authField} />
        <PasswordField name="password" label="Password" autoComplete="new-password" minLength={6} value={form.password} onChange={change("password")} />
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <input id="agreed" type="checkbox" required checked={hasAgreed} onChange={(event) => setHasAgreed(event.target.checked)} className="mt-1 w-4 h-4" />
          <label htmlFor="agreed">
            I agree to the <Link href="/terms-and-conditions" target="_blank" className="text-black font-semibold underline">Terms</Link> and{" "}
            <Link href="/privacy-policy" target="_blank" className="text-black font-semibold underline">Privacy Policy</Link>.
          </label>
        </div>
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <input id="wants-news" type="checkbox" checked={wantsNews} onChange={(event) => setWantsNews(event.target.checked)} className="mt-1 w-4 h-4" />
          <label htmlFor="wants-news">Email me news and offers (optional, you can stop at any time).</label>
        </div>
        <SubmitButton disabled={isBusy}>{isBusy ? "Creating..." : "Create account"}</SubmitButton>
      </form>
      <GoogleButton text="or sign up with" onError={setError} />
      <p className="text-center text-gray-600 mt-6">
        Already have an account? <Link href="/login" className="text-black font-semibold underline">Log in</Link>
      </p>
    </AuthShell>
  );
}
