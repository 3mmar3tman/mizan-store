"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import {
  AuthApiError,
  registerCustomer,
} from "@/services/auth.service";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormState = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterClient() {
  const t = useTranslations("RegisterPage");

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);
  const submittingRef = useRef(false);

  const updateField =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;

      setForm((current) => ({
        ...current,
        [field]: value,
      }));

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
    const name = form.name.trim();
    const email = form.email.trim();

    if (!name) {
      nextErrors.name = t("errors.nameRequired");
    } else if (name.length < 2 || name.length > 50) {
      nextErrors.name = t("errors.nameLength");
    }

    if (!email) {
      nextErrors.email = t("errors.emailRequired");
    } else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = t("errors.emailInvalid");
    }

    if (!form.password) {
      nextErrors.password = t("errors.passwordRequired");
    } else if (
      form.password.length < 8 ||
      form.password.length > 72
    ) {
      nextErrors.password = t("errors.passwordLength");
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = t("errors.confirmRequired");
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = t("errors.confirmMismatch");
    }

    setFieldErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const applyApiError = (error: unknown) => {
    if (!(error instanceof AuthApiError)) {
      setFormError(t("errors.generic"));
      return;
    }

    if (error.status === 409) {
      setFieldErrors({
        email: t("errors.emailExists"),
      });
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

      if (error.fieldErrors.name) {
        mappedErrors.name = t("errors.nameLength");
      }

      if (error.fieldErrors.email) {
        mappedErrors.email = t("errors.emailInvalid");
      }

      if (error.fieldErrors.password) {
        mappedErrors.password = t("errors.passwordLength");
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

      await registerCustomer(
        form.name.trim(),
        form.email.trim(),
        form.password
      );

      setRegistered(true);
    } catch (error) {
      applyApiError(error);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
    setRegistered(false);
  };

  if (registered) {
    return (
      <main className="min-h-screen bg-background px-5 py-16 sm:py-20">
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-surface p-6 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary/15 text-secondary">
            <CheckCircle2 size={32} />
          </div>

          <h1 className="mt-5 text-2xl font-semibold text-primary">
            {t("successTitle")}
          </h1>

          <p className="mt-3 text-sm leading-7 text-foreground/60">
            {t("successText")}
          </p>

          <Link
            href="/login"
            className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
          >
            {t("successLogin")}
          </Link>

          <button
            type="button"
            onClick={handleCreateAnother}
            className="mt-4 w-full rounded-full border border-border px-6 py-3 text-sm font-semibold text-primary transition hover:border-secondary hover:text-secondary"
          >
            {t("createAnother")}
          </button>
        </div>
      </main>
    );
  }

  const benefits = [
    {
      icon: ShoppingBag,
      title: t("benefitCartTitle"),
      text: t("benefitCartText"),
    },
    {
      icon: CreditCard,
      title: t("benefitCheckoutTitle"),
      text: t("benefitCheckoutText"),
    },
    {
      icon: ClipboardList,
      title: t("benefitOrdersTitle"),
      text: t("benefitOrdersText"),
    },
  ];

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:items-start lg:gap-14">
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

          <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            {t("benefitsTitle")}
          </h2>

          <ul className="mt-4 space-y-4">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;

              return (
                <li
                  key={benefit.title}
                  className="flex gap-4 rounded-2xl border border-border bg-surface/70 p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary">
                    <Icon size={19} />
                  </span>

                  <div>
                    <p className="text-sm font-semibold text-primary">
                      {benefit.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-foreground/55">
                      {benefit.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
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
              id="name"
              label={t("nameLabel")}
              icon={UserRound}
              type="text"
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              maxLength={50}
              value={form.name}
              onChange={updateField("name")}
              error={fieldErrors.name}
            />

            <TextField
              id="email"
              label={t("emailLabel")}
              icon={Mail}
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t("emailPlaceholder")}
              value={form.email}
              onChange={updateField("email")}
              error={fieldErrors.email}
            />

            <PasswordField
              id="password"
              label={t("passwordLabel")}
              icon={LockKeyhole}
              autoComplete="new-password"
              placeholder={t("passwordPlaceholder")}
              maxLength={72}
              value={form.password}
              onChange={updateField("password")}
              error={fieldErrors.password}
              hint={t("passwordHint")}
              visible={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              showLabel={t("showPassword")}
              hideLabel={t("hidePassword")}
            />

            <PasswordField
              id="confirmPassword"
              label={t("confirmPasswordLabel")}
              icon={LockKeyhole}
              autoComplete="new-password"
              placeholder={t("confirmPasswordPlaceholder")}
              maxLength={72}
              value={form.confirmPassword}
              onChange={updateField("confirmPassword")}
              error={fieldErrors.confirmPassword}
              visible={showConfirmPassword}
              onToggle={() =>
                setShowConfirmPassword((current) => !current)
              }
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
            {t("haveAccount")}{" "}
            <Link
              href="/login"
              className="font-semibold text-secondary transition hover:text-primary"
            >
              {t("loginLink")}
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
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

function TextField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  ...inputProps
}: TextFieldProps) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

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
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-background py-3 ps-11 pe-4 text-base text-foreground outline-none sm:text-sm transition focus:ring-2 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-border focus:border-secondary focus:ring-secondary/15"
          }`}
          {...inputProps}
        />
      </div>

      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-foreground/45">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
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
  hint,
  visible,
  onToggle,
  showLabel,
  hideLabel,
  ...inputProps
}: PasswordFieldProps) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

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
          aria-describedby={describedBy}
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

      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-foreground/45">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
