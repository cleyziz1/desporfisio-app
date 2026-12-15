import "./styles.css";
import {
  CLINIC,
  VARIANTS,
  TEAM,
  EXERCISE_PROTOCOLS,
  ICE_HEAT_GUIDE,
  REVIEWS,
  DEFAULT_EVOLUTION_LOGS,
  TIME_SLOTS,
} from "./data.js";
import {
  platformName,
  initNativeShell,
  syncNativeStatusBar,
  hapticTap,
  hapticSuccess,
  loadStored,
  saveStored,
  clearAllStored,
  scheduleReminder,
  shareSummary,
} from "./native.js";
import { renderQrToCanvas, downloadPrintableQrPlaque } from "./qr.js";
import { fetchPatientBundle, postAppointment, postPainLog, postArrivalCheckin } from "./api.js";

/* ==========================================================================
   HELPERS
   ========================================================================== */
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", "").trim(), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function timeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

// Strict XSS HTML entity escaper & URL protocol allowlist
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeYouTubeUrl(url, fallbackQuery = "exercicio fisioterapia") {
  try {
    const u = new URL(String(url || "").trim());
    const allowed = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
    if (u.protocol === "https:" && allowed.has(u.hostname.toLowerCase())) {
      return u.toString();
    }
  } catch {
    // Fall through to safe search URL
  }
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(String(fallbackQuery || "fisioterapia").slice(0, 100))}`;
}

function safeHttpsUrl(url) {
  try {
    const u = new URL(String(url || "").trim());
    if (u.protocol === "https:" && u.toString().length <= 512) return u.toString();
  } catch {
    return null;
  }
  return null;
}

/* ==========================================================================
   APP STATE
   ========================================================================== */
const STORAGE_KEYS = [
  "profile",
  "doneExercises",
  "appointments",
  "evolutionLogs",
  "prepChecks",
  "qrUrl",
];

const state = {
  tab: "home",
  protocolId: "coluna",
  iceHeatId: "recente",
  qrUrl: CLINIC.appDownloadUrl,
  profile: {
    accessCode: "",
    name: "",
    goal: "",
    insurance: "Particular",
    cardNum: "",
    sessionsDone: 4,
    sessionsTotal: 10,
    focusId: "coluna",
  },
  customExercises: null, // populated when synced with Clinic Backend by patient accessCode!
  doneExercises: {},
  prepChecks: { roupa: false, exames: false, agua: false },
  appointments: [],
  evolutionLogs: [...DEFAULT_EVOLUTION_LOGS],
  booking: {
    serviceId: "ortopedia",
    proId: "any",
    mode: "Particular",
    dayLabel: "",
    slot: "09:00",
  },
  evaMood: "Movimento livre",
  activeTimer: null,
};

const todayKey = () => new Date().toISOString().slice(0, 10);

/* ==========================================================================
   TOAST NOTIFICATION
   ========================================================================== */
const toastEl = document.getElementById("app-toast");
let toastTimeout = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastEl.classList.remove("is-visible"), 2700);
}

/* ==========================================================================
   CONTINUOUS FULL-BACKGROUND COLOR MORPH + NATIVE STATUS BAR SYNC
   ========================================================================== */
const root = document.documentElement;
let currentRgb = hexToRgb("#0E7C72");
let targetRgb = [...currentRgb];

function setThemeColor(hex, accent) {
  targetRgb = hexToRgb(hex);
  root.style.setProperty("--accent", accent || "#8BF6E7");
  syncNativeStatusBar(hex, false);
}

/* ==========================================================================
   LIVING MINI PHYSIOTHERAPY ICON DIAL (Reacts smoothly to scroll!)
   ========================================================================== */
const dialRing = document.getElementById("dial-ring");
const dialLegR = document.getElementById("dial-leg-r");
const dialLegL = document.getElementById("dial-leg-l");
const dialArmG = document.getElementById("dial-arm-g");
const dialArmU = document.getElementById("dial-arm-u");
const dialSpine = document.getElementById("dial-spine");
const dialHead = document.getElementById("dial-head");

const DIAL_POSES = [
  { hip: [37, 44], mid: [39, 36], sh: [40, 28], hd: [41, 20], kL: [33, 53], fL: [30, 62], kR: [42, 53], fR: [45, 62], eG: [31, 35], hG: [25, 43], eU: [49, 23], hU: [55, 14] },
  { hip: [29, 46], mid: [29, 36], sh: [37, 30], hd: [45, 33], kL: [36, 51], fL: [31, 61], kR: [40, 52], fR: [36, 62], eG: [43, 39], hG: [39, 46], eU: [40, 38], hU: [35, 35] },
  { hip: [35, 45], mid: [40, 39], sh: [45, 34], hd: [51, 34], kL: [26, 53], fL: [18, 61], kR: [29, 55], fR: [22, 63], eG: [48, 47], hG: [51, 60], eU: [45, 22], hU: [45, 11] },
];

function renderDial(progress) {
  if (!dialSpine) return;
  const circ = 213.6;
  dialRing.style.strokeDashoffset = (circ * (1 - clamp(progress, 0, 1))).toFixed(1);
  const f = clamp(progress, 0, 1) * (DIAL_POSES.length - 1);
  const i = Math.min(DIAL_POSES.length - 2, Math.floor(f));
  const u = smoothstep(f - i);
  const A = DIAL_POSES[i];
  const B = DIAL_POSES[i + 1];
  const p = {};
  for (const k in A) p[k] = [lerp(A[k][0], B[k][0], u), lerp(A[k][1], B[k][1], u)];
  dialLegR.setAttribute("d", `M ${p.hip[0]} ${p.hip[1]} L ${p.kR[0]} ${p.kR[1]} L ${p.fR[0]} ${p.fR[1]}`);
  dialLegL.setAttribute("d", `M ${p.hip[0]} ${p.hip[1]} L ${p.kL[0]} ${p.kL[1]} L ${p.fL[0]} ${p.fL[1]}`);
  dialArmG.setAttribute("d", `M ${p.sh[0]} ${p.sh[1]} L ${p.eG[0]} ${p.eG[1]} L ${p.hG[0]} ${p.hG[1]}`);
  dialArmU.setAttribute("d", `M ${p.sh[0]} ${p.sh[1]} L ${p.eU[0]} ${p.eU[1]} L ${p.hU[0]} ${p.hU[1]}`);
  dialSpine.setAttribute("d", `M ${p.hip[0]} ${p.hip[1]} Q ${p.mid[0]} ${p.mid[1]} ${p.sh[0]} ${p.sh[1]}`);
  dialHead.setAttribute("cx", p.hd[0].toFixed(1));
  dialHead.setAttribute("cy", p.hd[1].toFixed(1));
}

function onScrollUpdate() {
  const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  renderDial(clamp(window.scrollY / maxS, 0, 1));
}

/* ==========================================================================
   TAB SWITCHING
   ========================================================================== */
const TAB_THEMES = {
  home: null, // follows active treatment protocol color!
  exercises: null, // follows active protocol color!
  agenda: { bg: "#14446D", accent: "#92D4FF" },
  evolution: { bg: "#3B2D5C", accent: "#DFC0FF" },
  clinic: { bg: "#102837", accent: "#84EFE2" },
};

function getActiveProtocol() {
  const base = EXERCISE_PROTOCOLS.find((p) => p.id === state.protocolId) || EXERCISE_PROTOCOLS[0];
  if (state.customExercises && state.customExercises.length && state.profile.accessCode && state.protocolId === state.profile.focusId) {
    return {
      ...base,
      subtitle: `Plano sincronizado da clínica (${state.profile.accessCode})`,
      exercises: state.customExercises,
    };
  }
  return base;
}

function switchTab(tabId) {
  if (!(tabId in TAB_THEMES)) return;
  state.tab = tabId;
  hapticTap("light");

  document.querySelectorAll(".tab-view").forEach((v) => {
    const active = v.dataset.tab === tabId;
    v.hidden = !active;
    v.classList.toggle("is-active", active);
  });

  document.querySelectorAll(".tabbar__item").forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  window.scrollTo({ top: 0, behavior: "instant" });

  if (tabId === "home" || tabId === "exercises") {
    const proto = getActiveProtocol();
    setThemeColor(proto.color, proto.accent);
  } else {
    setThemeColor(TAB_THEMES[tabId].bg, TAB_THEMES[tabId].accent);
  }
  onScrollUpdate();
}

document.querySelectorAll(".tabbar__item").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});
document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.jumpTab));
});
document.getElementById("brand-home-btn")?.addEventListener("click", () => switchTab("home"));
document.getElementById("mini-physio-dial")?.addEventListener("click", () => switchTab("evolution"));

/* ==========================================================================
   TAB 1: PATIENT DASHBOARD RENDERING
   ========================================================================== */
function renderDashboard() {
  const proto = getActiveProtocol();
  const today = todayKey();

  // Greeting (escaped against DOM XSS)
  const helloEl = document.getElementById("greeting-hello");
  if (helloEl) {
    const greet = timeGreeting();
    const safeName = state.profile.name ? escapeHtml(state.profile.name.slice(0, 60)) : "";
    helloEl.innerHTML = safeName
      ? `${greet}, ${safeName}! Como está seu <em>corpo hoje</em>?`
      : `${greet}! Como está seu <em>corpo hoje</em>?`;
  }

  // Active Treatment Plan card
  const doneS = state.profile.sessionsDone ?? 4;
  const totalS = state.profile.sessionsTotal ?? 10;
  const pctS = clamp(Math.round((doneS / Math.max(1, totalS)) * 100), 0, 100);
  document.getElementById("plan-session-badge").textContent = `Sessão ${doneS} de ${totalS}`;
  document.getElementById("plan-focus-title").textContent = proto.label;
  document.getElementById("plan-ring-pct").textContent = `${pctS}%`;
  const ring = document.getElementById("plan-ring-fill");
  if (ring) ring.style.strokeDashoffset = (182.2 * (1 - pctS / 100)).toFixed(1);

  const nextAppt = state.appointments[0];
  const nextEl = document.getElementById("plan-next-session");
  if (nextEl) {
    nextEl.textContent = nextAppt
      ? `Próxima sessão: ${nextAppt.day} às ${nextAppt.slot} (${nextAppt.pro})`
      : "Sem sessão marcada · Toque em Ver agenda";
  }

  // Focus pills inside plan card
  const focusHost = document.getElementById("dash-focus-pills");
  if (focusHost) {
    focusHost.innerHTML = EXERCISE_PROTOCOLS.map(
      (p) =>
        `<button class="pill-chip ${p.id === proto.id ? "is-active" : ""}" type="button" data-dash-focus="${p.id}">${p.label}</button>`
    ).join("");
    focusHost.querySelectorAll("[data-dash-focus]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.protocolId = btn.dataset.dashFocus;
        state.profile.focusId = state.protocolId;
        await saveStored("profile", state.profile);
        hapticTap("light");
        const nextP = getActiveProtocol();
        if (state.tab === "home") setThemeColor(nextP.color, nextP.accent);
        renderDashboard();
        renderExercisesUI();
      });
    });
  }

  // Today's home routine summary + next plain-language exercise preview
  const doneCount = proto.exercises.filter((ex) => state.doneExercises[ex.id] === today).length;
  const totalEx = proto.exercises.length;
  const pctEx = Math.round((doneCount / Math.max(1, totalEx)) * 100);
  document.getElementById("home-ex-progress").textContent = `${doneCount}/${totalEx}`;
  document.getElementById("dash-ex-bar").style.width = `${pctEx}%`;

  const nextEx = proto.exercises.find((ex) => state.doneExercises[ex.id] !== today);
  const nextBox = document.getElementById("dash-next-ex");
  if (nextBox) {
    if (nextEx) {
      const safeYt = escapeHtml(safeYouTubeUrl(nextEx.youtubeUrl, nextEx.name));
      nextBox.innerHTML = `
        <span class="next-ex-box__kicker">Próximo movimento · ${escapeHtml(nextEx.prescription)}</span>
        <h4>${escapeHtml(nextEx.name)}</h4>
        <p>${escapeHtml(nextEx.benefit)}</p>
        <div class="next-ex-box__btns">
          <a href="${safeYt}" target="_blank" rel="noopener noreferrer" class="yt-btn yt-btn--compact">
            ▶ Ver no YouTube
          </a>
          <button class="btn-app btn-app--solid" type="button" id="dash-go-ex">Abrir rotina</button>
        </div>
      `;
      document.getElementById("dash-go-ex")?.addEventListener("click", () => switchTab("exercises"));
    } else {
      nextBox.innerHTML = `
        <span class="next-ex-box__kicker">Parabéns!</span>
        <h4>Você concluiu todos os exercícios de hoje!</h4>
        <p>Seu corpo agradece a constância. Registre como está se sentindo no diário abaixo.</p>
        <button class="btn-app btn-app--solid btn-app--full" type="button" id="dash-go-ex">Rever vídeos e exercícios</button>
      `;
      document.getElementById("dash-go-ex")?.addEventListener("click", () => switchTab("exercises"));
    }
  }

  // Offline Patient Wallet
  document.getElementById("wallet-insurance").textContent =
    state.profile.insurance || "Particular";
  document.getElementById("wallet-card-num").textContent =
    state.profile.cardNum || "Sem número cadastrado";

  document.querySelectorAll("#prep-checks input[data-prep]").forEach((cb) => {
    cb.checked = Boolean(state.prepChecks[cb.dataset.prep]);
  });

  renderIceHeat(state.iceHeatId);
}

// Arrival check-in button (notifies live Clinic Reception Dashboard + opens WhatsApp!)
document.getElementById("dash-checkin-arrival")?.addEventListener("click", async () => {
  hapticSuccess();
  const who = state.profile.name ? `Sou ${state.profile.name}. ` : "";
  const appt = state.appointments[0]
    ? `Tenho horário de ${state.appointments[0].service} (${state.appointments[0].day} às ${state.appointments[0].slot}).`
    : "Estou chegando para minha sessão na Desporfisio!";
  const msg = `Olá! ${who}${appt}`;
  await postArrivalCheckin({
    patient_code: state.profile.accessCode || "",
    patient_name: state.profile.name || "Paciente pelo App",
    message: appt,
  });
  window.open(`https://wa.me/${CLINIC.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  showToast("Check-in enviado para a recepção da clínica!");
});

