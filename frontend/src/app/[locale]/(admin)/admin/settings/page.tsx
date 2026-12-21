"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
  PackageSearch,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";

import {
  getCurrentUser,
  type AdminUser,
} from "@/services/auth.service";
import {
  getAdminSettings,
  SettingsRequestError,
  updateAdminSettings,
  type AdminSettings,
  type SettingsFieldErrors,
} from "@/services/settings.service";
import { clearPublicSettingsCache } from "@/lib/usePublicSettings";

type FormValues = {
  storeName: string;
  descriptionEn: string;
  descriptionAr: string;
  supportEmail: string;
  supportPhone: string;
  lowStockThreshold: string;
};

type FieldName = keyof FormValues;

const EMPTY_FORM: FormValues = {
  storeName: "",
  descriptionEn: "",
  descriptionAr: "",
  supportEmail: "",
  supportPhone: "",
  lowStockThreshold: "5",
};

const FIELD_ORDER: FieldName[] = [
  "storeName",
  "descriptionEn",
  "descriptionAr",
  "supportEmail",
  "supportPhone",
  "lowStockThreshold",
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-()\s]{5,30}$/;

function toForm(settings: AdminSettings): FormValues {
  return {
    storeName: settings.storeName || "",
    descriptionEn: settings.storeDescription?.en || "",
    descriptionAr: settings.storeDescription?.ar || "",
    supportEmail: settings.supportEmail || "",
    supportPhone: settings.supportPhone || "",
    lowStockThreshold: String(settings.lowStockThreshold ?? 5),
  };
}

function fieldId(field: FieldName) {
  return `settings-${field}`;
}

function inputClass(hasError: boolean) {
  return `w-full rounded-xl border bg-white px-4 py-3 text-base text-[#25251f] outline-none sm:text-sm transition placeholder:text-gray-400 focus:ring-2 ${
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-[#e8e5dd] focus:border-[#344536] focus:ring-[#344536]/15"
  }`;
}

