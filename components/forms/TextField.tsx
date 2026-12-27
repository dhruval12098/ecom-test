import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<"input">, "onChange" | "value"> & {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Makes it a field for longer text. */
  lines?: number;
  /** Makes it a list to choose from. */
  options?: string[];
  labelStyle?: string;
  /** Something inside the field, such as a "Show" button. */
  children?: ReactNode;
};

export default function TextField({ name, label, value, onChange, lines, options, className, labelStyle, children, ...input }: Props) {
  const common = {
    id: name,
    name,
    value,
    required: input.required,
    className: cn("w-full bg-white px-4 py-3 text-gray-900 focus:outline-none focus:border-[#266000] focus:ring-1 focus:ring-[#266000]", className),
    onChange: (event: { target: { value: string } }) => onChange(event.target.value)
  };
  return (
    <div>
      <label htmlFor={name} className={cn("block text-sm font-semibold text-gray-900 mb-2", input.required && "after:content-['_*']", labelStyle)}>
        {label}
      </label>
      <div className="relative">
        {options ? (
          <select {...common}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>
        ) : lines ? (
          <textarea {...common} rows={lines} maxLength={input.maxLength} placeholder={input.placeholder} />
        ) : (
          <input type="text" maxLength={200} {...input} {...common} />
        )}
        {children}
      </div>
    </div>
  );
}

/** What went wrong, or that it worked. Screen readers read it aloud. */
export const FormMessage = ({ error, info }: { error?: string; info?: string }) =>
  error || info ? (
    <p role={error ? "alert" : "status"} className={cn("rounded-xl border p-4 text-sm font-medium", error ? "border-red-600 text-red-700" : "border-[#266000] text-[#266000]")}>
      {error || info}
    </p>
  ) : null;