// 1-Tap Quick Pain Check-in right from Dashboard
document.querySelectorAll("#quick-pain-grid .qp-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const pain = parseInt(btn.dataset.qpain, 10);
    const mood = btn.dataset.qmood;
    document.querySelectorAll("#quick-pain-grid .qp-btn").forEach((b) => b.classList.toggle("is-selected", b === btn));
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    state.evolutionLogs.push({
      id: `log-${Date.now()}`,
      date: `${dd}/${mm}`,
      pain,
      mood,
      note: `Check-in rápido pelo Painel: ${mood}.`,
    });
    await saveStored("evolutionLogs", state.evolutionLogs);
    postPainLog({
      patient_code: state.profile.accessCode || "DESP-1001",
      date_label: `${dd}/${mm}`,
      pain,
      mood,
      note: `Check-in rápido pelo Painel: ${mood}.`,
    });
    hapticSuccess();
    renderEvolutionUI();
    showToast(`Dor ${pain}/10 registrada na sua Evolução!`);
  });
});

// Ice vs Heat interactive clinical helper
function renderIceHeat(id) {
  const g = ICE_HEAT_GUIDE[id];
  if (!g) return;
  state.iceHeatId = id;
  document.querySelectorAll("#ice-heat-tabs .pill-chip").forEach((c) => {
    c.classList.toggle("is-active", c.dataset.ih === id);
  });
  const badge = document.getElementById("ih-badge");
  if (badge) {
    badge.textContent = g.badge;
    badge.style.background = g.color;
  }
  document.getElementById("ih-title").textContent = g.title;
  document.getElementById("ih-when").textContent = g.when;
  document.getElementById("ih-how").textContent = g.how;
}

