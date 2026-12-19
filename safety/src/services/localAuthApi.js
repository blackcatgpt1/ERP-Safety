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

  async login(identifier, password) {

    // =====================================
    // CHECK SECURE CONTEXT
    // =====================================

    if (!window.crypto?.subtle) {
        throw new Error(
            "Secure context is required for encrypted login"
        );
    }

    // =====================================
    // REQUEST PUBLIC KEY AND CHALLENGE
    // =====================================

    const { publicKey, challengeId } = await request(
        "/login/challenge",
        {
            method: "POST",
            body: JSON.stringify({
                identifier,
            }),
        }
    );

    // =====================================
    // IMPORT RSA PUBLIC KEY
    // =====================================

    const publicKeyBytes = Uint8Array.from(
        atob(publicKey),
        (character) => character.charCodeAt(0)
    );

    const cryptoKey = await window.crypto.subtle.importKey(
        "spki",
        publicKeyBytes,
        {
            name: "RSA-OAEP",
            hash: "SHA-256",
        },
        false,
        ["encrypt"]
    );

    // =====================================
    // ENCRYPT PASSWORD
    // =====================================

    const encoder = new TextEncoder();

    const passwordBytes = encoder.encode(password);

    let encrypted;

    try {

        if (passwordBytes.length > 318) {
            throw new Error("Password exceeds encryption limit");
        }

        encrypted = await window.crypto.subtle.encrypt(
            {
                name: "RSA-OAEP",
                label: encoder.encode(challengeId),
            },
            cryptoKey,
            passwordBytes
        );

    } finally {

        passwordBytes.fill(0);

    }

    // =====================================
    // CONVERT ENCRYPTED PASSWORD TO BASE64
    // =====================================

    const encryptedPassword = btoa(
        String.fromCharCode(
            ...new Uint8Array(encrypted)
        )
    );

    // =====================================
    // SEND ENCRYPTED LOGIN REQUEST
    // =====================================

    return request("/login", {
        method: "POST",
        body: JSON.stringify({
            identifier,
            challengeId,
            encryptedPassword,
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
