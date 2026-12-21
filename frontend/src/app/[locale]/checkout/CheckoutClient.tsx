"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  CheckCircle2,
  Loader2,
  ShoppingBag,
} from "lucide-react";

import { useCart } from "@/components/cart/CartProvider";
import {
  placeOrder,
  type CheckoutOrder,
} from "@/services/order.service";

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  city: "",
  street: "",
};

type FormState = typeof EMPTY_FORM;

export default function CheckoutClient() {
  const isArabic = useLocale() === "ar";
  const { items, subtotal, loading, authenticated, refresh } = useCart();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<CheckoutOrder | null>(
    null
  );

  const formatPrice = (value: number) =>
    new Intl.NumberFormat(isArabic ? "ar-EG" : "en-EG", {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 0,
    }).format(value);

  const updateField =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const data = await placeOrder({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        street: form.street.trim(),
      });

      setPlacedOrder(data.order);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isArabic
            ? "تعذر إتمام الطلب."
            : "Failed to place order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="min-h-screen bg-background px-5 py-20">
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-surface p-6 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
            <CheckCircle2 size={30} />
          </div>

          <h1 className="mt-5 text-2xl font-semibold text-primary">
            {isArabic ? "تم إرسال طلبك بنجاح" : "Order placed successfully"}
          </h1>

          <p className="mt-3 text-sm leading-7 text-foreground/60">
            {isArabic
              ? "شكراً لك. سنتواصل معك لتأكيد الطلب."
              : "Thank you. We will contact you to confirm your order."}
          </p>

          <dl className="mt-6 space-y-2 rounded-2xl bg-background p-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-foreground/55">
                {isArabic ? "رقم الطلب" : "Order number"}
              </dt>
              <dd dir="ltr" className="font-semibold text-primary">
                #{placedOrder._id.slice(-7).toUpperCase()}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-foreground/55">
                {isArabic ? "الإجمالي" : "Total"}
              </dt>
              <dd className="font-semibold text-primary">
                {formatPrice(placedOrder.total)}
              </dd>
            </div>
          </dl>

          <Link
            href="/products"
            className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
          >
            {isArabic ? "متابعة التسوق" : "Continue Shopping"}
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <CheckoutState
        isArabic={isArabic}
        title={
          isArabic
            ? "سجّل الدخول لإتمام الطلب"
            : "Sign in to checkout"
        }
        description={
          isArabic
            ? "يجب تسجيل الدخول لإتمام الطلب وحفظ سلة التسوق في حسابك."
            : "You need to be signed in to place an order and keep your cart saved to your account."
        }
      />
    );
  }

  if (items.length === 0) {
    return (
      <CheckoutState
        isArabic={isArabic}
        title={isArabic ? "سلة التسوق فارغة" : "Your cart is empty"}
        description={
          isArabic
            ? "أضف منتجات إلى السلة قبل إتمام الطلب."
            : "Add products to your cart before checking out."
        }
      />
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-secondary rtl:tracking-normal">
            {isArabic ? "ميزان" : "MIZAN"}
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
            {isArabic ? "إتمام الطلب" : "Checkout"}
          </h1>

          <p className="mt-2 text-sm text-foreground/60">
            {isArabic
              ? "أدخل بيانات التوصيل لتأكيد طلبك."
              : "Enter your delivery details to confirm your order."}
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form
            onSubmit={handleSubmit}
            className="min-w-0 rounded-2xl border border-border bg-surface p-6"
          >
            <h2 className="text-lg font-semibold text-primary">
              {isArabic ? "بيانات التوصيل" : "Delivery details"}
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field
                id="fullName"
                label={isArabic ? "الاسم الكامل" : "Full name"}
                value={form.fullName}
                onChange={updateField("fullName")}
                autoComplete="name"
                minLength={3}
                maxLength={100}
              />

              <Field
                id="phone"
                label={isArabic ? "رقم الهاتف" : "Phone number"}
                value={form.phone}
                onChange={updateField("phone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01012345678"
                dir="ltr"
                pattern="01[0125][0-9]{8}"
                title={
                  isArabic
                    ? "أدخل رقم هاتف مصري صحيح"
                    : "Enter a valid Egyptian phone number"
                }
              />

              <Field
                id="city"
                label={isArabic ? "المدينة" : "City"}
                value={form.city}
                onChange={updateField("city")}
                autoComplete="address-level2"
                minLength={2}
                maxLength={100}
              />

              <Field
                id="street"
                label={isArabic ? "الشارع والعنوان" : "Street address"}
                value={form.street}
                onChange={updateField("street")}
                autoComplete="street-address"
                minLength={5}
                maxLength={200}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting && <Loader2 size={17} className="animate-spin" />}
              {submitting
                ? isArabic
                  ? "جاري إرسال الطلب..."
                  : "Placing order..."
                : isArabic
                  ? "تأكيد الطلب"
                  : "Place Order"}
            </button>

            <p className="mt-4 text-xs text-foreground/45">
              {isArabic
                ? "الدفع نقداً عند الاستلام."
                : "Payment is cash on delivery."}
            </p>
          </form>

          <aside className="min-w-0 rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-28">
            <h2 className="text-lg font-semibold text-primary">
              {isArabic ? "ملخص الطلب" : "Order Summary"}
            </h2>

            <ul className="mt-4 space-y-3">
              {items.map((item, index) => (
                <li
                  key={item.product?._id ?? `item-${index}`}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-foreground/65">
                    {item.product?.name ?? (isArabic ? "منتج" : "Product")}
                    <span className="ms-1 text-foreground/40">
                      × {item.quantity}
                    </span>
                  </span>

                  <span className="shrink-0 font-medium text-primary">
                    {formatPrice(
                      (item.product?.price ?? 0) * item.quantity
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-foreground/60">
                  {isArabic ? "المجموع الفرعي" : "Subtotal"}
                </dt>
                <dd className="font-medium text-primary">
                  {formatPrice(subtotal)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-foreground/60">
                  {isArabic ? "التوصيل" : "Delivery"}
                </dt>
                <dd className="font-medium text-secondary">
                  {isArabic ? "مجاني" : "Free"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-base">
                <dt className="font-semibold text-primary">
                  {isArabic ? "الإجمالي" : "Total"}
                </dt>
                <dd className="font-bold text-primary">
                  {formatPrice(subtotal)}
                </dd>
              </div>
            </dl>

            <Link
              href="/cart"
              className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-foreground/55 transition hover:text-secondary"
            >
              <ShoppingBag size={15} />
              {isArabic ? "العودة إلى السلة" : "Back to cart"}
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  ...inputProps
}: {
  id: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-foreground/75"
      >
        {label}
      </label>

      <input
        id={id}
        name={id}
        required
        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/15 sm:text-sm"
        {...inputProps}
      />
    </div>
  );
}

function CheckoutState({
  isArabic,
  title,
  description,
}: {
  isArabic: boolean;
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-background px-5 py-20">
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-border bg-surface p-6 text-center sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted text-primary">
          <ShoppingBag size={26} />
        </div>

        <h1 className="mt-5 text-2xl font-semibold text-primary">{title}</h1>

        <p className="mt-3 text-sm leading-7 text-foreground/60">
          {description}
        </p>

        <Link
          href="/products"
          className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
        >
          {isArabic ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    </main>
  );
}
