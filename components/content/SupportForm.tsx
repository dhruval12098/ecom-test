"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import TextField, { FormMessage } from "@/components/forms/TextField";
import { useAuth } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";

const CATEGORIES = ["Order", "Shipping", "Payments", "Account", "Other"];
const PRIORITIES = ["low", "normal", "high"];
const EMPTY = { name: "", email: "", subject: "", category: CATEGORIES[0], priority: PRIORITIES[1], message: "" };
const box = "border border-gray-400 rounded-lg text-sm";

export default function SupportForm() {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [isSending, setIsSending] = useState(false);
  const [answer, setAnswer] = useState<{ error?: string; info?: string }>({});
  const change = (field: keyof typeof EMPTY) => (value: string) => setForm({ ...form, [field]: value });

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.message.trim()) return setAnswer({ error: "Describe what you need help with." });
    setIsSending(true);
    setAnswer({});
    const person = user
      ? { user_id: user.id, user_name: user.email?.split("@")[0] || "User", user_email: user.email }
      : { guest_name: form.name.trim(), guest_email: form.email.trim() };
    try {
      await ApiService.createSupportTicket({
        ...person,
        subject: form.subject.trim() || "Support Request",
        message: form.message.trim(),
        category: form.category,
        priority: form.priority
      });
      setForm({ ...form, subject: "", message: "" });
      setAnswer({ info: "Your request has been submitted. We will reply soon." });
      toast.success("Support request sent");
    } catch (error) {
      setAnswer({ error: error instanceof Error ? error.message : "Your request could not be sent. Please try again." });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={send} className="space-y-7">
      {user ? (
        <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">You are signed in as <span className="font-medium">{user.email}</span></p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <TextField name="name" label="Full name" autoComplete="name" minLength={2} required value={form.name} onChange={change("name")} placeholder="Your name" className={box} />
          <TextField name="email" label="Email" type="email" autoComplete="email" required value={form.email} onChange={change("email")} placeholder="you@example.com" className={box} />
        </div>
      )}
      <TextField name="subject" label="Subject" value={form.subject} onChange={change("subject")} placeholder="Short summary" className={box} />
      <div className="grid gap-6 md:grid-cols-2">
        <TextField name="category" label="Category" options={CATEGORIES} value={form.category} onChange={change("category")} className={box} />
        <TextField name="priority" label="Priority" options={PRIORITIES} value={form.priority} onChange={change("priority")} className={box} />
      </div>
      <TextField name="message" label="Message" lines={7} maxLength={5000} required value={form.message} onChange={change("message")} placeholder="Describe your issue in detail" className={box} />
      <FormMessage {...answer} />
      <button type="submit" disabled={isSending} className="w-full rounded-xl bg-[#173A00] py-3.5 text-sm font-semibold text-white hover:bg-[#1f4b00] disabled:opacity-60">
        {isSending ? "Sending..." : "Submit Support Request"}
      </button>
    </form>
  );
}
