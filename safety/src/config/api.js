// Both Vite (local) and Netlify (deployed) proxy this same-origin path.
// Do not use an absolute Catalyst URL here: session cookies belong to the ERP origin.
export const API_BASE = "/server/erp_api";