export default function AdminSettingsPage() {
  const t = useTranslations("AdminSettings");
  const locale = useLocale();

  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [baseline, setBaseline] = useState<FormValues>(EMPTY_FORM);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] =
    useState<SettingsFieldErrors>({});
  const [saved, setSaved] = useState(false);

  const [account, setAccount] = useState<AdminUser | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState(false);
  const [accountReloadKey, setAccountReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    getAdminSettings()
      .then((data) => {
        if (!active) return;

        const nextForm = toForm(data);

        setSettings(data);
        setForm(nextForm);
        setBaseline(nextForm);
      })
      .catch((error: unknown) => {
        if (!active) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : t("loadErrorText")
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey, t]);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((user) => {
        if (active) {
          setAccount(user);
        }
      })
      .catch(() => {
        if (active) {
          setAccount(null);
          setAccountError(true);
        }
      })
      .finally(() => {
        if (active) {
          setAccountLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [accountReloadKey]);

  const validate = (values: FormValues): SettingsFieldErrors => {
    const nextErrors: SettingsFieldErrors = {};

    const storeName = values.storeName.trim();

    if (!storeName) {
      nextErrors.storeName = t("storeNameRequired");
    } else if (storeName.length < 2 || storeName.length > 80) {
      nextErrors.storeName = t("storeNameLength");
    }

    if (values.descriptionEn.trim().length > 600) {
      nextErrors.descriptionEn = t("descriptionTooLong");
    }

    if (values.descriptionAr.trim().length > 600) {
      nextErrors.descriptionAr = t("descriptionTooLong");
    }

    const supportEmail = values.supportEmail.trim();

    if (
      supportEmail &&
      (supportEmail.length > 254 ||
        !EMAIL_PATTERN.test(supportEmail))
    ) {
      nextErrors.supportEmail = t("supportEmailInvalid");
    }

    const supportPhone = values.supportPhone.trim();

    if (supportPhone && !PHONE_PATTERN.test(supportPhone)) {
      nextErrors.supportPhone = t("supportPhoneInvalid");
    }

    const threshold = values.lowStockThreshold.trim();

    if (!/^\d+$/.test(threshold)) {
      nextErrors.lowStockThreshold = t("lowStockRange");
    } else {
      const parsed = Number(threshold);

      if (parsed < 1 || parsed > 1000) {
        nextErrors.lowStockThreshold = t("lowStockRange");
      }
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

      setForm((current) => ({ ...current, [field]: value }));
      setSaved(false);
      setSaveError(null);

      setFieldErrors((current) => {
        if (!current[field]) {
          return current;
        }

        const next = { ...current };
        delete next[field];
        return next;
      });
    };

  const handleBlur = (field: FieldName) => {
    const message = validate(form)[field];

    setFieldErrors((current) => {
      const next = { ...current };

      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }

      return next;
    });
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSaved(false);
    setSaveError(null);

    const nextErrors = validate(form);
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSaveError(t("validationSummary"));

      const firstInvalid = FIELD_ORDER.find(
        (field) => nextErrors[field]
      );

      if (firstInvalid) {
        document.getElementById(fieldId(firstInvalid))?.focus();
      }

      return;
    }

    setSaving(true);

    try {
      const updated = await updateAdminSettings({
        storeName: form.storeName.trim(),
        storeDescription: {
          en: form.descriptionEn.trim(),
          ar: form.descriptionAr.trim(),
        },
        supportEmail: form.supportEmail.trim(),
        supportPhone: form.supportPhone.trim(),
        lowStockThreshold: Number(form.lowStockThreshold.trim()),
      });

      const nextForm = toForm(updated);

      setSettings(updated);
      setForm(nextForm);
      setBaseline(nextForm);
      setFieldErrors({});
      setSaved(true);
      clearPublicSettingsCache();
    } catch (error) {
      if (error instanceof SettingsRequestError) {
        setFieldErrors(error.fieldErrors);
        setSaveError(
          Object.keys(error.fieldErrors).length > 0
            ? t("validationSummary")
            : error.message
        );
      } else {
        setSaveError(
          error instanceof Error
            ? error.message
            : t("saveErrorText")
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const isDirty = FIELD_ORDER.some(
    (field) => form[field] !== baseline[field]
  );

  let updatedLabel: string | null = null;

  if (settings?.updatedAt) {
    const parsed = new Date(settings.updatedAt);

    if (!Number.isNaN(parsed.getTime())) {
      updatedLabel = new Intl.DateTimeFormat(
        locale === "ar" ? "ar-EG" : "en-GB",
        {
          dateStyle: "medium",
          timeStyle: "short",
        }
      ).format(parsed);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-gray-500">
            {t("breadcrumb")}
          </p>

          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            {t("pageTitle")}
          </h2>

          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            {t("pageSubtitle")}
          </p>
        </div>

        {updatedLabel && (
          <p className="text-xs text-gray-400">
            {t("lastUpdated")}: {updatedLabel}
          </p>
        )}
      </div>

      {saved && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4"
        >
          <CheckCircle2
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-green-700"
          />

          <p className="text-sm font-medium text-green-800">
            {t("saved")}
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[320px] items-center justify-center gap-3 rounded-2xl border border-[#e8e5dd] bg-white text-sm text-gray-500">
          <Loader2
            size={19}
            aria-hidden="true"
            className="animate-spin"
          />
          {t("loading")}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>
              <h3 className="text-base font-semibold text-[#25251f]">
                {t("loadErrorTitle")}
              </h3>

              <p className="mt-1 text-sm leading-6 text-gray-600">
                {t("loadErrorText")}
              </p>

              {loadError !== t("loadErrorText") && (
                <p className="mt-2 break-words text-xs text-red-700">
                  {loadError}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setSaveError(null);
              setSaved(false);
              setFieldErrors({});
              setReloadKey((value) => value + 1);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#344536] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a382c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#344536] focus-visible:ring-offset-2"
          >
            <RefreshCw size={15} aria-hidden="true" />
            {t("retry")}
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <form
            noValidate
            aria-busy={saving}
            onSubmit={handleSubmit}
            className="min-w-0 space-y-6"
          >
            {saveError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4"
              >
                <AlertCircle
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-red-700"
                />

                <div>
                  <p className="text-sm font-semibold text-red-900">
                    {t("saveErrorTitle")}
                  </p>

                  <p className="mt-1 break-words text-sm leading-6 text-red-800">
                    {saveError}
                  </p>
                </div>
              </div>
            )}

            <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
              <SectionHeader
                icon={<Store size={19} aria-hidden="true" />}
                title={t("generalTitle")}
                description={t("generalDescription")}
              />

              <div className="grid gap-5 border-t border-[#e8e5dd] p-5 sm:p-6 lg:grid-cols-2">
                <div className="lg:col-span-2">
                  <Field
                    id={fieldId("storeName")}
                    label={t("storeNameLabel")}
                    hint={t("storeNameHint")}
                    error={fieldErrors.storeName}
                  >
                    {(describedBy) => (
                      <input
                        id={fieldId("storeName")}
                        name="storeName"
                        type="text"
                        required
                        maxLength={80}
                        autoComplete="organization"
                        placeholder={t("storeNamePlaceholder")}
                        value={form.storeName}
                        onChange={updateField("storeName")}
                        onBlur={() => handleBlur("storeName")}
                        aria-invalid={Boolean(
                          fieldErrors.storeName
                        )}
                        aria-describedby={describedBy}
                        className={inputClass(
                          Boolean(fieldErrors.storeName)
                        )}
                      />
                    )}
                  </Field>
                </div>

                <Field
                  id={fieldId("descriptionEn")}
                  label={t("descriptionEnLabel")}
                  hint={t("descriptionHint")}
                  error={fieldErrors.descriptionEn}
                >
                  {(describedBy) => (
                    <textarea
                      id={fieldId("descriptionEn")}
                      name="descriptionEn"
                      dir="ltr"
                      rows={4}
                      maxLength={600}
                      placeholder={t("descriptionPlaceholder")}
                      value={form.descriptionEn}
                      onChange={updateField("descriptionEn")}
                      onBlur={() => handleBlur("descriptionEn")}
                      aria-invalid={Boolean(
                        fieldErrors.descriptionEn
                      )}
                      aria-describedby={describedBy}
                      className={`${inputClass(
                        Boolean(fieldErrors.descriptionEn)
                      )} resize-y`}
                    />
                  )}
                </Field>

                <Field
                  id={fieldId("descriptionAr")}
                  label={t("descriptionArLabel")}
                  hint={t("descriptionHint")}
                  error={fieldErrors.descriptionAr}
                >
                  {(describedBy) => (
                    <textarea
                      id={fieldId("descriptionAr")}
                      name="descriptionAr"
                      rows={4}
                      maxLength={600}
                      dir="rtl"
                      placeholder={t("descriptionPlaceholder")}
                      value={form.descriptionAr}
                      onChange={updateField("descriptionAr")}
                      onBlur={() => handleBlur("descriptionAr")}
                      aria-invalid={Boolean(
                        fieldErrors.descriptionAr
                      )}
                      aria-describedby={describedBy}
                      className={`${inputClass(
                        Boolean(fieldErrors.descriptionAr)
                      )} resize-y`}
                    />
                  )}
                </Field>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
              <SectionHeader
                icon={<Mail size={19} aria-hidden="true" />}
                title={t("contactTitle")}
                description={t("contactDescription")}
              />

              <div className="grid gap-5 border-t border-[#e8e5dd] p-5 sm:p-6 lg:grid-cols-2">
                <Field
                  id={fieldId("supportEmail")}
                  label={t("supportEmailLabel")}
                  hint={t("supportEmailHint")}
                  error={fieldErrors.supportEmail}
                >
                  {(describedBy) => (
                    <input
                      id={fieldId("supportEmail")}
                      name="supportEmail"
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                      placeholder={t("supportEmailPlaceholder")}
                      value={form.supportEmail}
                      onChange={updateField("supportEmail")}
                      onBlur={() => handleBlur("supportEmail")}
                      aria-invalid={Boolean(
                        fieldErrors.supportEmail
                      )}
                      aria-describedby={describedBy}
                      className={inputClass(
                        Boolean(fieldErrors.supportEmail)
                      )}
                      dir="ltr"
                    />
                  )}
                </Field>

                <Field
                  id={fieldId("supportPhone")}
                  label={t("supportPhoneLabel")}
                  hint={t("supportPhoneHint")}
                  error={fieldErrors.supportPhone}
                >
                  {(describedBy) => (
                    <input
                      id={fieldId("supportPhone")}
                      name="supportPhone"
                      type="tel"
                      maxLength={30}
                      autoComplete="tel"
                      placeholder={t("supportPhonePlaceholder")}
                      value={form.supportPhone}
                      onChange={updateField("supportPhone")}
                      onBlur={() => handleBlur("supportPhone")}
                      aria-invalid={Boolean(
                        fieldErrors.supportPhone
                      )}
                      aria-describedby={describedBy}
                      className={inputClass(
                        Boolean(fieldErrors.supportPhone)
                      )}
                      dir="ltr"
                    />
                  )}
                </Field>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
              <SectionHeader
                icon={
                  <PackageSearch size={19} aria-hidden="true" />
                }
                title={t("operationsTitle")}
                description={t("operationsDescription")}
              />

              <div className="border-t border-[#e8e5dd] p-5 sm:p-6">
                <div className="max-w-sm">
                  <Field
                    id={fieldId("lowStockThreshold")}
                    label={t("lowStockLabel")}
                    hint={t("lowStockHint")}
                    error={fieldErrors.lowStockThreshold}
                  >
                    {(describedBy) => (
                      <input
                        id={fieldId("lowStockThreshold")}
                        name="lowStockThreshold"
                        type="number"
                        min={1}
                        max={1000}
                        step={1}
                        inputMode="numeric"
                        value={form.lowStockThreshold}
                        onChange={updateField(
                          "lowStockThreshold"
                        )}
                        onBlur={() =>
                          handleBlur("lowStockThreshold")
                        }
                        aria-invalid={Boolean(
                          fieldErrors.lowStockThreshold
                        )}
                        aria-describedby={describedBy}
                        className={inputClass(
                          Boolean(
                            fieldErrors.lowStockThreshold
                          )
                        )}
                      />
                    )}
                  </Field>
                </div>
              </div>
            </section>

            <div className="flex flex-col gap-4 rounded-2xl border border-[#e8e5dd] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                {isDirty ? t("unsavedChanges") : t("noChanges")}
              </p>

              <button
                type="submit"
                disabled={saving || !isDirty}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#344536] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2a382c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#344536] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2
                    size={16}
                    aria-hidden="true"
                    className="animate-spin"
                  />
                ) : (
                  <Save size={16} aria-hidden="true" />
                )}

                {saving ? t("saving") : t("save")}
              </button>
            </div>
          </form>

          <aside className="min-w-0 space-y-6">
            <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
              <SectionHeader
                icon={<UserRound size={19} aria-hidden="true" />}
                title={t("accountTitle")}
                description={t("accountDescription")}
              />

              <div className="border-t border-[#e8e5dd] p-5 sm:p-6">
                {accountLoading ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Loader2
                      size={16}
                      aria-hidden="true"
                      className="animate-spin"
                    />
                    {t("accountLoading")}
                  </div>
                ) : accountError || !account ? (
                  <div>
                    <p className="flex items-start gap-2 text-sm text-red-700">
                      <AlertCircle
                        size={16}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0"
                      />
                      {t("accountError")}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountLoading(true);
                        setAccountError(false);
                        setAccountReloadKey(
                          (value) => value + 1
                        );
                      }}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#344536] underline underline-offset-4"
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      {t("retry")}
                    </button>
                  </div>
                ) : (
                  <dl className="space-y-4">
                    <AccountRow
                      label={t("accountName")}
                      value={account.name}
                    />

                    <AccountRow
                      label={t("accountEmail")}
                      value={account.email}
                      breakAll
                    />

                    <AccountRow
                      label={t("accountRole")}
                      value={
                        account.role === "admin"
                          ? t("roleAdmin")
                          : account.role
                      }
                    />
                  </dl>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#e8e5dd] bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f3ed] text-[#344536]">
                  <ShieldCheck size={19} aria-hidden="true" />
                </span>

                <div>
                  <h3 className="font-semibold">
                    {t("scopeTitle")}
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-gray-500">
                    {t("scopeText")}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#f8f7f4] p-3 text-xs leading-5 text-gray-500">
                <Info
                  size={14}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
                {t("scopeNote")}
              </div>
            </section>

            <section className="rounded-2xl border border-[#e8e5dd] bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f3ed] text-[#344536]">
                  <Phone size={19} aria-hidden="true" />
                </span>

                <p className="text-sm leading-6 text-gray-500">
                  {t("contactStorefrontNote")}
                </p>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 p-5 sm:p-6">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f3ed] text-[#344536]">
        {icon}
      </span>

      <div className="min-w-0">
        <h3 className="font-semibold">{title}</h3>

        <p className="mt-1 text-sm leading-6 text-gray-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const describedBy =
    [
      hint ? `${id}-hint` : null,
      error ? `${id}-error` : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-[#25251f]"
      >
        {label}
      </label>

      {children(describedBy)}

      {hint && (
        <p
          id={`${id}-hint`}
          className="mt-2 text-xs leading-5 text-gray-400"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`${id}-error`}
          className="mt-2 text-xs font-medium leading-5 text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function AccountRow({
  label,
  value,
  breakAll = false,
}: {
  label: string;
  value: string;
  breakAll?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </dt>

      <dd
        className={`mt-1 text-sm text-[#25251f] ${
          breakAll ? "break-all" : "break-words"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
