const API_URL = process.env.NEXT_PUBLIC_API_URL;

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