document.querySelectorAll("#ice-heat-tabs .pill-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    hapticTap("light");
    renderIceHeat(chip.dataset.ih);
  });
});

// Prep checklist persistence
document.querySelectorAll("#prep-checks input[data-prep]").forEach((cb) => {
  cb.addEventListener("change", async () => {
    state.prepChecks[cb.dataset.prep] = cb.checked;
    hapticTap("light");
    await saveStored("prepChecks", state.prepChecks);
  });
});

/* ==========================================================================
   FIXED DOWNLOAD QR CODE MODAL + PRINTABLE RECEPTION PLAQUE
   ========================================================================== */
const qrModal = document.getElementById("qr-modal");
const qrUrlInput = document.getElementById("qr-url-input");

async function refreshAllQrCanvases() {
  await renderQrToCanvas(document.getElementById("qr-mini-canvas"), state.qrUrl, 130);
  await renderQrToCanvas(document.getElementById("qr-full-canvas"), state.qrUrl, 230);
}

async function openQrModal() {
  hapticTap("light");
  if (qrUrlInput) qrUrlInput.value = state.qrUrl;
  if (qrModal) qrModal.hidden = false;
  await refreshAllQrCanvases();
}

function sendQrViaWhatsApp() {
  hapticTap("medium");
  const msg = `Bem-vindo(a) à Clínica Desporfisio! 🌿\nBaixe nosso App do Paciente para ver seus exercícios em vídeo no YouTube, acompanhar sua evolução e receber lembretes das sessões:\n${state.qrUrl}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

document.getElementById("open-qr-topbar")?.addEventListener("click", openQrModal);
document.getElementById("open-qr-card-btn")?.addEventListener("click", openQrModal);
document.getElementById("qr-mini-trigger")?.addEventListener("click", openQrModal);
document.getElementById("clinic-open-qr-btn")?.addEventListener("click", openQrModal);
document.getElementById("close-qr-btn")?.addEventListener("click", () => {
  if (qrModal) qrModal.hidden = true;
});
qrModal?.addEventListener("click", (e) => {
  if (e.target === qrModal) qrModal.hidden = true;
});

document.getElementById("qr-update-btn")?.addEventListener("click", async () => {
  const safeVal = safeHttpsUrl(qrUrlInput?.value);
  if (!safeVal) {
    showToast("Informe um link HTTPS válido (https://...).");
    return;
  }
  state.qrUrl = safeVal;
  await saveStored("qrUrl", state.qrUrl);
  await refreshAllQrCanvases();
  hapticSuccess();
  showToast("QR Code fixo atualizado!");
});

async function handleDownloadPlaque() {
  hapticSuccess();
  await downloadPrintableQrPlaque(state.qrUrl);
  showToast("Placa QR Code de recepção (PNG) baixada!");
}
document.getElementById("download-plaque-btn")?.addEventListener("click", handleDownloadPlaque);
document.getElementById("clinic-download-plaque-btn")?.addEventListener("click", handleDownloadPlaque);

document.getElementById("copy-qr-link-btn")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(state.qrUrl);
    hapticSuccess();
    showToast("Link fixo copiado!");
  } catch {
    showToast(state.qrUrl);
  }
});

document.getElementById("send-qr-wa-btn")?.addEventListener("click", sendQrViaWhatsApp);
document.getElementById("share-qr-wa-btn")?.addEventListener("click", sendQrViaWhatsApp);

/* ==========================================================================
   POST-REGISTRATION QUICK SETUP MODAL (ONBOARDING)
   ========================================================================== */
const onbModal = document.getElementById("onboarding-modal");
let onbSelectedFocus = "coluna";

function openOnboardingModal() {
  hapticTap("light");
  onbSelectedFocus = state.protocolId;
  const codeIn = document.getElementById("onb-code");
  const nameIn = document.getElementById("onb-name");
  const insIn = document.getElementById("onb-insurance");
  if (codeIn) codeIn.value = state.profile.accessCode || "";
  if (nameIn) nameIn.value = state.profile.name || "";
  if (insIn) insIn.value = state.profile.insurance || "";

  const grid = document.getElementById("onb-focus-grid");
  if (grid) {
    grid.innerHTML = EXERCISE_PROTOCOLS.map(
      (p) =>
        `<button class="onb-focus-btn ${p.id === onbSelectedFocus ? "is-active" : ""}" type="button" data-onb-focus="${p.id}">${p.label}</button>`
    ).join("");
    grid.querySelectorAll("[data-onb-focus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        onbSelectedFocus = btn.dataset.onbFocus;
        grid.querySelectorAll("[data-onb-focus]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });
  }
  if (onbModal) onbModal.hidden = false;
}

document.getElementById("open-onboarding-btn")?.addEventListener("click", openOnboardingModal);
document.getElementById("close-onb-btn")?.addEventListener("click", () => {
  if (onbModal) onbModal.hidden = true;
});
onbModal?.addEventListener("click", (e) => {
  if (e.target === onbModal) onbModal.hidden = true;
});

document.getElementById("onb-sync-btn")?.addEventListener("click", async () => {
  const code = document.getElementById("onb-code")?.value.trim().toUpperCase();
  if (!code) {
    showToast("Digite o código (ex.: DESP-1001).");
    return;
  }
  const res = await fetchPatientBundle(code);
  if (!res.ok) {
    showToast(res.offline ? "Servidor da clínica offline — usando modo local." : "Código não encontrado.");
    return;
  }
  const { patient, exercises, appointments, painLogs } = res.data;
  state.profile = {
    accessCode: patient.access_code,
    name: patient.name,
    insurance: patient.insurance || "Particular",
    cardNum: patient.card_num || "",
    sessionsDone: patient.sessions_done,
    sessionsTotal: patient.sessions_total,
    focusId: patient.focus_id || "coluna",
  };
  state.protocolId = state.profile.focusId;
  state.customExercises = exercises && exercises.length ? exercises : null;
  if (appointments && appointments.length) {
    state.appointments = appointments.map((a) => ({
      id: `api-${a.id}`,
      service: a.service,
      pro: a.physiotherapist,
      mode: a.mode,
      day: a.day_label,
      slot: a.slot,
    }));
    await saveStored("appointments", state.appointments);
  }
  if (painLogs && painLogs.length) {
    state.evolutionLogs = painLogs.map((l) => ({
      id: `api-log-${l.id}`,
      date: l.date_label,
      pain: l.pain,
      mood: l.mood,
      note: l.note,
    }));
    await saveStored("evolutionLogs", state.evolutionLogs);
  }
  await saveStored("profile", state.profile);
  if (onbModal) onbModal.hidden = true;
  hapticSuccess();
  const p = getActiveProtocol();
  if (state.tab === "home" || state.tab === "exercises") setThemeColor(p.color, p.accent);
  renderDashboard();
  renderExercisesUI();
  renderBookingUI();
  renderEvolutionUI();
  renderClinicUI();
  showToast(`Plano de ${patient.name} sincronizado (${patient.access_code})!`);
});

document.getElementById("save-onb-btn")?.addEventListener("click", async () => {
  state.profile.name = document.getElementById("onb-name")?.value.trim() || "";
  state.profile.insurance = document.getElementById("onb-insurance")?.value.trim() || "Particular";
  state.profile.focusId = onbSelectedFocus;
  state.protocolId = onbSelectedFocus;
  await saveStored("profile", state.profile);
  if (onbModal) onbModal.hidden = true;
  hapticSuccess();
  const p = getActiveProtocol();
  if (state.tab === "home" || state.tab === "exercises") setThemeColor(p.color, p.accent);
  renderDashboard();
  renderExercisesUI();
  renderClinicUI();
  showToast("Seu plano foi personalizado!");
});

/* ==========================================================================
   TAB 2: EXERCÍCIOS (PLAIN NAMES + YOUTUBE VIDEO LINKS + STEP-BY-STEP + TIMER)
   ========================================================================== */
function stopActiveTimer() {
  if (state.activeTimer) {
    clearInterval(state.activeTimer.interval);
    state.activeTimer = null;
  }
}

function getTodayDoneCount(protocol) {
  const today = todayKey();
  return protocol.exercises.filter((ex) => state.doneExercises[ex.id] === today).length;
}

function getTotalDoneToday() {
  const today = todayKey();
  return Object.values(state.doneExercises).filter((d) => d === today).length;
}

function renderExercisesUI() {
  const proto = getActiveProtocol();
  const today = todayKey();

  const chipsEl = document.getElementById("protocol-chips");
  if (chipsEl) {
    chipsEl.innerHTML = EXERCISE_PROTOCOLS.map(
      (p) =>
        `<button class="pill-chip ${p.id === proto.id ? "is-active" : ""}" type="button" data-proto="${p.id}">${p.label}</button>`
    ).join("");
    chipsEl.querySelectorAll("[data-proto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopActiveTimer();
        state.protocolId = btn.dataset.proto;
        hapticTap("light");
        const nextP = getActiveProtocol();
        if (state.tab === "exercises") setThemeColor(nextP.color, nextP.accent);
        renderExercisesUI();
        renderDashboard();
      });
    });
  }

  const doneCount = getTodayDoneCount(proto);
  const total = proto.exercises.length;
  const pct = Math.round((doneCount / Math.max(1, total)) * 100);

  document.getElementById("ex-progress-title").textContent = `${doneCount} de ${total} concluídos hoje`;
  document.getElementById("ex-progress-sub").textContent = proto.subtitle;
  document.getElementById("ex-progress-fill").style.width = `${pct}%`;

  const badge = document.getElementById("badge-exercises");
  const remaining = total - doneCount;
  if (badge) {
    badge.hidden = remaining <= 0;
    badge.textContent = String(remaining);
  }
  const kpiEx = document.getElementById("kpi-ex-done");
  if (kpiEx) kpiEx.textContent = String(getTotalDoneToday());

  const listEl = document.getElementById("exercise-list");
  if (!listEl) return;
  listEl.innerHTML = proto.exercises
    .map((ex) => {
      const done = state.doneExercises[ex.id] === today;
      const running = state.activeTimer && state.activeTimer.id === ex.id;
      const durSec = clamp(parseInt(ex.durationSec, 10) || 30, 5, 600);
      const timerLabel = running ? `⏱ ${state.activeTimer.remaining}s (Pausar)` : `Cronômetro ${durSec}s`;
      const stepsHtml = (Array.isArray(ex.steps) ? ex.steps : []).map((s) => `<li>${escapeHtml(s)}</li>`).join("");
      const safeId = escapeHtml(ex.id);
      const safeName = escapeHtml(ex.name);
      const safeYt = escapeHtml(safeYouTubeUrl(ex.youtubeUrl, ex.name));
      return `
        <article class="ex-card ${done ? "is-done" : ""}">
          <div class="ex-card__top">
            <div>
              <span class="ex-card__pos">📍 ${escapeHtml(ex.position)}</span>
              <h3>${safeName}</h3>
              <p class="ex-card__benefit">${escapeHtml(ex.benefit)}</p>
              <span class="ex-card__rx">${escapeHtml(ex.prescription)}</span>
            </div>
            <button class="ex-check" type="button" data-toggle-ex="${safeId}" aria-label="Marcar ${safeName} como concluído">
              ${done ? "✓" : ""}
            </button>
          </div>

          <a href="${safeYt}" target="_blank" rel="noopener noreferrer" class="yt-btn">
            <span class="yt-btn__left">
              <span class="yt-play-badge" aria-hidden="true">▶</span>
              <span>${escapeHtml(ex.youtubeLabel || "Ver como fazer no YouTube")}</span>
            </span>
            <span aria-hidden="true">↗</span>
          </a>

          <ol class="ex-steps">${stepsHtml}</ol>

          <div class="ex-card__foot">
            <span class="ex-cue">⚠️ ${escapeHtml(ex.safety)}</span>
            <button class="ex-timer-btn ${running ? "is-running" : ""}" type="button" data-timer-ex="${safeId}" data-sec="${durSec}">
              ${timerLabel}
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-toggle-ex]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.toggleEx;
      if (state.doneExercises[id] === today) {
        delete state.doneExercises[id];
        hapticTap("light");
      } else {
        state.doneExercises[id] = today;
        hapticSuccess();
        showToast("Exercício concluído! Bom trabalho.");
      }
      await saveStored("doneExercises", state.doneExercises);
      renderExercisesUI();
      renderDashboard();
    });
  });

  listEl.querySelectorAll("[data-timer-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.timerEx;
      const sec = parseInt(btn.dataset.sec, 10) || 30;
      if (state.activeTimer && state.activeTimer.id === id) {
        stopActiveTimer();
        hapticTap("light");
        renderExercisesUI();
        return;
      }
      stopActiveTimer();
      hapticTap("medium");
      state.activeTimer = {
        id,
        remaining: sec,
        interval: setInterval(async () => {
          if (!state.activeTimer) return;
          state.activeTimer.remaining -= 1;
          if (state.activeTimer.remaining <= 0) {
            const finishedId = state.activeTimer.id;
            stopActiveTimer();
            state.doneExercises[finishedId] = todayKey();
            await saveStored("doneExercises", state.doneExercises);
            hapticSuccess();
            showToast("Tempo concluído! Exercício marcado como feito.");
          }
          renderExercisesUI();
          renderDashboard();
        }, 1000),
      };
      renderExercisesUI();
    });
  });
}

