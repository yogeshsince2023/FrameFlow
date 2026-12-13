// Pip, an original little observatory robot. Coordinates relative to the face.
export function drawPip(g, unit, seconds, level, scene) {
  const { pose = "wave", shell = "#ff994e" } = scene;
  const dark = "#182239",
    light = "#fff4de",
    mint = "#85ffe3";
  const pulse = Math.sin(seconds * 4),
    bob = Math.sin(seconds * 3.5);
  const oval = (x, y, a, b, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    g.fill();
  };
  const line = (x, y, u, v, size, color) => {
    g.lineCap = "round";
    g.strokeStyle = color;
    g.lineWidth = size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
  };
  const box = (x, y, w, h, r, color) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = color;
    g.fill();
  };
  g.save();
  g.scale(unit / 420, unit / 420);
  oval(0, 122, 54 + bob * 4, 7, "#00000035");
  g.translate(0, bob * 5);
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * 41, 39);
    const angle =
      side === 1 && pose === "wave"
        ? -1.1 + 0.29 * Math.sin(seconds * 8)
        : side === -1 && pose === "point"
          ? -0.48
          : 0.94 + 0.06 * pulse;
    g.scale(side, 1);
    g.rotate(angle);
    line(0, 0, 55, 0, 16, dark);
    line(9, 0, 35, 0, 18, shell);
    oval(57, 0, 15, 15, dark);
    oval(56, -2, 12, 12, light);
    if (pose === "point" && side === -1) line(60, 0, 79, 0, 9, light);
    g.restore();
  }
  box(-47, 14, 94, 77, 32, dark);
  box(-43, 16, 86, 69, 29, shell);
  box(-30, 34, 60, 40, 17, light);
  oval(0, 54, 12, 12, dark);
  oval(0, 54, 5 + level * 4, 5 + level * 4, mint);
  g.rotate(pose === "think" ? -0.18 : 0.055 * pulse);
  line(0, -77, 6 + pulse * 6, -115, 7, dark);
  oval(6 + pulse * 6, -115, 12, 12, dark);
  oval(6 + pulse * 6, -115, 8, 8, mint);
  box(-95, -56, 190, 45, 18, dark);
  box(-91, -52, 182, 37, 15, shell);
  box(-81, -90, 162, 115, 42, dark);
  box(-77, -86, 154, 107, 39, light);
  box(-65, -73, 130, 81, 31, dark);
  const blink = seconds % 2.7 > 2.55;
  for (const x of [-28, 28]) {
    const offset = pose === "think" ? 8 : pose === "point" ? -7 : 0;
    oval(x + offset, -40, 8, blink ? 1.5 : 13, mint);
    if (!blink) oval(x + offset - 2, -45, 3, 3, "white");
  }
  if (scene.speaking && level > 0.09) oval(0, -16, 8, 2 + level * 8, mint);
  else {
    g.beginPath();
    g.arc(0, -23, 10, 0.35, Math.PI - 0.35);
    g.strokeStyle = mint;
    g.lineWidth = 4;
    g.stroke();
  }
  g.restore();
}
