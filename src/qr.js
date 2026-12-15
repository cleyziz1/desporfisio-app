/**
 * Offline scannable QR Code generator + Printable Reception Plaque (PNG) exporter
 * for Clínica de Reabilitação Desporfisio.
 */
import QRCode from "qrcode";

export async function renderQrToCanvas(canvas, url, width = 260) {
  if (!canvas) return;
  await QRCode.toCanvas(canvas, url, {
    width,
    margin: 2,
    errorCorrectionLevel: "H",
    color: {
      dark: "#053B34",
      light: "#FFFFFF",
    },
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Renders a high-resolution (1080x1520) printable reception counter plaque PNG
 * featuring the official Desporfisio logo, fixed scannable QR Code, and 3-step guide.
 */
export async function downloadPrintableQrPlaque(url) {
  const W = 1080;
  const H = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Rich clinic teal background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#0F8479");
  bgGrad.addColorStop(1, "#07423D");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow circle
  const rad = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 260, 520);
  rad.addColorStop(0, "rgba(139, 246, 231, 0.24)");
  rad.addColorStop(1, "rgba(139, 246, 231, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // 2. Official Desporfisio Logo at top
  try {
    const logo = await loadImage("./assets/img/logo-desporfisio-light.png");
    const lw = 420;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, (W - lw) / 2, 78, lw, lh);
  } catch {
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 56px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Desporfisio", W / 2, 180);
  }

  // 3. Headline
  ctx.fillStyle = "#8BF6E7";
  ctx.font = "700 28px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("APP DO PACIENTE · ANDROID E iOS", W / 2, 345);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 50px sans-serif";
  ctx.fillText("Baixe o App Desporfisio", W / 2, 412);

  // 4. White Rounded Card holding the Fixed Scannable QR Code
  const cardX = 150;
  const cardY = 468;
  const cardW = W - 300;
  const cardH = 730;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 48);
  ctx.fill();

  const qrCanvas = document.createElement("canvas");
  await renderQrToCanvas(qrCanvas, url, 540);
  ctx.drawImage(qrCanvas, (W - 540) / 2, cardY + 56, 540, 540);

  ctx.fillStyle = "#06443B";
  ctx.font = "700 28px sans-serif";
  ctx.fillText("Aponte a câmera do celular para baixar", W / 2, cardY + 642);

  ctx.fillStyle = "#486B66";
  ctx.font = "600 22px sans-serif";
  ctx.fillText(url.replace(/^https?:\/\//, ""), W / 2, cardY + 686);

  // 5. 3-Step Patient Guide at bottom
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "600 27px sans-serif";
  ctx.fillText("1. Escaneie o QR Code logo após seu cadastro na clínica", W / 2, 1280);
  ctx.fillText("2. Acesse seus exercícios com vídeo no YouTube e cronômetro", W / 2, 1330);
  ctx.fillText("3. Acompanhe sua evolução de dor e receba lembretes das sessões", W / 2, 1380);

  ctx.fillStyle = "#8BF6E7";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("QNM 5, Conj. P, Lote 26 · Ceilândia  |  WhatsApp (61) 98280-1057", W / 2, 1455);

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "placa-qrcode-app-desporfisio.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  return dataUrl;
}