async function triggerDailyReminder() {
  hapticSuccess();
  const nextEvening = new Date();
  nextEvening.setHours(19, 0, 0, 0);
  if (nextEvening <= new Date()) nextEvening.setDate(nextEvening.getDate() + 1);
  const res = await scheduleReminder({
    id: 1900,
    title: "Hora dos seus exercícios Desporfisio",
    body: "Abra o app para ver os vídeos e cuidar da sua mobilidade hoje.",
    atDate: nextEvening,
  });
  if (res.mode === "native") {
    showToast("Lembrete nativo ativado para as 19:00!");
  } else if (res.mode === "denied") {
    showToast("Ative as notificações nas configurações do celular.");
  } else {
    showToast("Lembrete diário ativado (19:00) · push nativo no app Android/iOS.");
  }
}

document.getElementById("ex-remind-btn")?.addEventListener("click", triggerDailyReminder);
document.getElementById("quick-remind-btn")?.addEventListener("click", triggerDailyReminder);

/* ==========================================================================
   TAB 3: AGENDA (4-TAP BOOKING + SAVED APPOINTMENTS + WHATSAPP)
   ========================================================================== */
function getNextWeekdays(count = 5) {
  const days = [];
  const names = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const d = new Date();
  while (days.length < count) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5) {
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      days.push({ short: names[dow], num: dd, label: `${names[dow]} ${dd}/${mm}` });
    }
  }
  return days;
}
const NEXT_DAYS = getNextWeekdays(5);
state.booking.dayLabel = NEXT_DAYS[0].label;

