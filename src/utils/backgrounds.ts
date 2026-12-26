import type {BackgroundPreset, BubbleStyle, StampKind} from '../types/studio';

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  preset: BackgroundPreset,
  width: number,
  height: number,
  solidColor = '#FFFFFF'
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  switch (preset) {
    case 'paper': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'solid': {
      ctx.fillStyle = solidColor || '#FFFDF7';
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'grid': {
      ctx.fillStyle = '#FCFCFA';
      ctx.fillRect(0, 0, width, height);
      const step = 40;
      ctx.strokeStyle = 'rgba(43, 127, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Subtle center crosshairs
      ctx.strokeStyle = 'rgba(217, 67, 48, 0.2)';
      ctx.beginPath();
      ctx.moveTo(width / 2 + 0.5, 0);
      ctx.lineTo(width / 2 + 0.5, height);
      ctx.moveTo(0, height / 2 + 0.5);
      ctx.lineTo(width, height / 2 + 0.5);
      ctx.stroke();
      break;
    }

    case 'halftone': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#FFF4D6');
      grad.addColorStop(1, '#FFD7BA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(217, 67, 48, 0.16)';
      const spacing = 24;
      for (let y = spacing / 2; y < height; y += spacing) {
        const ratio = y / height;
        const r = 1.6 + ratio * 4.2;
        const offsetX = Math.floor(y / spacing) % 2 === 0 ? 0 : spacing / 2;
        for (let x = offsetX; x < width + spacing; x += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'hills': {
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.72);
      sky.addColorStop(0, '#9AD0FF');
      sky.addColorStop(1, '#E3F3FF');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Soft sun
      ctx.fillStyle = '#FFE37A';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.2, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Fluffy clouds
      drawSimpleCloud(ctx, width * 0.22, height * 0.21, 1.0);
      drawSimpleCloud(ctx, width * 0.55, height * 0.15, 0.78);

      // Far hill
      ctx.fillStyle = '#7ED082';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.76);
      ctx.quadraticCurveTo(width * 0.28, height * 0.52, width * 0.6, height * 0.74);
      ctx.quadraticCurveTo(width * 0.85, height * 0.62, width, height * 0.7);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Foreground hill
      ctx.fillStyle = '#53B75E';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.82);
      ctx.quadraticCurveTo(width * 0.35, height * 0.94, width * 0.68, height * 0.77);
      ctx.quadraticCurveTo(width * 0.86, height * 0.7, width, height * 0.8);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'night': {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#141B38');
      sky.addColorStop(0.65, '#253263');
      sky.addColorStop(1, '#364178');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Crescent moon
      ctx.save();
      ctx.fillStyle = '#FFF0A8';
      ctx.beginPath();
      ctx.arc(width * 0.8, height * 0.22, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1B254B';
      ctx.beginPath();
      ctx.arc(width * 0.8 + 16, height * 0.22 - 8, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Deterministic star field
      const stars = [
        [0.08, 0.12, 3], [0.16, 0.28, 2.2], [0.24, 0.1, 2.6], [0.32, 0.22, 1.8],
        [0.41, 0.08, 3.2], [0.49, 0.26, 2], [0.58, 0.14, 2.5], [0.66, 0.28, 1.8],
        [0.72, 0.1, 2.2], [0.91, 0.18, 2.8], [0.12, 0.48, 2], [0.36, 0.42, 2.3],
        [0.62, 0.46, 2], [0.87, 0.44, 2.4], [0.21, 0.62, 1.8], [0.76, 0.6, 2.1],
      ];
      ctx.fillStyle = '#FFF7CE';
      for (const [sx, sy, sr] of stars) {
        ctx.beginPath();
        ctx.arc(sx * width, sy * height, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle horizon ridge
      ctx.fillStyle = '#182040';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.88);
      ctx.quadraticCurveTo(width * 0.25, height * 0.78, width * 0.55, height * 0.86);
      ctx.quadraticCurveTo(width * 0.8, height * 0.79, width, height * 0.85);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'ocean': {
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.66);
      sky.addColorStop(0, '#A5E3FF');
      sky.addColorStop(1, '#F2FAFF');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      drawSimpleCloud(ctx, width * 0.3, height * 0.22, 0.9);
      drawSimpleCloud(ctx, width * 0.74, height * 0.18, 0.7);

      // Back wave
      ctx.fillStyle = '#38A3E8';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3;
      drawWaveBand(ctx, width, height, height * 0.66, 16, 4.5, 0.2);

      // Mid wave
      ctx.fillStyle = '#2482CC';
      drawWaveBand(ctx, width, height, height * 0.76, 18, 5, 1.3);

      // Front wave
      ctx.fillStyle = '#1962A6';
      drawWaveBand(ctx, width, height, height * 0.87, 14, 4, 2.5);
      break;
    }

    case 'city': {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#FFD4A3');
      sky.addColorStop(0.55, '#FFECCB');
      sky.addColorStop(1, '#F5B89A');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Low sun
      ctx.fillStyle = '#FFF2AE';
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.52, 68, 0, Math.PI * 2);
      ctx.fill();

      // Far skyline
      const farBuildings = [
        [0, 0.52, 110], [95, 0.44, 120], [200, 0.56, 115], [300, 0.4, 95],
        [385, 0.5, 130], [505, 0.42, 110], [600, 0.54, 125], [710, 0.45, 115],
        [815, 0.52, 150],
      ];
      ctx.fillStyle = '#C98FA0';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 2.5;
      for (const [bx, by, bw] of farBuildings) {
        ctx.fillRect(bx, by * height, bw, height - by * height);
      }

      // Near rooftops
      const nearBuildings = [
        [0, 0.72, 150], [135, 0.65, 175], [300, 0.76, 155], [440, 0.68, 170],
        [595, 0.75, 165], [750, 0.66, 215],
      ];
      ctx.fillStyle = '#3B3952';
      for (const [bx, by, bw] of nearBuildings) {
        ctx.fillRect(bx, by * height, bw, height - by * height);
        ctx.strokeRect(bx, by * height, bw, height - by * height);
        // Warm lit windows
        ctx.fillStyle = '#FFE38A';
        for (let wx = bx + 20; wx < bx + bw - 26; wx += 32) {
          for (let wy = by * height + 20; wy < height - 24; wy += 32) {
            if ((wx + wy) % 3 !== 0) {
              ctx.fillRect(wx, wy, 14, 18);
            }
          }
        }
        ctx.fillStyle = '#3B3952';
      }
      break;
    }
  }

  ctx.restore();
}

function drawWaveBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseY: number,
  amp: number,
  waves: number,
  phase: number
): void {
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = t * width;
    const y = baseY + Math.sin(t * Math.PI * 2 * waves + phase) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSimpleCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#181816';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-54, 18);
  ctx.bezierCurveTo(-68, 18, -70, -8, -46, -10);
  ctx.bezierCurveTo(-40, -34, -8, -36, 2, -18);
  ctx.bezierCurveTo(18, -32, 46, -24, 48, -4);
  ctx.bezierCurveTo(68, -2, 68, 18, 50, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  style: BubbleStyle,
  scale = 1,
  color = '#181816'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const label = (text || 'Hi!').trim();
  ctx.font = '700 24px "Bricolage Grotesque", "DM Sans", sans-serif';
  const lines = wrapText(label, 14);
  const lineHeight = 29;
  const maxWidth = Math.max(
    84,
    ...lines.map((line) => ctx.measureText(line).width)
  );
  const padX = 28;
  const padY = 20;
  const w = maxWidth + padX * 2;
  const h = lines.length * lineHeight + padY * 2;

  ctx.fillStyle = style === 'shout' ? '#FFF5B8' : '#FFFFFF';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (style === 'speech') {
    const r = Math.min(28, h * 0.42);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + r, -h / 2);
    ctx.lineTo(w / 2 - r, -h / 2);
    ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    ctx.lineTo(w / 2, h / 2 - r);
    ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    // Tail bottom-left
    ctx.lineTo(-w * 0.08, h / 2);
    ctx.lineTo(-w * 0.24, h / 2 + 28);
    ctx.lineTo(-w * 0.2, h / 2);
    ctx.lineTo(-w / 2 + r, h / 2);
    ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    ctx.lineTo(-w / 2, -h / 2 + r);
    ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'thought') {
    const bumps = 10;
    const rx = w * 0.56;
    const ry = h * 0.62;
    ctx.beginPath();
    for (let i = 0; i < bumps; i++) {
      const a1 = (i / bumps) * Math.PI * 2;
      const aMid = ((i + 0.5) / bumps) * Math.PI * 2;
      const a2 = ((i + 1) / bumps) * Math.PI * 2;
      const p1x = Math.cos(a1) * rx;
      const p1y = Math.sin(a1) * ry;
      const cx = Math.cos(aMid) * (rx + 18);
      const cy = Math.sin(aMid) * (ry + 16);
      const p2x = Math.cos(a2) * rx;
      const p2y = Math.sin(a2) * ry;
      if (i === 0) ctx.moveTo(p1x, p1y);
      ctx.quadraticCurveTo(cx, cy, p2x, p2y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Trailing thought dots
    ctx.beginPath();
    ctx.arc(-w * 0.22, h / 2 + 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-w * 0.34, h / 2 + 40, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Spiky shout burst
    const spikes = 14;
    const rx = w * 0.54;
    const ry = h * 0.58;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const outer = i % 2 === 0;
      const factor = outer ? 1.28 : 0.94;
      const px = Math.cos(angle) * rx * factor;
      const py = Math.sin(angle) * ry * factor;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 0, startY + idx * lineHeight + 1);
  });

  ctx.restore();
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export function drawStamp(
  ctx: CanvasRenderingContext2D,
  kind: StampKind,
  x: number,
  y: number,
  scale = 1,
  color = '#181816'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (kind) {
    case 'eyes-happy': {
      // Two bright white cartoon eyes with cheerful brows
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#181816';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(side * 24, 0, 17, 21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#181816';
        ctx.beginPath();
        ctx.ellipse(side * 24 + 2, 2, 8.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(side * 24 - 1, -3, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Rosy blush
        ctx.fillStyle = 'rgba(217, 67, 48, 0.35)';
        ctx.beginPath();
        ctx.ellipse(side * 34, 24, 11, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Smile
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 16, 15, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'eyes-surprised': {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#181816';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(side * 25, -2, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#181816';
        ctx.beginPath();
        ctx.arc(side * 25, -2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Little O mouth
      ctx.fillStyle = '#D94330';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 30, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'eyes-wink': {
      // Left eye open
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-24, 0, 17, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#181816';
      ctx.beginPath();
      ctx.ellipse(-22, 2, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-25, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Right eye winking arc
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(24, 4, 15, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Grin
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(2, 18, 16, 0.1 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'eyes-grumpy': {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#181816';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(side * 24, 2, 16, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#181816';
        ctx.beginPath();
        ctx.arc(side * 24, 4, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Angled brow
        ctx.strokeStyle = '#181816';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(side * 6, -8);
        ctx.lineTo(side * 42, -20);
        ctx.stroke();
      }
      // Frown
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 38, 16, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      break;
    }

    case 'star': {
      ctx.fillStyle = color === '#181816' ? '#F5C932' : color;
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 40 : 18;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'sparkle': {
      ctx.fillStyle = color === '#181816' ? '#F5C932' : color;
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(6, -6, 40, 0);
      ctx.quadraticCurveTo(6, 6, 0, 40);
      ctx.quadraticCurveTo(-6, 6, -40, 0);
      ctx.quadraticCurveTo(-6, -6, 0, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'heart': {
      ctx.fillStyle = color === '#181816' ? '#D94330' : color;
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.bezierCurveTo(-48, 2, -44, -40, -14, -34);
      ctx.bezierCurveTo(-4, -32, 0, -22, 0, -18);
      ctx.bezierCurveTo(0, -22, 4, -32, 14, -34);
      ctx.bezierCurveTo(44, -40, 48, 2, 0, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little highlight
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-16, -18, 6, 4, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lightning': {
      ctx.fillStyle = color === '#181816' ? '#F5C932' : color;
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(8, -42);
      ctx.lineTo(-24, 4);
      ctx.lineTo(0, 4);
      ctx.lineTo(-10, 42);
      ctx.lineTo(26, -6);
      ctx.lineTo(2, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cloud': {
      drawSimpleCloud(ctx, 0, 4, 0.85);
      break;
    }

    case 'sun': {
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
        ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
        ctx.stroke();
      }
      ctx.fillStyle = color === '#181816' ? '#F5C932' : color;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'note': {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(-16, 22, 13, 10, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(20, 14, 13, 10, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-4, 20);
      ctx.lineTo(-4, -26);
      ctx.lineTo(32, -34);
      ctx.lineTo(32, 12);
      ctx.stroke();
      break;
    }

    case 'boom': {
      ctx.fillStyle = '#F5C932';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 54 : 34;
        const px = Math.cos(a) * r * 1.25;
        const py = Math.sin(a) * r * 0.92;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#D94330';
      ctx.font = '700 24px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BAM!', 0, 2);
      break;
    }
  }

  ctx.restore();
}
