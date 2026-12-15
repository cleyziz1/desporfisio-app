/**
 * Live Clinic API client with strict transport safety & graceful local fallback.
 * Never fires plaintext HTTP requests from HTTPS public origins (prevents mixed-content leaks).
 */
const PRIVATE_HOST_RE =
  /^(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/i;

export function getApiBase() {
  if (typeof location === "undefined") return null;
  const host = location.hostname || "";
  // Only contact local Clinic Backend (:4000) when running on localhost or private clinic LAN over HTTP
  if (location.protocol === "http:" && PRIVATE_HOST_RE.test(host)) {
    return `http://${host}:4000`;
  }
  // Future production HTTPS clinic API endpoint can be configured via Vite env VITE_API_BASE (must be https://)
  const configured = typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE;
  if (configured && /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[a-z0-9._/-]*)?$/i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return null;
}

async function safeFetch(path, options = {}) {
  const base = getApiBase();
  if (!base) {
    return { ok: false, offline: true };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${base}${path}`, {
      ...options,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: await res.json() };
  } catch {
    return { ok: false, offline: true };
  }
}

export async function fetchPatientBundle(code) {
  const clean = String(code || "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,24}$/.test(clean)) return { ok: false };
  return safeFetch(`/api/patient/${encodeURIComponent(clean)}`);
}

export async function postAppointment(payload) {
  return safeFetch("/api/appointments", { method: "POST", body: JSON.stringify(payload) });
}

export async function postPainLog(payload) {
  return safeFetch("/api/pain-logs", { method: "POST", body: JSON.stringify(payload) });
}

export async function postArrivalCheckin(payload) {
  return safeFetch("/api/checkins", { method: "POST", body: JSON.stringify(payload) });
}
