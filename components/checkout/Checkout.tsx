"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import ApiService from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { textLink } from "@/components/ui/styles";
import type { CartItem } from "@/lib/cart";
import {
  checkDelivery, checkPersonal, type CheckoutForm, EMPTY_FORM, type FormErrors, fromAddress, fromProfile, type SavedAddress,
  type ShopSettings, toAddress, toOrderDetails
} from "@/lib/checkout";
import { clearOrderRequest, getOrderRequestId } from "@/lib/orderRequest";
import { openPaymentPage, rememberCartOrder } from "@/lib/payment";
import { blockerOf, type Quote, toQuoteItems, useQuote, withQuote } from "@/lib/quote";
import { useIsMobile } from "@/lib/useMedia";
import { DeliveryStep, PersonalStep } from "./AddressStep";
import OrderPlaced, { type PlacedOrder } from "./OrderPlaced";
import { Problem } from "./parts";
import PaymentStep from "./PaymentStep";
import Progress, { type Step } from "./Progress";
import { ReviewStep, SummaryLine, SummarySide, SummaryStep } from "./ReviewStep";
import { useMyAddresses } from "./useMyAddresses";

const PROBLEM_TITLES: Record<string, string> = {
  mixed: "Meals must be ordered separately",
  stock: "Insufficient stock",
  unavailable: "Not available",
  delivery: "Delivery is not available in your area.",
  minimum: "Minimum order amount not met",
  coupon: "Coupon not applied",
  empty: "No in-stock items to checkout"
};
const NO_ADDRESS = { street: "", houseNumber: "", apartment: "", postalCode: "", city: "", region: "" };
const messageOf = (error: unknown) => (error instanceof Error && error.message) || "Please try again.";

