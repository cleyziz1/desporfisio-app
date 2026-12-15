/**
 * Capacitor Native Bridge with graceful Web fallback.
 * Uses real native plugins on Android & iOS (StatusBar, SplashScreen, Haptics,
 * Preferences, LocalNotifications, Share) and seamless browser fallbacks on Web.
 */
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { Preferences } from "@capacitor/preferences";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Share } from "@capacitor/share";

export const isNative = Capacitor.isNativePlatform();
export const platformName = Capacitor.getPlatform(); // "ios" | "android" | "web"

let lastStatusHex = "";
let lastStatusLight = null;

export async function initNativeShell() {
  if (!isNative) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (platformName === "android") {
      await StatusBar.setBackgroundColor({ color: "#0E7C72" });
    }
  } catch {
    // Ignore on platforms where StatusBar config is static
  }
  try {
    await SplashScreen.hide({ fadeOutDuration: 300 });
  } catch {
    // Splash auto-hides
  }
}

export async function syncNativeStatusBar(hexColor, isLightBg = false) {
  // Update browser theme-color meta tag too (mobile Safari / Chrome address bar!)
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && meta.getAttribute("content") !== hexColor) {
    meta.setAttribute("content", hexColor);
  }
  if (!isNative) return;
  if (hexColor === lastStatusHex && isLightBg === lastStatusLight) return;
  lastStatusHex = hexColor;
  lastStatusLight = isLightBg;
  try {
    // Style.Light = dark text on light bar; Style.Dark = light text on dark bar (Capacitor convention)
    await StatusBar.setStyle({ style: isLightBg ? Style.Light : Style.Dark });
    if (platformName === "android") {
      await StatusBar.setBackgroundColor({ color: hexColor });
    }
  } catch {
    // Silent fallback
  }
}

export async function hapticTap(level = "light") {
  if (isNative) {
    try {
      const style =
        level === "heavy"
          ? ImpactStyle.Heavy
          : level === "medium"
            ? ImpactStyle.Medium
            : ImpactStyle.Light;
      await Haptics.impact({ style });
      return;
    } catch {
      // Fallback below
    }
  }
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(level === "medium" ? 18 : 8);
  }
}

export async function hapticSuccess() {
  if (isNative) {
    try {
      await Haptics.notification({ type: NotificationType.Success });
      return;
    } catch {
      // Fallback below
    }
  }
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate([12, 40, 20]);
  }
}

export async function loadStored(key, fallback) {
  try {
    if (isNative) {
      const { value } = await Preferences.get({ key });
      return value ? JSON.parse(value) : fallback;
    }
    const raw = localStorage.getItem(`desporfisio_${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveStored(key, data) {
  const serialized = JSON.stringify(data);
  try {
    if (isNative) {
      await Preferences.set({ key, value: serialized });
    } else {
      localStorage.setItem(`desporfisio_${key}`, serialized);
    }
  } catch {
    // Storage quota or restricted mode
  }
}

export async function clearAllStored(keys) {
  for (const key of keys) {
    try {
      if (isNative) {
        await Preferences.remove({ key });
      } else {
        localStorage.removeItem(`desporfisio_${key}`);
      }
    } catch {
      // Ignore
    }
  }
}

export async function scheduleReminder({ id, title, body, atDate }) {
  if (isNative) {
    try {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== "granted") {
        return { ok: false, mode: "denied" };
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: id || Math.floor(Math.random() * 90000) + 1000,
            title,
            body,
            schedule: { at: atDate || new Date(Date.now() + 5000) },
          },
        ],
      });
      return { ok: true, mode: "native" };
    } catch {
      return { ok: false, mode: "error" };
    }
  }
  return { ok: true, mode: "web-simulated" };
}

export async function shareSummary({ title, text }) {
  if (isNative) {
    try {
      await Share.share({ title, text, dialogTitle: title });
      return { ok: true, mode: "native" };
    } catch {
      // Fall through to WhatsApp/clipboard
    }
  }
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return { ok: true, mode: "web-share" };
    } catch {
      // User canceled or unsupported
    }
  }
  const waUrl = `https://wa.me/5561982801057?text=${encodeURIComponent(text)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  return { ok: true, mode: "whatsapp" };
}
