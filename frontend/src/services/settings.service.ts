const API_URL =
  typeof window !== "undefined"
    ? "/api"
    : process.env.BACKEND_API_URL;

type ApiErrorResponse = {
  message?: string;
  errors?: {
    field?: string;
    message?: string;
  }[];
};

export type LocalizedDescription = {
  en: string;
  ar: string;
};

export type PublicSettings = {
  storeName: string;
  storeDescription: LocalizedDescription;
  supportEmail: string;
  supportPhone: string;
};

export type AdminSettings = PublicSettings & {
  lowStockThreshold: number;
  updatedAt: string | null;
};

export type SettingsInput = {
  storeName: string;
  storeDescription: LocalizedDescription;
  supportEmail: string;
  supportPhone: string;
  lowStockThreshold: number;
};

export type SettingsFieldErrors = Partial<
  Record<
    | "storeName"
    | "descriptionEn"
    | "descriptionAr"
    | "supportEmail"
    | "supportPhone"
    | "lowStockThreshold",
    string
  >
>;

export class SettingsRequestError extends Error {
  fieldErrors: SettingsFieldErrors;

  constructor(message: string, fieldErrors: SettingsFieldErrors = {}) {
    super(message);
    this.name = "SettingsRequestError";
    this.fieldErrors = fieldErrors;
  }
}

function mapServerField(field?: string): keyof SettingsFieldErrors | null {
  switch (field) {
    case "storeName":
      return "storeName";
    case "storeDescription.en":
      return "descriptionEn";
    case "storeDescription.ar":
      return "descriptionAr";
    case "supportEmail":
      return "supportEmail";
    case "supportPhone":
      return "supportPhone";
    case "lowStockThreshold":
      return "lowStockThreshold";
    default:
      return null;
  }
}

function parseError(
  data: unknown,
  fallback: string
): SettingsRequestError {
  const fieldErrors: SettingsFieldErrors = {};
  let message = fallback;

  if (data && typeof data === "object") {
    const errorData = data as ApiErrorResponse;

    if (
      typeof errorData.message === "string" &&
      errorData.message.trim().length > 0
    ) {
      message = errorData.message;
    }

    if (Array.isArray(errorData.errors)) {
      const generalMessages: string[] = [];

      for (const error of errorData.errors) {
        const field = mapServerField(error?.field);

        if (
          field &&
          typeof error.message === "string" &&
          error.message.trim().length > 0
        ) {
          fieldErrors[field] = error.message;
        } else if (
          typeof error?.message === "string" &&
          error.message.trim().length > 0
        ) {
          generalMessages.push(error.message);
        }
      }

      if (
        generalMessages.length > 0 &&
        message === fallback
      ) {
        message = generalMessages.join(", ");
      }
    }
  }

  return new SettingsRequestError(message, fieldErrors);
}

export async function getAdminSettings(): Promise<AdminSettings> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/settings`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw parseError(data, "Failed to load settings");
  }

  return data.settings as AdminSettings;
}

export async function updateAdminSettings(
  input: SettingsInput
): Promise<AdminSettings> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw parseError(data, "Failed to save settings");
  }

  return data.settings as AdminSettings;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/settings/public`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw parseError(data, "Failed to load store settings");
  }

  return data.settings as PublicSettings;
}