function renderBookingUI() {
  const srvEl = document.getElementById("booking-services");
  if (srvEl) {
    srvEl.innerHTML = Object.values(VARIANTS)
      .map(
        (v) => `
        <button class="srv-tile ${state.booking.serviceId === v.id ? "is-active" : ""}" type="button" data-srv="${v.id}">
          <img src="${v.img}" alt="" />
          <div><strong>${v.short}</strong><span>50 min</span></div>
        </button>
      `
      )
      .join("");
    srvEl.querySelectorAll("[data-srv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.booking.serviceId = btn.dataset.srv;
        hapticTap("light");
        const v = VARIANTS[state.booking.serviceId];
        if (state.tab === "agenda" && v) setThemeColor(v.bg, v.accent);
        renderBookingUI();
      });
    });
  }

  const proEl = document.getElementById("booking-pros");
  if (proEl) {
    proEl.innerHTML = TEAM.map(
      (p) => `
      <button class="pro-tile ${state.booking.proId === p.id ? "is-active" : ""}" type="button" data-pro="${p.id}">
        <div class="pro-tile__img ${p.isBrand ? "is-brand" : ""}">
          <img src="${p.photo}" alt="${p.name}" />
        </div>
        <strong>${p.name}</strong>
        <span>${p.crefito}</span>
      </button>
    `
    ).join("");
    proEl.querySelectorAll("[data-pro]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.booking.proId = btn.dataset.pro;
        hapticTap("light");
        renderBookingUI();
      });
    });
  }

  document.querySelectorAll("#booking-mode .seg-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === state.booking.mode);
  });

  const daysEl = document.getElementById("booking-days");
  if (daysEl) {
    daysEl.innerHTML = NEXT_DAYS.map(
      (d) => `
      <button class="day-btn ${state.booking.dayLabel === d.label ? "is-active" : ""}" type="button" data-day="${d.label}">
        <span>${d.short}</span>
        <strong>${d.num}</strong>
      </button>
    `
    ).join("");
    daysEl.querySelectorAll("[data-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.booking.dayLabel = btn.dataset.day;
        hapticTap("light");
        renderBookingUI();
      });
    });
  }

  const slotsEl = document.getElementById("booking-slots");
  if (slotsEl) {
    slotsEl.innerHTML = TIME_SLOTS.map(
      (s) =>
        `<button class="slot-btn ${state.booking.slot === s ? "is-active" : ""}" type="button" data-slot="${s}">${s}</button>`
    ).join("");
    slotsEl.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.booking.slot = btn.dataset.slot;
        hapticTap("light");
        renderBookingUI();
      });
    });
  }

  renderAppointmentsList();
}

