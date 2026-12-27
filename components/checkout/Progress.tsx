import { CheckCircle, CreditCard, FileText, MapPin, User } from "lucide-react";

export type Step = "personal" | "delivery" | "review" | "summary" | "payment";
const ICONS = { personal: User, delivery: MapPin, review: CheckCircle, summary: FileText, payment: CreditCard };

export default function Progress({ steps, current, isPickup }: { steps: Step[]; current: Step; isPickup: boolean }) {
  const at = steps.indexOf(current);
  const label = (step: Step) => (step === "delivery" && isPickup ? "Pickup" : step.charAt(0).toUpperCase() + step.slice(1));
  return (
    <nav aria-label="Checkout steps" className="w-full py-8 bg-gray-50 border-b border-gray-200">
      <div className="max-w-4xl mx-auto px-4 md:px-6 relative">
        <div className="absolute top-5 left-4 right-4 md:left-6 md:right-6 h-1 bg-gray-200 rounded-full" aria-hidden>
          <div className="h-1 bg-[#266000] transition-all duration-500 rounded-full" style={{ width: `${(at / (steps.length - 1)) * 100}%` }} />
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
                  className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center mb-2 transition-all shadow-sm ${
                    isDone ? "bg-[#266000] text-white" : isActive ? "bg-white ring-2 ring-[#266000]" : "bg-white text-gray-600"
                  }`}
                >
                  <Icon className="w-4 h-4 md:w-5 md:h-5" aria-hidden />
                </span>
                <span className="text-xs md:text-sm font-semibold">{label(step)}</span>
                <span className="hidden sm:block text-[11px] font-medium uppercase tracking-wide text-gray-600">
                  {isActive ? "In Progress" : isDone ? "Completed" : "Upcoming"}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
