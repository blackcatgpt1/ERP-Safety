const BASE_URL = `${API_BASE}/crm`;
import { API_BASE } from "../config/api";

async function request(endpoint, params = {}) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            value !== ""
        ) {
            query.set(key, String(value));
        }
    });

    const queryString = query.toString();

    const url = `${BASE_URL}${endpoint}${
        queryString ? `?${queryString}` : ""
    }`;

    const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
            Accept: "application/json"
        }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || "Unable to load CRM data"
        );
    }

    return result.data;
}

export const crmApi = {

    getOverview() {
        return request("/overview");
    },

    getPipeline() {
        return request("/pipeline");
    },

    getLeadSources() {
        return request("/lead-sources");
    },

    getLeadStatuses() {
        return request("/lead-statuses");
    },

    getLeads(params = {}) {
        return request("/leads", params);
    }

};

export default crmApi;