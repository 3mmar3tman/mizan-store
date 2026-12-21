"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import {
  AuthApiError,
  loginCustomer,
} from "@/services/auth.service";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = Partial<Record<"email" | "password", string>>;

export default function LoginClient() {
  const t = useTranslations("LoginPage");
  const router = useRouter();
  const { setUser } = useAuth();
  const { refresh } = useCart();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });

    setFormError("");
  };

  const validate = () => {
    const nextErrors: FieldErrors = {};
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      nextErrors.email = t("errors.emailRequired");
    } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
      nextErrors.email = t("errors.emailInvalid");
    }

    if (!password) {
      nextErrors.password = t("errors.passwordRequired");
    }

    setFieldErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const applyApiError = (error: unknown) => {
    if (!(error instanceof AuthApiError)) {
      setFormError(t("errors.generic"));
      return;
    }

    if (error.status === 401) {
      setFormError(t("errors.invalidCredentials"));
      return;
    }

    if (error.status === 429) {
      setFormError(t("errors.rateLimited"));
      return;
    }

    if (
      error.status === 400 &&
      Object.keys(error.fieldErrors).length > 0
    ) {
      const mappedErrors: FieldErrors = {};

      if (error.fieldErrors.email) {
        mappedErrors.email = t("errors.emailInvalid");
      }

      if (error.fieldErrors.password) {
        mappedErrors.password = t("errors.passwordRequired");
      }

      if (Object.keys(mappedErrors).length > 0) {
        setFieldErrors(mappedErrors);
        return;
      }
    }

    if (error.status === 0) {
      setFormError(t("errors.network"));
      return;
    }

    if (error.status === -1) {
      setFormError(t("errors.apiUrl"));
      return;
    }

    setFormError(t("errors.generic"));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setFormError("");

    if (!validate()) {
      return;
    }

    try {
      submittingRef.current = true;
      setSubmitting(true);

      const data = await loginCustomer(email.trim(), password);

      setUser(data.user);
      await refresh();

      router.replace(
        data.user.role === "admin" ? "/admin" : "/cart"
      );
      router.refresh();
    } catch (error) {
      applyApiError(error);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-start lg:gap-14">
        <aside className="max-w-xl lg:sticky lg:top-28">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-secondary">
            MIZAN
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
            {t("title")}
          </h1>

          <p className="mt-3 text-sm leading-7 text-foreground/60">
            {t("subtitle")}
          </p>

          <div className="mt-8 flex gap-4 rounded-2xl border border-border bg-surface/70 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary">
              <ShieldCheck size={19} />
            </span>

            <div>
              <p className="text-sm font-semibold text-primary">
                {t("sessionTitle")}
              </p>
              <p className="mt-1 text-sm leading-6 text-foreground/55">
                {t("sessionText")}
              </p>
            </div>
          </div>
        </aside>

        <section className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-semibold text-primary">
            {t("formTitle")}
          </h2>

          <p className="mt-2 text-sm text-foreground/55">
            {t("formDescription")}
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            <TextField
              id="email"
              label={t("emailLabel")}
              icon={Mail}
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              error={fieldErrors.email}
            />

            <PasswordField
              id="password"
              label={t("passwordLabel")}
              icon={LockKeyhole}
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              error={fieldErrors.password}
              visible={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              showLabel={t("showPassword")}
              hideLabel={t("hidePassword")}
            />

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t("submitting") : t("submit")}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-foreground/55">
            {t("noAccount")}{" "}
            <Link
              href="/register"
              className="font-semibold text-secondary transition hover:text-primary"
            >
              {t("registerLink")}
            </Link>
          </p>

          <p className="mt-3 text-center text-xs text-foreground/45">
            {t("adminNote")}{" "}
            <Link
              href="/admin/login"
              className="font-medium text-foreground/65 underline underline-offset-4 transition hover:text-primary"
            >
              {t("adminLink")}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

function TextField({
  id,
  label,
  icon: Icon,
  error,
  ...inputProps
}: TextFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-foreground/75"
      >
        {label}
      </label>

      <div className="relative">
        <Icon
          size={18}
          className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-foreground/35"
        />

        <input
          id={id}
          name={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-xl border bg-background py-3 ps-11 pe-4 text-base text-foreground outline-none sm:text-sm transition focus:ring-2 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-border focus:border-secondary focus:ring-secondary/15"
          }`}
          {...inputProps}
        />
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  visible: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

function PasswordField({
  id,
  label,
  icon: Icon,
  error,
  visible,
  onToggle,
  showLabel,
  hideLabel,
  ...inputProps
}: PasswordFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-foreground/75"
      >
        {label}
      </label>

      <div className="relative">
        <Icon
          size={18}
          className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-foreground/35"
        />

        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-xl border bg-background py-3 ps-11 pe-12 text-base text-foreground outline-none sm:text-sm transition focus:ring-2 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-border focus:border-secondary focus:ring-secondary/15"
          }`}
          {...inputProps}
        />

        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? hideLabel : showLabel}
          className="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-foreground/40 transition hover:bg-muted hover:text-primary"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
