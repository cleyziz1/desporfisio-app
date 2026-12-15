(() => {
  // Register Service Worker so Android Chrome offers native 1-tap install
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  const badge = document.getElementById("device-badge");
  const guideAndroid = document.getElementById("guide-android");
  const guideIos = document.getElementById("guide-ios");
  const btnApk = document.getElementById("btn-apk-download");
  const btnOneTap = document.getElementById("btn-one-tap-install");
  const statusNote = document.getElementById("install-status");

  if (isIOS) {
    if (badge) badge.textContent = "🍎 iPhone detectado · Instalação rápida pelo Safari";
    guideAndroid?.classList.add("hidden");
    btnApk?.classList.add("hidden");
  } else if (isAndroid) {
    if (badge) badge.textContent = "📱 Android detectado · Pronto para instalar";
    guideIos?.classList.add("hidden");
  } else if (badge) {
    badge.textContent = "💻 Computador · Funciona no Android e no iPhone";
  }

  // Native 1-Tap Chrome Install Prompt
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btnOneTap?.classList.remove("hidden");
  });

  btnOneTap?.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (choice.outcome === "accepted") {
      btnOneTap.classList.add("hidden");
      if (statusNote) {
        statusNote.textContent = "✓ App Desporfisio instalado! Já está na tela inicial do seu celular.";
        statusNote.classList.remove("hidden");
      }
    }
  });

  btnApk?.addEventListener("click", () => {
    if (statusNote) {
      statusNote.textContent =
        "⬇ Download iniciado! Assim que acabar, toque em 'Abrir' na barra superior e depois em 'Instalar'.";
      statusNote.classList.remove("hidden");
    }
  });
})();
