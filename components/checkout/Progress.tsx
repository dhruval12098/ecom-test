import { CheckCircle, CreditCard, FileText, MapPin, User } from "lucide-react";

export type Step = "personal" | "delivery" | "review" | "summary" | "payment";
const ICONS = { personal: User, delivery: MapPin, review: CheckCircle, summary: FileText, payment: CreditCard };

export default function Progress({ steps, current, isPickup }: { steps: Step[]; current: Step; isPickup: boolean }) {
  const at = steps.indexOf(current);
  const label = (step: Step) => (step === "delivery" && isPickup ? "Pickup" : step.charAt(0).toUpperCase() + step.slice(1));
  return (
    <nav aria-label="Checkout steps" className="w-full border-b border-gray-200 bg-white py-4">
      <div className="relative mx-auto max-w-3xl px-4 md:px-6">
        <div className="absolute left-8 right-8 top-4 h-0.5 bg-gray-200" aria-hidden>
          <div className="h-0.5 bg-[#266000] transition-all duration-500" style={{ width: `${(at / (steps.length - 1)) * 100}%` }} />
        </div>
        <ol className="flex justify-between relative">
          {steps.map((step, index) => {
            const Icon = ICONS[step];
            const isActive = index === at;
            const isDone = index < at;
            return (
              <li
                key={step}
                aria-current={isActive ? "step" : undefined}
                className={`flex flex-col items-center ${index <= at ? "text-[#266000]" : "text-gray-600"}`}
              >
                <span
                  className={`mb-1.5 flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                    isDone ? "border-[#266000] bg-[#266000] text-white" : isActive ? "border-[#266000] bg-white ring-1 ring-[#266000]" : "border-gray-300 bg-white text-gray-600"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="text-xs md:text-sm font-semibold">{label(step)}</span>
                {isDone && <span className="sr-only">Completed</span>}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
