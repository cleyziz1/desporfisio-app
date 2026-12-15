/**
 * Live Clinic API client with graceful offline fallback.
 * Connects both localhost and LAN mobile devices (e.g. 192.168.1.4) to the Clinic Backend (port 4000).
 */
export function getApiBase() {
  const host = typeof location !== "undefined" && location.hostname ? location.hostname : "127.0.0.1";
  return `http://${host}:4000`;
}

async function safeFetch(path, options = {}) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${getApiBase()}${path}`, {
      ...options,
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
  if (!clean) return { ok: false };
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
