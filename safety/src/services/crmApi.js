import { API_BASE } from "../config/api";

const BASE_URL = `${API_BASE}/crm`;

const ALLOWED_MODULES = ["leads", "contacts", "accounts", "deals"];

async function request(endpoint, params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  const url = `${BASE_URL}${endpoint}${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || `CRM request failed (${response.status})`,
    );
  }

  return result.data;
}

function validateModule(moduleName) {
  if (!ALLOWED_MODULES.includes(moduleName)) {
    throw new Error("Invalid CRM module");
  }
}



async function createRequest(moduleName, data) {
    validateModule(moduleName);

    const response = await fetch(
        `${BASE_URL}/${moduleName}`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(data)
        }
    );

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {
        throw new Error(
            result?.message ||
            `Unable to create record (${response.status})`
        );
    }

    return result.data;
}


export const crmApi = {



    // =========================================
    // CREATE RECORDS
    // =========================================

    createLead(data) {
        return createRequest("leads", data);
    },

    createContact(data) {
        return createRequest("contacts", data);
    },

    createAccount(data) {
        return createRequest("accounts", data);
    },

    createDeal(data) {
        return createRequest("deals", data);
    },

    createRecord(moduleName, data) {
        return createRequest(moduleName, data);
    },

    async deleteRecord(moduleName, id) {
        validateModule(moduleName);
        const response = await fetch(`${BASE_URL}/${moduleName}/${encodeURIComponent(id)}`, {
            method: "DELETE",
            credentials: "include",
            headers: { Accept: "application/json" },
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.success) {
            throw new Error(result?.message || `Unable to delete record (${response.status})`);
        }
        return result.data;
    },

    async updateRecord(moduleName, id, data) {
        validateModule(moduleName);
        const response = await fetch(`${BASE_URL}/${moduleName}/${encodeURIComponent(id)}`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(data),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.success) {
            throw new Error(result?.message || `Unable to update record (${response.status})`);
        }
        return result.data;
    },


    
  // =========================================
  // DASHBOARD
  // =========================================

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

  // =========================================
  // LEADS
  // =========================================

  getLeads(params = {}) {
    const { status, source, ...rest } = params;

    return request("/leads", {
      ...rest,
      lead_status: rest.lead_status ?? status,
      lead_source: rest.lead_source ?? source,
    });
  },

  getLead(id) {
    return request(`/leads/${encodeURIComponent(id)}`);
  },

  // =========================================
  // CONTACTS
  // =========================================

  getContacts(params = {}) {
    return request("/contacts", params);
  },

  getContact(id) {
    return request(`/contacts/${encodeURIComponent(id)}`);
  },

  // =========================================
  // ACCOUNTS
  // =========================================

  getAccounts(params = {}) {
    return request("/accounts", params);
  },

  getAccount(id) {
    return request(`/accounts/${encodeURIComponent(id)}`);
  },

  // =========================================
  // DEALS
  // =========================================

  getDeals(params = {}) {
    return request("/deals", params);
  },

  getDeal(id) {
    return request(`/deals/${encodeURIComponent(id)}`);
  },

  // =========================================
  // SHARED MODULE API
  // =========================================

  getRecords(moduleName, params = {}) {
    validateModule(moduleName);

    if (moduleName === "leads") {
      return crmApi.getLeads(params);
    }

    return request(`/${moduleName}`, params);
  },

  getFieldOptions(moduleName) {
    validateModule(moduleName);
    return request(`/${moduleName}/options`);
  },

  getRecord(moduleName, id) {
    validateModule(moduleName);

    return request(`/${moduleName}/${encodeURIComponent(id)}`);
  },
};

export default crmApi;