document.querySelectorAll("#booking-mode .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.booking.mode = btn.dataset.mode;
    hapticTap("light");
    renderBookingUI();
  });
});

function renderAppointmentsList() {
  const listEl = document.getElementById("appointments-list");
  const countEl = document.getElementById("appointments-count");
  const badgeEl = document.getElementById("badge-agenda");
  const n = state.appointments.length;
  if (countEl) countEl.textContent = String(n);
  if (badgeEl) {
    badgeEl.hidden = n <= 0;
    badgeEl.textContent = String(n);
  }
  if (!listEl) return;

  if (!n) {
    listEl.innerHTML = `<div class="empty-state">Nenhum agendamento salvo ainda. Escolha acima e confirme em 1 toque.</div>`;
    return;
  }

  listEl.innerHTML = state.appointments
    .map((a) => {
      const waMsg = `Olá! Gostaria de confirmar meu agendamento pelo app Desporfisio: ${a.service} com ${a.pro} (${a.mode}) em ${a.day} às ${a.slot}.${state.profile.name ? " Paciente: " + state.profile.name : ""}`;
      const waHref = escapeHtml(`https://wa.me/${CLINIC.whatsappNumber}?text=${encodeURIComponent(waMsg)}`);
      return `
        <article class="appt-card">
          <div class="appt-card__top">
            <strong>${escapeHtml(a.service)}</strong>
            <span>${escapeHtml(a.day)} · ${escapeHtml(a.slot)}</span>
          </div>
          <p>Profissional: ${escapeHtml(a.pro)} · Modalidade: ${escapeHtml(a.mode)}</p>
          <div class="appt-card__actions">
            <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn-mini">Confirmar no WhatsApp</a>
            <button class="btn-mini btn-mini--danger" type="button" data-cancel-appt="${escapeHtml(a.id)}">Cancelar</button>
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-cancel-appt]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.appointments = state.appointments.filter((x) => x.id !== btn.dataset.cancelAppt);
      await saveStored("appointments", state.appointments);
      hapticTap("medium");
      showToast("Agendamento removido.");
      renderAppointmentsList();
      renderDashboard();
    });
  });
}

document.getElementById("confirm-booking-btn")?.addEventListener("click", async () => {
  const srv = VARIANTS[state.booking.serviceId];
  const pro = TEAM.find((t) => t.id === state.booking.proId) || TEAM[0];
  const item = {
    id: `ap-${Date.now()}`,
    service: srv.title,
    pro: pro.name,
    mode: state.booking.mode,
    day: state.booking.dayLabel,
    slot: state.booking.slot,
  };
  state.appointments.unshift(item);
  await saveStored("appointments", state.appointments);
  postAppointment({
    patient_code: state.profile.accessCode || "",
    patient_name: state.profile.name || "Paciente pelo App",
    service: item.service,
    physiotherapist: item.pro,
    mode: item.mode,
    day_label: item.day,
    slot: item.slot,
  });
  await scheduleReminder({
    id: Math.floor(Date.now() % 100000),
    title: `Sessão na Desporfisio (${item.day} · ${item.slot})`,
    body: `${item.service} com ${item.pro}. Venha com roupa leve!`,
    atDate: new Date(Date.now() + 8000),
  });
  hapticSuccess();
  showToast(`Pré-agendado para ${item.day} às ${item.slot}!`);
  renderAppointmentsList();
  renderDashboard();
});

/* ==========================================================================
   TAB 4: EVOLUÇÃO (EVA PAIN CHART + CHECK-IN + SHARE)
   ========================================================================== */
const evaSlider = document.getElementById("eva-slider");
const evaBadge = document.getElementById("eva-value-badge");

function painLabel(v) {
  if (v === 0) return "0 · Sem dor";
  if (v <= 3) return `${v} · Leve`;
  if (v <= 6) return `${v} · Moderada`;
  return `${v} · Intensa`;
}

evaSlider?.addEventListener("input", () => {
  const v = parseInt(evaSlider.value, 10);
  if (evaBadge) evaBadge.textContent = painLabel(v);
  hapticTap("light");
});

document.querySelectorAll("#mood-chips .pill-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    state.evaMood = chip.dataset.mood;
    hapticTap("light");
    document.querySelectorAll("#mood-chips .pill-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
  });
});

function renderEvolutionUI() {
  const logs = state.evolutionLogs;
  const firstPain = logs[0]?.pain ?? 7;
  const latestPain = logs[logs.length - 1]?.pain ?? 2;
  const drop = firstPain > 0 ? Math.round(((firstPain - latestPain) / firstPain) * 100) : 0;

  document.getElementById("kpi-latest-pain").textContent = String(latestPain);
  document.getElementById("kpi-improvement").textContent = drop >= 0 ? `-${drop}%` : `+${Math.abs(drop)}%`;
  document.getElementById("kpi-ex-done").textContent = String(getTotalDoneToday());

  const svg = document.getElementById("evolution-chart");
  if (svg && logs.length >= 2) {
    const W = 360;
    const H = 155;
    const padL = 28;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const visible = logs.slice(-7);

    const pts = visible.map((l, idx) => {
      const x = padL + (idx / Math.max(1, visible.length - 1)) * plotW;
      const y = padT + (1 - clamp(l.pain, 0, 10) / 10) * plotH;
      return { x, y, l };
    });

    const lineD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const gridLines = [0, 5, 10]
      .map((val) => {
        const y = padT + (1 - val / 10) * plotH;
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="3 3" />
          <text x="6" y="${y + 4}" fill="rgba(255,255,255,0.6)" font-size="10">${val}</text>
        `;
      })
      .join("");

    const dots = pts
      .map(
        (p) => `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#FFFFFF" stroke="#8BF6E7" stroke-width="2.5" />
        <text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="rgba(255,255,255,0.72)" font-size="9">${escapeHtml(p.l.date)}</text>
      `
      )
      .join("");

    svg.innerHTML = `
      <defs>
        <linearGradient id="evGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8BF6E7" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#8BF6E7" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaD}" fill="url(#evGrad)" />
      <path d="${lineD}" fill="none" stroke="#8BF6E7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      ${dots}
    `;
  }

  const histEl = document.getElementById("evolution-history");
  if (histEl) {
    histEl.innerHTML = [...logs]
      .reverse()
      .map(
        (l) => `
        <article class="hist-item">
          <div class="hist-item__top">
            <strong>${escapeHtml(l.date)} · Dor ${clamp(Number(l.pain) || 0, 0, 10)}/10</strong>
            <span>${escapeHtml(l.mood)}</span>
          </div>
          <p>${escapeHtml(l.note || "Check-in registrado no app Desporfisio.")}</p>
        </article>
      `
      )
      .join("");
  }
}

