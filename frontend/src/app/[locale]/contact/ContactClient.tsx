"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Info,
  Mail,
  Phone,
  Send,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { usePublicSettings } from "@/lib/usePublicSettings";

type FieldName = "name" | "email" | "subject" | "message";
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const EMPTY_FORM: FormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

const FIELD_ORDER: FieldName[] = [
  "name",
  "email",
  "subject",
  "message",
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fieldClass(hasError: boolean) {
  return `w-full rounded-xl border bg-background px-4 py-3 text-base text-foreground outline-none sm:text-sm transition placeholder:text-foreground/35 focus:ring-2 ${
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-border focus:border-secondary focus:ring-secondary/15"
  }`;
}

export default function ContactClient() {
  const t = useTranslations("ContactPage");
  const settings = usePublicSettings();

  const supportEmail = settings?.supportEmail?.trim() || "";
  const supportPhone = settings?.supportPhone?.trim() || "";
  const hasSupportChannels = Boolean(supportEmail || supportPhone);
  const phoneHref = supportPhone.replace(/[^0-9+]/g, "");

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [outcome, setOutcome] = useState<"idle" | "notSent">("idle");

  const validate = (formValues: FormValues): FormErrors => {
    const nextErrors: FormErrors = {};

    const name = formValues.name.trim();

    if (!name) {
      nextErrors.name = t("errors.nameRequired");
    } else if (name.length < 2) {
      nextErrors.name = t("errors.nameShort");
    } else if (name.length > 100) {
      nextErrors.name = t("errors.nameLong");
    }

    const email = formValues.email.trim();

    if (!email) {
      nextErrors.email = t("errors.emailRequired");
    } else if (email.length > 254) {
      nextErrors.email = t("errors.emailLong");
    } else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = t("errors.emailInvalid");
    }

    const subject = formValues.subject.trim();

    if (!subject) {
      nextErrors.subject = t("errors.subjectRequired");
    } else if (subject.length < 3) {
      nextErrors.subject = t("errors.subjectShort");
    } else if (subject.length > 150) {
      nextErrors.subject = t("errors.subjectLong");
    }

    const message = formValues.message.trim();

    if (!message) {
      nextErrors.message = t("errors.messageRequired");
    } else if (message.length < 10) {
      nextErrors.message = t("errors.messageShort");
    } else if (message.length > 2000) {
      nextErrors.message = t("errors.messageLong");
    }

    return nextErrors;
  };

  const updateField =
    (field: FieldName) =>
    (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement
      >
    ) => {
      const value = event.target.value;

      setValues((current) => ({ ...current, [field]: value }));
      setOutcome("idle");

      setErrors((current) => {
        if (!current[field]) {
          return current;
        }

        const next = { ...current };
        delete next[field];
        return next;
      });
    };

  const handleBlur = (field: FieldName) => {
    const message = validate(values)[field];

    setErrors((current) => {
      const next = { ...current };

      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }

      return next;
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setOutcome("idle");

      const firstInvalid = FIELD_ORDER.find(
        (field) => nextErrors[field]
      );

      if (firstInvalid) {
        document
          .getElementById(`contact-${firstInvalid}`)
          ?.focus();
      }

      return;
    }

    // No contact delivery service is connected yet. Keep the validated
    // message visible and state plainly that nothing was sent.
    setOutcome("notSent");
  };

  const tips = [t("tip1"), t("tip2"), t("tip3")];

  return (
    <main className="bg-background">
      <section className="px-5 pb-20 pt-14 sm:pt-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
              {t("eyebrow")}
            </span>

            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-primary sm:text-5xl">
              {t("title")}
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-8 text-foreground/70 sm:text-base">
              {t("intro")}
            </p>
          </div>

          <div className="mt-12 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
            <form
              noValidate
              onSubmit={handleSubmit}
              className="rounded-3xl border border-border bg-surface p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-primary">
                    {t("formTitle")}
                  </h2>

                  <p className="mt-1 text-sm text-foreground/55">
                    {t("formDescription")}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-secondary sm:flex"
                >
                  <Send size={19} />
                </span>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field
                  id="contact-name"
                  label={t("nameLabel")}
                  error={errors.name}
                >
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={100}
                    placeholder={t("namePlaceholder")}
                    value={values.name}
                    onChange={updateField("name")}
                    onBlur={() => handleBlur("name")}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name ? "contact-name-error" : undefined
                    }
                    className={fieldClass(Boolean(errors.name))}
                  />
                </Field>

                <Field
                  id="contact-email"
                  label={t("emailLabel")}
                  error={errors.email}
                >
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={254}
                    placeholder={t("emailPlaceholder")}
                    value={values.email}
                    onChange={updateField("email")}
                    onBlur={() => handleBlur("email")}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email
                        ? "contact-email-error"
                        : undefined
                    }
                    className={fieldClass(Boolean(errors.email))}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field
                    id="contact-subject"
                    label={t("subjectLabel")}
                    error={errors.subject}
                  >
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      autoComplete="off"
                      maxLength={150}
                      placeholder={t("subjectPlaceholder")}
                      value={values.subject}
                      onChange={updateField("subject")}
                      onBlur={() => handleBlur("subject")}
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={
                        errors.subject
                          ? "contact-subject-error"
                          : undefined
                      }
                      className={fieldClass(
                        Boolean(errors.subject)
                      )}
                    />
                  </Field>
                </div>

                <div className="sm:col-span-2">
                  <Field
                    id="contact-message"
                    label={t("messageLabel")}
                    error={errors.message}
                  >
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={6}
                      autoComplete="off"
                      maxLength={2000}
                      placeholder={t("messagePlaceholder")}
                      value={values.message}
                      onChange={updateField("message")}
                      onBlur={() => handleBlur("message")}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={
                        errors.message
                          ? "contact-message-error"
                          : undefined
                      }
                      className={`${fieldClass(
                        Boolean(errors.message)
                      )} resize-y`}
                    />
                  </Field>
                </div>
              </div>

              {outcome === "notSent" && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      size={18}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-amber-700"
                    />

                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        {t("notConnectedTitle")}
                      </p>

                      <p className="mt-1 text-sm leading-6 text-amber-800">
                        {t("notConnectedText")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:w-auto"
                >
                  <Send size={16} aria-hidden="true" />
                  {t("submit")}
                </button>

                <p className="max-w-sm text-xs leading-5 text-foreground/50">
                  {t("formNote")}
                </p>
              </div>
            </form>

            <aside className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-primary">
                {t("asideTitle")}
              </h2>

              <p className="mt-2 text-sm leading-7 text-foreground/60">
                {t("asideDescription")}
              </p>

              <ul className="mt-5 space-y-3">
                {tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                      <Check size={14} aria-hidden="true" />
                    </span>

                    <span className="text-sm leading-6 text-foreground/70">
                      {tip}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-start gap-3 rounded-2xl bg-background p-4">
                <Info
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-secondary"
                />

                <p className="text-xs leading-6 text-foreground/55">
                  {t("asideNote")}
                </p>
              </div>

              {hasSupportChannels && (
                <div className="mt-6 border-t border-border pt-6">
                  <h3 className="text-sm font-semibold text-primary">
                    {t("channelsTitle")}
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-foreground/60">
                    {t("channelsDescription")}
                  </p>

                  <div className="mt-4 space-y-3">
                    {supportEmail && (
                      <a
                        href={`mailto:${supportEmail}`}
                        className="flex items-center gap-3 text-sm font-medium text-secondary transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/10">
                          <Mail size={15} aria-hidden="true" />
                        </span>
                        <span className="break-all" dir="ltr">
                          {supportEmail}
                        </span>
                      </a>
                    )}

                    {supportPhone && (
                      <a
                        href={`tel:${phoneHref}`}
                        className="flex items-center gap-3 text-sm font-medium text-secondary transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/10">
                          <Phone size={15} aria-hidden="true" />
                        </span>
                        <span dir="ltr" className="min-w-0 break-all">{supportPhone}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6 border-t border-border pt-6">
                <h3 className="text-sm font-semibold text-primary">
                  {t("browseTitle")}
                </h3>

                <p className="mt-1 text-sm leading-6 text-foreground/60">
                  {t("browseDescription")}
                </p>

                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-secondary transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  {t("browseButton")}
                  <ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 flex items-center gap-1.5 text-sm font-medium text-foreground/75"
      >
        {label}
        <span aria-hidden="true" className="text-secondary">
          *
        </span>
      </label>

      {children}

      {error && (
        <p
          id={`${id}-error`}
          className="mt-2 text-xs leading-5 text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
