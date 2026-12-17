const BASE_URL = `${API_BASE}/auth/local`;
import { API_BASE } from "../config/api";

async function request(endpoint, options = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    const error = new Error(
      result?.message || "Authentication failed"
    );

    error.status = response.status;

    throw error;
  }

  return result.data;
}

export const localAuthApi = {

  register(data) {
    return request("/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  login(identifier, password) {
    return request("/login", {
      method: "POST",
      body: JSON.stringify({
        identifier,
        password,
      }),
    });
  },

  logout() {
    return request("/logout", {
      method: "POST",
    });
  },

  me() {
    return request("/me", {
      method: "GET",
    });
  },

  getPermissions() {
    return request("/permissions", {
      method: "GET",
    });
  },
};

export default localAuthApi;
