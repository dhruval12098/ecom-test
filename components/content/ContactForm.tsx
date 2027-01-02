"use client";

import { Send } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import TextField, { FormMessage } from "@/components/forms/TextField";
import ApiService from "@/lib/api";
import { formatPhone, isValidPhone, PHONE_HELP } from "@/lib/phone";

const EMPTY = { name: "", email: "", phone: "", subject: "", message: "" };
const box = "border border-gray-400 rounded-xl";

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [isSending, setIsSending] = useState(false);
  const [answer, setAnswer] = useState<{ error?: string; info?: string }>({});
  const change = (field: keyof typeof EMPTY) => (value: string) => setForm({ ...form, [field]: value });

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (form.phone.trim() && !isValidPhone(form.phone)) return setAnswer({ error: `Enter a valid phone number. ${PHONE_HELP}` });
    setIsSending(true);
    setAnswer({});
    try {
      await ApiService.submitContactMessage({ ...form, phone: form.phone.trim() ? formatPhone(form.phone) : "" });
      setForm(EMPTY);
      setAnswer({ info: "Thank you! Your message has been sent successfully." });
      toast.success("Message sent");
    } catch (error) {
      setAnswer({ error: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={send} className="space-y-6" style={{ colorScheme: "light" }}>
      <TextField name="name" label="Full Name" autoComplete="name" required value={form.name} onChange={change("name")} placeholder="Enter your full name" className={box} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TextField name="email" label="Email Address" type="email" autoComplete="email" required value={form.email} onChange={change("email")} placeholder="your@email.com" className={box} />
        <TextField name="phone" label="Phone Number" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={change("phone")} placeholder="+32 4XX XX XX XX" className={box} />
      </div>
      <TextField name="subject" label="Subject" required value={form.subject} onChange={change("subject")} placeholder="What is this regarding?" className={box} />
      <TextField name="message" label="Message" lines={6} maxLength={5000} required value={form.message} onChange={change("message")} placeholder="Tell us how we can help you..." className={`${box} resize-none`} />
      <FormMessage {...answer} />
      <button
        type="submit"
        disabled={isSending}
        className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-8 py-4 rounded-xl font-bold text-base transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
      >
        <Send className="h-5 w-5" aria-hidden />
        {isSending ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