export default function Checkout({ items, isBuyNow, onOrdered }: { items: CartItem[]; isBuyNow: boolean; onOrdered: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const { getTotalItems } = useCart();
  const isMobile = useIsMobile();
  const [chosenStep, setStep] = useState<Step>("personal");
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [settings, setSettings] = useState<ShopSettings>(null);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [method, setMethod] = useState("worldline");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");
  const [isApplying, setIsApplying] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const page = useRef<HTMLDivElement>(null);

  // A phone that is turned can become wide enough to show the summary next to the order.
  const step = chosenStep === "summary" && !isMobile ? "review" : chosenStep;
  const steps: Step[] = isMobile ? ["personal", "delivery", "review", "summary", "payment"] : ["personal", "delivery", "review", "payment"];
  const isPickup = items.every((item) => item.isSpecial);

  const change = (changes: Partial<CheckoutForm>) => {
    setForm((shown) => ({ ...shown, ...changes }));
    setErrors((shown) => Object.fromEntries(Object.entries(shown).filter(([field]) => !(field in changes))));
  };
  const pick = (address: SavedAddress) => {
    setAddressId(address.id);
    setForm((shown) => fromAddress(address, shown));
    setErrors({});
  };
  const known = useMyAddresses(user, ({ profile, addresses }) => {
    setForm((shown) => fromProfile(profile, shown));
    const first = addresses.find((address) => address.is_default) ?? addresses[0];
    if (first) pick(first);
  });

  useEffect(() => {
    ApiService.getSettings().then(setSettings, () => {});
  }, []);

  // Every step starts at the top, also for a screen reader.
  const stepShown = useRef<string>("personal");
  const screen = placed ? "placed" : step;
  useEffect(() => {
    if (stepShown.current === screen) return;
    stepShown.current = screen;
    window.scrollTo({ top: 0 });
    page.current?.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
  }, [screen]);

  const hasArea = form.postalCode.trim().length >= 3 && form.city.trim().length >= 2;
  const request = useMemo(
    () => ({
      items: toQuoteItems(items),
      coupon_code: coupon,
      customer_email: step === "personal" ? null : form.email.trim(),
      address:
        step === "personal" || isPickup || !hasArea
          ? null
          : { address_country: form.country, address_city: form.city.trim(), address_postal_code: form.postalCode.trim() }
    }),
    [items, coupon, step, isPickup, hasArea, form.email, form.country, form.city, form.postalCode]
  );
  const { quote, ask, isCurrent, hasFailed } = useQuote(request, step === "delivery" ? 500 : 0);
  const lines = useMemo(() => withQuote(items, quote), [items, quote]);

  if (placed) return <div ref={page}><OrderPlaced order={placed} form={form} settings={settings} /></div>;

  /** Tells what stops the order. Returns true when nothing does. */
  const isFree = (now: Quote) => {
    const blocker = blockerOf(now);
    if (!blocker) return true;
    if (blocker.code === "coupon") {
      setCoupon(null);
      setCouponError(blocker.message);
    }
    toast.error(PROBLEM_TITLES[blocker.code] ?? "This order cannot be placed yet", { description: blocker.message });
    return false;
  };

  const showErrors = (found: FormErrors) => {
    setErrors(found);
    const fields = Object.keys(found) as Array<keyof FormErrors>;
    if (!fields.length) return false;
    // The order of the fields on the page decides, not the order of the checks.
    const first = [...(page.current?.querySelectorAll<HTMLElement>("form [name]") ?? [])].find((field) => fields.includes(field.getAttribute("name") as keyof FormErrors));
    toast.warning("Please check the form", { description: found[(first?.getAttribute("name") as keyof FormErrors) ?? fields[0]] });
    first?.focus();
    return true;
  };

  const applyCoupon = async (typed: string) => {
    const code = typed.trim().toUpperCase();
    if (!code) return setCouponError("Enter a coupon code.");
    setIsApplying(true);
    setCouponError("");
    try {
      const answer = await ApiService.getQuote({ ...request, coupon_code: code });
      if (answer.coupon) setCoupon(code);
      else setCouponError(answer.problems.find((problem) => problem.code === "coupon")?.message || "Coupon not found.");
    } catch (error) {
      setCouponError(messageOf(error));
    } finally {
      setIsApplying(false);
    }
  };

  const saveAddress = async () => {
    if (!form.saveAddress || !known || isPickup || addressId !== null) return;
    try {
      await ApiService.createCustomerAddress(toAddress(form, known.customerId));
    } catch {
      toast.warning("The address could not be saved for next time");
    }
  };

  const placeOrder = async (now: Quote) => {
    const order = {
      ...toOrderDetails(form, { isPickup, shopAddress: settings?.address }),
      coupon_code: coupon,
      total_amount: now.totals.total_amount,
      items: toQuoteItems(lines.filter((item) => item.available).map((item) => item.line)),
      payment: { method }
    };
    const result = await ApiService.createOrder({ ...order, request_id: getOrderRequestId(order) });
    const id = Number(result?.order?.id);
    await saveAddress();
    if (method === "worldline") {
      if (!isBuyNow) rememberCartOrder(id);
      try {
        await openPaymentPage(id);
      } catch (error) {
        // The order is saved, so it is paid from its own page instead of ordered again.
        toast.error("Payment could not start", { description: messageOf(error) });
        router.replace(`/checkout?orderId=${id}`);
      }
      return;
    }
    clearOrderRequest();
    setPlaced({
      id,
      number: String(result.order.order_code || result.order.order_number || id),
      total: Number(result.order.total_amount),
      method,
      isPickup
    });
    onOrdered();
    setIsBusy(false);
    toast.success("Order placed");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) return;
    if (step === "personal") {
      if (!showErrors(checkPersonal(form))) setStep("delivery");
      return;
    }
    if (step === "delivery" && showErrors(checkDelivery(form, isPickup))) return;
    setIsBusy(true);
    try {
      const isShown = isCurrent && quote;
      const now = isShown && step === "payment" ? quote : await ask();
      if (isFree(now)) {
        if (step === "payment") {
          if (isShown) return await placeOrder(now);
          // Nobody pays a total that was not on the screen.
          toast.info("Please check the total", { description: "Your cart changed. Press the button again to place the order." });
          return setIsBusy(false);
        }
        setStep(step === "delivery" ? "review" : step === "review" && isMobile ? "summary" : "payment");
      }
    } catch (error) {
      toast.error(step === "payment" ? "Failed to place order" : "Please try again", { description: messageOf(error) });
      // The server said no: show today's prices and stock, and treat the next click as a new order.
      if (error instanceof ApiError && error.status < 500) {
        clearOrderRequest();
        void ask().catch(() => {});
      }
    }
    setIsBusy(false);
  };

  const couponProps = {
    applied: coupon,
    error: couponError,
    isBusy: isApplying,
    onApply: (code: string) => void applyCoupon(code),
    onRemove: () => {
      setCoupon(null);
      setCouponError("");
    }
  };
  const formProps = { form, errors, onChange: change };
  const count = lines.filter((item) => item.available).length;
  const blocker = quote && isCurrent ? blockerOf(quote)?.message ?? null : null;
  const loading = hasFailed ? (
    <Problem title="We could not work out the total">
      <button type="button" onClick={() => void ask().catch(() => {})} className="underline font-semibold">Try again</button>
    </Problem>
  ) : (
    <p role="status" className="text-gray-600">Working out the total...</p>
  );

  return (
    <main ref={page} className="min-h-screen bg-gray-50">
      <section className="bg-white pt-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">Secure Checkout</h1>
          <Link
            href="/cart"
            aria-label={`Back to Cart, ${getTotalItems()} items`}
            className={`${textLink} flex items-center gap-1.5 text-sm`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to Cart
          </Link>
        </div>
      </section>
      <Progress steps={steps} current={step} isPickup={isPickup} />

      <form
        onSubmit={submit}
        noValidate
        style={{ colorScheme: "light" }}
        className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-6 md:px-6 md:py-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-6"
      >
        {isMobile && quote && step !== "review" && step !== "summary" && <SummaryLine quote={quote} items={lines} />}
        <div className="min-w-0">
          {step === "personal" && <PersonalStep {...formProps} isPickup={isPickup} />}
          {step === "delivery" && (
            <DeliveryStep
              {...formProps}
              isPickup={isPickup}
              settings={settings}
              quote={isCurrent && request.address ? quote : null}
              isChecking={isBusy}
              canSaveAddress={Boolean(known)}
              onBack={() => setStep("personal")}
              picker={
                known?.addresses.length
                  ? {
                      addresses: known.addresses,
                      selectedId: addressId,
                      onPick: pick,
                      onNew: () => {
                        setAddressId(null);
                        change(NO_ADDRESS);
                      },
                      onEdit: () => setAddressId(null)
                    }
                  : null
              }
            />
          )}
          {step === "review" && (
            <ReviewStep
              items={lines}
              form={form}
              settings={settings}
              isPickup={isPickup}
              paymentMethod={method}
              isMobile={isMobile}
              blocker={blocker}
              isBusy={isBusy}
              onEditAddress={() => setStep("delivery")}
              onEditPayment={() => setStep("payment")}
              onBack={() => setStep("delivery")}
            />
          )}
          {step === "summary" && (quote ? <SummaryStep quote={quote} coupon={couponProps} count={count} isBusy={isBusy} onBack={() => setStep("review")} /> : loading)}
          {step === "payment" && (quote && isCurrent ? (
            <PaymentStep
              method={method}
              onMethod={setMethod}
              total={isMobile ? quote.totals.total_amount : undefined}
              back={isMobile ? "Back to Summary" : "Back to Review"}
              onBack={() => setStep(isMobile ? "summary" : "review")}
              isBusy={isBusy}
            >
              {blocker && <Problem title="This order cannot be placed yet">{blocker}</Problem>}
            </PaymentStep>
          ) : loading)}
        </div>
        {!isMobile && (
          <SummarySide quote={quote} items={lines} coupon={couponProps} showItems={step !== "review"} isCurrent={isCurrent} waiting={step === "payment" ? null : loading} />
        )}
      </form>
    </main>
  );
}
