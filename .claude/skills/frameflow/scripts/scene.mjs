// Each frame depends only on local time and the declared scene inputs.
import { fileURLToPath } from "node:url";
import { drawPip } from "./character.mjs";
export const styles = {
  cinematic: ["#101522", "#fff3db", "#ef8254"],
  minimal: ["#f6f5ef", "#182521", "#008665"],
  bold: ["#f6db35", "#181616", "#b93123"],
  tech: ["#081927", "#e0f6ff", "#5de1ff"],
  editorial: ["#fff2de", "#31191d", "#ae3523"],
  glass: ["#251849", "#fafaff", "#c0afff"],
  playful: ["#4529ac", "#fffbee", "#ffd947"],
  documentary: ["#142d28", "#fcf8ef", "#e7cc82"],
  luxury: ["#231918", "#faf0e6", "#d2ac77"],
  sketch: ["#f4efe1", "#161922", "#3657ba"],
};
export async function painter(canvas, w, h, scene, brand, image) {
  const { createCanvas, GlobalFonts, loadImage } = canvas;
  for (const [file, name] of [
    ["Inter-700.woff2", "Flow"],
    ["InstrumentSerif-400.woff2", "Book"],
    ["NotoSansDevanagari.ttf", "Hindi"],
  ])
    GlobalFonts.registerFromPath(
      fileURLToPath(new URL("../assets/fonts/" + file, import.meta.url)),
      name,
    );
  const c = createCanvas(w, h),
    g = c.getContext("2d"),
    u = Math.min(w, h);
  const [bg, ink, accent] = scene.colors || styles[scene.style];
  const photo = image && (await loadImage(image));
  const tall = h >= w,
    x = w * 0.085,
    max = w * (tall ? 0.81 : 0.52);
  const face = ["luxury", "editorial", "cinematic"].includes(scene.style)
    ? "Book"
    : "Flow";
  function wrap(size) {
    g.font = size + "px " + face + ", Hindi, sans-serif";
    const lines = [];
    let line = "";
    for (const word of scene.text.trim().split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && g.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return lines.concat(line);
  }
  let size = u * 0.134,
    lines = wrap(size);
  while (
    lines.length * size * 1.2 > h * (tall ? 0.28 : 0.45) ||
    lines.some((l) => g.measureText(l).width > max)
  ) {
    size *= 0.94;
    if (size < u * 0.04) throw Error("Split long text in " + scene.id);
    lines = wrap(size);
  }
  return (t, beat) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const cx = tall ? w * 0.5 : w * 0.79,
      cy = tall ? h * 0.29 : h * 0.5;
    const r = u * (0.27 + 0.025 * beat);
    g.save();
    g.translate(cx, cy);
    if (scene.visual === "pip") {
      drawPip(g, u, scene.start + t * scene.seconds, beat, scene);
    } else if (scene.values) {
      const values = scene.values;
      const span = u * 0.52,
        step = span / values.length;
      const scale = span / Math.max(...values, 1);
      for (const [i, v] of values.entries()) {
        const height = v * scale * (1 - Math.pow(1 - Math.min(1, t * 2), 3));
        g.fillStyle = i === values.length - 1 ? accent : ink;
        g.fillRect(
          -span / 2 + i * step,
          span / 2 - height,
          step * 0.75,
          height,
        );
      }
    } else if (photo) {
      const pw = tall ? w * 0.82 : w * 0.38,
        ph = tall ? h * 0.36 : h * 0.77;
      g.beginPath();
      g.rect(-pw / 2, -ph / 2, pw, ph);
      g.clip();
      const k = Math.max(pw / photo.width, ph / photo.height) * (1 + 0.09 * t);
      g.drawImage(
        photo,
        -pw / 2 - (photo.width * k - pw) * (scene.focus?.[0] ?? 0.5),
        -ph / 2 - (photo.height * k - ph) * (scene.focus?.[1] ?? 0.5),
        photo.width * k,
        photo.height * k,
      );
    } else if (scene.visual === "wave") {
      g.lineCap = "round";
      g.lineWidth = u * 0.011;
      for (let i = -15; i <= 15; i++) {
        const x = i * u * 0.018;
        const v =
          (0.06 + 0.09 * beat + 0.09 * Math.cos(i * 0.28 + 10 * t) ** 2) *
          u *
          (1 - Math.abs(i) / 18);
        g.strokeStyle = i % 4 ? accent : ink;
        g.beginPath();
        g.moveTo(x, -v);
        g.lineTo(x, v);
        g.stroke();
      }
    } else if (scene.visual === "stack") {
      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i - 2.5) * (0.1 + 0.22 * Math.sin(t * 3.14)));
        g.fillStyle = i === 5 ? accent : bg;
        g.strokeStyle = ink;
        g.lineWidth = u * 0.003;
        g.fillRect(-u * 0.18, -u * 0.23, u * 0.36, u * 0.46);
        g.strokeRect(-u * 0.18, -u * 0.23, u * 0.36, u * 0.46);
        if (i === 5) {
          g.fillStyle = bg;
          for (let j = 0; j < 5; j++)
            g.fillRect(
              -u * 0.12,
              u * (-0.14 + 0.06 * j),
              u * (j === 4 ? 0.12 : 0.24) * Math.min(1, t * 4),
              0.015 * u,
            );
        }
        g.restore();
      }
    } else {
      const grad = g.createRadialGradient(-r * 0.36, -r * 0.4, 0, 0, 0, r);
      grad.addColorStop(0, ink);
      grad.addColorStop(0.48, accent);
      grad.addColorStop(1, bg);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.strokeStyle = accent;
      g.lineWidth = u * 0.002;
      for (let i = 0; i < 12; i++) {
        g.rotate(0.08 + t * 0.035);
        g.beginPath();
        g.ellipse(0, 0, r * 1.35, r * (0.3 + i * 0.039), 0, 0, 7);
        g.stroke();
      }
      g.rotate(4 * t);
      g.fillStyle = ink;
      g.beginPath();
      g.arc(r * 1.35, 0, 0.025 * u, 0, 7);
      g.fill();
    }
    g.restore();
    const y = tall ? h * 0.57 : (h - lines.length * size * 1.17) / 2;
    g.fillStyle = accent;
    g.font = u * 0.036 + "px Flow, Hindi, sans-serif";
    g.fillText(brand, x, y - u * 0.052, max);
    g.font = size + "px " + face + ", Hindi, sans-serif";
    g.fillStyle = ink;
    lines.forEach((line, i) => {
      const ease = Math.pow(
        1 - Math.min(1, Math.max(0, (t - i * 0.025) * 5)),
        3,
      );
      g.globalAlpha = 1 - ease;
      g.fillText(line, x, y + size * (0.91 + i * 1.17 + ease * 0.45));
    });
    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.fillRect(x, h * 0.89, w * 0.83 * t, u * 0.006);
    return c.data();
  };
}
