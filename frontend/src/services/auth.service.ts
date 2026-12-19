const API_URL =
  typeof window !== "undefined"
    ? "/api"
    : process.env.BACKEND_API_URL;
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "customer";
};

type LoginResponse = {
  success: boolean;
  message: string;
  user: AdminUser;
};

export async function loginAdmin(
  email: string,
  password: string
): Promise<LoginResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  if (data.user?.role !== "admin") {
    throw new Error("You do not have admin access");
  }

  return data as LoginResponse;
}

export async function getCurrentUser(): Promise<AdminUser> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/auth/me`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Authentication required");
  }

  return data.user as AdminUser;
}

type ApiErrorResponse = {
  message?: string;
  errors?: {
    field?: string;
    message?: string;
  }[];
};

export class AuthApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function getApiErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const errorData = data as ApiErrorResponse;

    if (
      typeof errorData.message === "string" &&
      errorData.message.trim().length > 0
    ) {
      return errorData.message;
    }

    if (Array.isArray(errorData.errors)) {
      const message = errorData.errors.find(
        (error) =>
          typeof error?.message === "string" &&
          error.message.trim().length > 0
      )?.message;

      if (message) {
        return message;
      }
    }
  }

  return fallback;
}

function getApiFieldErrors(data: unknown): Record<string, string> {
  if (!data || typeof data !== "object") {
    return {};
  }

  const errors = (data as ApiErrorResponse).errors;

  if (!Array.isArray(errors)) {
    return {};
  }

  const fieldErrors: Record<string, string> = {};

  for (const error of errors) {
    if (
      typeof error?.field === "string" &&
      error.field.trim().length > 0 &&
      typeof error?.message === "string"
    ) {
      fieldErrors[error.field] = error.message;
    }
  }

  return fieldErrors;
}

async function postAuth(
  path: "/auth/register" | "/auth/login" | "/auth/logout",
  payload: Record<string, string>
): Promise<unknown> {
  if (!API_URL) {
    throw new AuthApiError("API URL is not configured", -1);
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AuthApiError("Unable to reach the store", 0);
  }

  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new AuthApiError(
      getApiErrorMessage(data, "Authentication request failed"),
      response.status,
      getApiFieldErrors(data)
    );
  }

  return data;
}

export type RegisterResponse = {
  success: boolean;
  message: string;
  user: AdminUser;
};

export async function registerCustomer(
  name: string,
  email: string,
  password: string
): Promise<RegisterResponse> {
  const data = await postAuth("/auth/register", {
    name,
    email,
    password,
  });

  return data as RegisterResponse;
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<LoginResponse> {
  const data = await postAuth("/auth/login", {
    email,
    password,
  });

  return data as LoginResponse;
}

export async function logoutUser(): Promise<void> {
  await postAuth("/auth/logout", {});
}