document.getElementById("save-checkin-btn")?.addEventListener("click", async () => {
  const pain = parseInt(evaSlider?.value || "2", 10);
  const noteInput = document.getElementById("eva-note-input");
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  state.evolutionLogs.push({
    id: `log-${Date.now()}`,
    date: `${dd}/${mm}`,
    pain,
    mood: state.evaMood,
    note: noteInput?.value.trim() || `Sensação: ${state.evaMood}.`,
  });
  if (noteInput) noteInput.value = "";
  await saveStored("evolutionLogs", state.evolutionLogs);
  postPainLog({
    patient_code: state.profile.accessCode || "DESP-1001",
    date_label: `${dd}/${mm}`,
    pain,
    mood: state.evaMood,
    note: state.evolutionLogs[state.evolutionLogs.length - 1].note,
  });
  hapticSuccess();
  showToast("Check-in salvo na sua evolução!");
  renderEvolutionUI();
});

document.getElementById("share-evolution-btn")?.addEventListener("click", async () => {
  const latest = state.evolutionLogs[state.evolutionLogs.length - 1];
  const summary = `Resumo de Evolução — App Desporfisio\nPaciente: ${state.profile.name || "Não informado"}\nÚltima dor (EVA): ${latest.pain}/10 (${latest.mood})\nExercícios concluídos hoje: ${getTotalDoneToday()}\nObservação: ${latest.note}`;
  hapticTap("medium");
  await shareSummary({ title: "Minha Evolução — Desporfisio", text: summary });
});

/* ==========================================================================
   TAB 5: CLÍNICA, PROFILE & PRIVACY MODAL (LGPD)
   ========================================================================== */
function renderClinicUI() {
  const pill = document.getElementById("platform-pill");
  if (pill) {
    const labels = { ios: "iPhone App", android: "Android App", web: "App Desporfisio" };
    pill.textContent = state.profile.accessCode || labels[platformName] || "App Desporfisio";
  }

  const profSess = document.getElementById("prof-kpi-sessions");
  const profEx = document.getElementById("prof-kpi-ex");
  const profPain = document.getElementById("prof-kpi-pain");
  if (profSess) profSess.textContent = `${state.profile.sessionsDone}/${state.profile.sessionsTotal}`;
  if (profEx) profEx.textContent = String(getTotalDoneToday());
  const latestP = state.evolutionLogs[state.evolutionLogs.length - 1]?.pain ?? 2;
  if (profPain) profPain.textContent = `${latestP}/10`;

  const nameInput = document.getElementById("profile-name");
  const goalInput = document.getElementById("profile-goal");
  const insInput = document.getElementById("profile-insurance");
  const cardInput = document.getElementById("profile-card-num");
  if (nameInput) nameInput.value = state.profile.name || "";
  if (goalInput) goalInput.value = state.profile.goal || "";
  if (insInput) insInput.value = state.profile.insurance || "";
  if (cardInput) cardInput.value = state.profile.cardNum || "";
  const sessDisp = document.getElementById("sess-count-display");
  if (sessDisp) sessDisp.textContent = `${state.profile.sessionsDone} / ${state.profile.sessionsTotal}`;

  const teamGrid = document.getElementById("clinic-team-grid");
  if (teamGrid) {
    teamGrid.innerHTML = TEAM.filter((t) => !t.isBrand)
      .map(
        (t) => `
        <article class="ct-card">
          <img src="${t.photo}" alt="Dra. ${t.name}" loading="lazy" />
          <strong>${t.name}</strong>
          <span>${t.crefito}</span>
        </article>
      `
      )
      .join("");
  }

  const revEl = document.getElementById("clinic-reviews");
  if (revEl) {
    revEl.innerHTML = REVIEWS.map(
      (r) => `
      <blockquote class="cr-card">
        <p>“${r.quote}”</p>
        <footer>★★★★★ · <strong>${r.author}</strong></footer>
      </blockquote>
    `
    ).join("");
  }
}

