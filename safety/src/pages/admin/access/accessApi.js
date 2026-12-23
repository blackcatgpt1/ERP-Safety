import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "../../../config/api";

export async function accessRequest(path, method = "GET", body) {
  const response = await fetch(API_BASE + path, {
    method, credentials: "include", cache: "no-store",
    headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success !== true) throw new Error(result.message || "Request failed");
  return result.data;
}

export function useAccessData() {
  const [data, setData] = useState({ roles: [], permissions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [roles, permissions] = await Promise.all([
        accessRequest("/admin/access/roles"), accessRequest("/admin/permissions"),
      ]);
      const next = { roles, permissions };
      setData(next);
      return next;
    } catch (err) {
      setError(err.message);
      return null;
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { ...data, loading, error, reload };
}

export const labelModule = (value) => String(value || "Other").replace(/[_-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
