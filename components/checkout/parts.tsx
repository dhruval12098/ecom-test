"use client";

import { AlertCircle, MapPin, Truck } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import type { CheckoutForm, FormErrors } from "@/lib/checkout";
import { cn } from "@/lib/utils";

/** What every step of the form needs. */
export interface FormProps {
  form: CheckoutForm;
  errors: FormErrors;
  onChange: (changes: Partial<CheckoutForm>) => void;
}

export const inputStyle =
  "w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:border-[#266000] focus:ring-1 focus:ring-[#266000] transition-colors text-sm md:text-base bg-white";

type TextField = { [Key in keyof CheckoutForm]: CheckoutForm[Key] extends string ? Key : never }[keyof CheckoutForm];

export function Field({
  name,
  label,
  form,
  errors,
  onChange,
  wide = false,
  options,
  lines,
  ...input
}: FormProps & { name: TextField; label: string; wide?: boolean; options?: string[]; lines?: number } & Omit<ComponentProps<"input">, "form" | "name" | "onChange">) {
  const error = errors[name];
  const common = {
    id: name,
    name,
    value: form[name],
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
    className: cn(inputStyle, error && "border-red-600", lines && "resize-none")
  };
  const change = (event: { target: { value: string } }) => onChange({ [name]: event.target.value });
  return (
    <div className={wide ? "md:col-span-2" : undefined}>
      <label htmlFor={name} className="block text-sm font-semibold text-gray-900 mb-2">
        {label}
        {input.required && <span aria-hidden> *</span>}
      </label>
      {options ? (
        <select {...common} required={input.required} autoComplete={input.autoComplete} onChange={change}>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : lines ? (
        <textarea {...common} rows={lines} maxLength={input.maxLength} placeholder={input.placeholder} onChange={change} />
      ) : (
        <input type="text" maxLength={120} {...input} {...common} onChange={change} />
      )}
      {error && <p id={`${name}-error`} className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

type TickField = Exclude<keyof CheckoutForm, TextField>;
export const Tick = ({ name, form, errors, onChange, children, className }: FormProps & { name: TickField; children: ReactNode; className?: string }) => (
  <div>
    <div className="flex items-start gap-3">
      <input
        type="checkbox"
        id={name}
        name={name}
        checked={form[name]}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        onChange={(event) => onChange({ [name]: event.target.checked })}
        className="mt-1 h-4 w-4 accent-[#266000] shrink-0"
      />
      <label htmlFor={name} className={cn("text-sm text-gray-700", className)}>{children}</label>
    </div>
    {errors[name] && <p id={`${name}-error`} className="mt-1 ml-7 text-xs text-red-700">{errors[name]}</p>}
  </div>
);

export const StepCard = ({ icon: Icon, title, children }: { icon: typeof MapPin; title: string; children: ReactNode }) => (
  <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-4 md:p-6 lg:p-4">
    <h2 tabIndex={-1} data-step-title className="text-xl md:text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3 focus:outline-none">
      <span className="w-10 h-10 bg-gray-50 border border-gray-200 rounded-full flex items-center justify-center">
        <Icon className="h-5 w-5 text-[#266000]" aria-hidden />
      </span>
      {title}
    </h2>
    {children}
  </div>
);

/** Back and Continue under a step. */
export const StepButtons = ({ back, onBack, next, disabled = false }: { back?: string; onBack?: () => void; next: string; disabled?: boolean }) => (
  <div className={`flex flex-col-reverse sm:flex-row gap-3 ${back ? "justify-between" : "justify-end"}`}>
    {back && (
      <button type="button" onClick={onBack} className="bg-black hover:bg-gray-900 text-white py-3 px-6 rounded-xl font-bold text-sm md:text-base transition-colors">
        {back}
      </button>
    )}
    <button
      type="submit"
      disabled={disabled}
      className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 py-3 px-8 rounded-xl font-bold text-sm md:text-base transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
    >
      {next}
    </button>
  </div>
);

export const Problem = ({ title, children }: { title: string; children: ReactNode }) => (
  <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3 text-red-800 text-sm">
    <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
    <div>
      <p className="font-semibold">{title}</p>
      <div>{children}</div>
    </div>
  </div>
);

export const Schedule = ({ lines }: { lines: string[] }) =>
  lines.length ? (
    <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-sm text-emerald-900">
      <Truck className="h-5 w-5 text-emerald-700 mt-0.5" aria-hidden />
      <div>
        <p className="font-semibold mb-1">Delivery Schedule</p>
        {lines.map((line) => <p key={line}>{line}</p>)}
      </div>
    </div>
  ) : null;

export const pickupPlace = (settings: { store_name?: string | null; address?: string | null } | null) =>
  settings?.address?.trim()
    ? [settings.store_name, settings.address].map((part) => part?.trim()).filter(Boolean).join(", ")
    : "We will send you the pickup address. Please contact us if you have questions.";