document.getElementById("sess-minus")?.addEventListener("click", () => {
  state.profile.sessionsDone = Math.max(0, (state.profile.sessionsDone || 0) - 1);
  hapticTap("light");
  renderClinicUI();
  renderDashboard();
});

document.getElementById("sess-plus")?.addEventListener("click", () => {
  state.profile.sessionsDone = Math.min(state.profile.sessionsTotal || 10, (state.profile.sessionsDone || 0) + 1);
  hapticTap("light");
  renderClinicUI();
  renderDashboard();
});

document.getElementById("save-profile-btn")?.addEventListener("click", async () => {
  state.profile.name = (document.getElementById("profile-name")?.value.trim() || "").slice(0, 80);
  state.profile.goal = (document.getElementById("profile-goal")?.value.trim() || "").slice(0, 140);
  state.profile.insurance = (document.getElementById("profile-insurance")?.value.trim() || "Particular").slice(0, 80);
  state.profile.cardNum = (document.getElementById("profile-card-num")?.value.trim() || "").slice(0, 60);
  await saveStored("profile", state.profile);
  hapticSuccess();
  renderDashboard();
  renderClinicUI();
  showToast("Seus dados foram salvos!");
});

const privacyModal = document.getElementById("privacy-modal");
document.getElementById("open-privacy-btn")?.addEventListener("click", () => {
  hapticTap("light");
  if (privacyModal) privacyModal.hidden = false;
});
document.getElementById("close-privacy-btn")?.addEventListener("click", () => {
  if (privacyModal) privacyModal.hidden = true;
});
privacyModal?.addEventListener("click", (e) => {
  if (e.target === privacyModal) privacyModal.hidden = true;
});

document.getElementById("reset-data-btn")?.addEventListener("click", async () => {
  await clearAllStored(STORAGE_KEYS);
  state.profile = { name: "", insurance: "Particular", cardNum: "", sessionsDone: 4, sessionsTotal: 10, focusId: "coluna" };
  state.protocolId = "coluna";
  state.qrUrl = CLINIC.appDownloadUrl;
  state.doneExercises = {};
  state.prepChecks = { roupa: false, exames: false, agua: false };
  state.appointments = [];
  state.evolutionLogs = [...DEFAULT_EVOLUTION_LOGS];
  hapticTap("heavy");
  renderDashboard();
  renderExercisesUI();
  renderBookingUI();
  renderEvolutionUI();
  renderClinicUI();
  await refreshAllQrCanvases();
  showToast("Todos os dados locais foram apagados.");
});

/* ==========================================================================
   MASTER 60FPS COLOR LOOP & BOOTSTRAP
   ========================================================================== */
function tick() {
  currentRgb[0] = lerp(currentRgb[0], targetRgb[0], 0.14);
  currentRgb[1] = lerp(currentRgb[1], targetRgb[1], 0.14);
  currentRgb[2] = lerp(currentRgb[2], targetRgb[2], 0.14);
  root.style.setProperty("--bg-r", currentRgb[0].toFixed(1));
  root.style.setProperty("--bg-g", currentRgb[1].toFixed(1));
  root.style.setProperty("--bg-b", currentRgb[2].toFixed(1));
  requestAnimationFrame(tick);
}

window.addEventListener("scroll", onScrollUpdate, { passive: true });

async function boot() {
  await initNativeShell();

  const savedProfile = await loadStored("profile", null);
  if (savedProfile) {
    state.profile = { ...state.profile, ...savedProfile };
    if (state.profile.focusId) state.protocolId = state.profile.focusId;
  }
  state.doneExercises = await loadStored("doneExercises", {});
  state.prepChecks = await loadStored("prepChecks", state.prepChecks);
  state.appointments = await loadStored("appointments", []);
  state.evolutionLogs = await loadStored("evolutionLogs", [...DEFAULT_EVOLUTION_LOGS]);
  state.qrUrl = await loadStored("qrUrl", CLINIC.appDownloadUrl);

  const proto = getActiveProtocol();
  setThemeColor(proto.color, proto.accent);

  renderDashboard();
  renderExercisesUI();
  renderBookingUI();
  renderEvolutionUI();
  renderClinicUI();
  await refreshAllQrCanvases();
  onScrollUpdate();

  requestAnimationFrame(tick);
}

/* ==========================================================================
   PWA SERVICE WORKER + 1-TAP EASY INSTALL BANNER (Zero GitHub / Zero Jargon!)
   ========================================================================== */
if ("serviceWorker" in navigator && !location.protocol.startsWith("capacitor")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true ||
  platformName === "android" ||
  platformName === "ios";

const installBanner = document.getElementById("install-banner");
const installBannerBtn = document.getElementById("install-banner-btn");
const installBannerSub = document.getElementById("install-banner-sub");
let deferredInstallPrompt = null;

if (!isStandalone && installBanner) {
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  if (isIOS) {
    installBanner.hidden = false;
    if (installBannerSub) {
      installBannerSub.textContent = "Toque em Compartilhar (⬆️) → Adicionar à Tela de Início.";
    }
    if (installBannerBtn) installBannerBtn.textContent = "Ver passo";
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBanner.hidden = false;
    if (installBannerSub) {
      installBannerSub.textContent = "Instale em 1 toque — abre igual aplicativo normal com a logo da clínica.";
    }
    if (installBannerBtn) installBannerBtn.textContent = "Instalar";
  });

  installBannerBtn?.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (res.outcome === "accepted") {
        installBanner.hidden = true;
        hapticSuccess();
        showToast("App Desporfisio instalado na tela inicial!");
      }
    } else {
      window.location.href = "./baixar.html";
    }
  });
}

boot();
