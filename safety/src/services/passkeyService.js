import {
    startRegistration,
    startAuthentication,
    browserSupportsWebAuthn,
} from "@simplewebauthn/browser";

import { API_BASE } from "../config/api";

const BASE_URL = `${API_BASE}/auth/passkey`;

async function request(endpoint, method = "POST", body = {}) {

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        method,
        credentials: "include",
        cache: "no-store",

        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
        },

        ...(method !== "GET" && {
            body: JSON.stringify(body),
        }),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {

        const error = new Error(
            result?.message || "Security Key request failed"
        );

        error.status = response.status;

        throw error;
    }

    return result.data;
}

async function registerSecurityKey(password, deviceName) {

    if (!browserSupportsWebAuthn()) {
        throw new Error("Browser does not support WebAuthn");
    }

    const { challengeId, options } = await request(
        "/register/options",
        "POST",
        { password }
    );

    const response = await startRegistration({
        optionsJSON: options,
    });

    return request("/register/verify", "POST", {
        challengeId,
        response,
        deviceName,
    });
}

async function loginWithSecurityKey() {

    if (!browserSupportsWebAuthn()) {
        throw new Error("Browser does not support WebAuthn");
    }

    const options = await request("/login/options");

    const response = await startAuthentication({
        optionsJSON: options,
    });

    return request("/login/verify", "POST", {
        response,
    });
}

async function getSecurityKeys() {
    return request("/keys", "GET");
}

export default {
    registerSecurityKey,
    loginWithSecurityKey,
    getSecurityKeys,
};
