import {CANVAS_HEIGHT, CANVAS_WIDTH} from '../types/studio';
import type {BackgroundPreset, CartoonFrame, CartoonProject, ComicLayout} from '../types/studio';
import {drawSpeechBubble, drawStamp} from './backgrounds';

export interface CartoonTemplateSpec {
  id: string;
  title: string;
  subtitle: string;
  frameCount: number;
  fps: number;
  background: BackgroundPreset;
  backgroundColor: string;
  comicTitle: string;
  comicLayout: ComicLayout;
  buildProject: () => CartoonProject;
}

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [canvas, ctx];
}

function buildHopAndWaveFrames(): CartoonFrame[] {
  const captions = [
    'Morning stretch!',
    'Getting ready...',
    'Boing! Up we go!',
    'Hello up there!',
    'Hi, friend!',
    'Floating down...',
    'Soft landing!',
    'Ready again!',
  ];
  const poses = [
    {x: 340, groundY: 432, lift: 0, sx: 1.08, sy: 0.92, ear: -0.2, arm: 0.2, blink: false, bubble: false, sparkle: false},
    {x: 365, groundY: 432, lift: 0, sx: 1.18, sy: 0.8, ear: -0.45, arm: -0.1, blink: true, bubble: false, sparkle: false},
    {x: 410, groundY: 432, lift: 96, sx: 0.88, sy: 1.16, ear: 0.45, arm: -1.35, blink: false, bubble: false, sparkle: true},
    {x: 465, groundY: 432, lift: 156, sx: 0.98, sy: 1.04, ear: 0.12, arm: -1.85, blink: false, bubble: true, sparkle: true},
    {x: 520, groundY: 432, lift: 146, sx: 1.02, sy: 0.99, ear: -0.05, arm: -1.5, blink: false, bubble: true, sparkle: false},
    {x: 570, groundY: 432, lift: 76, sx: 0.9, sy: 1.14, ear: 0.52, arm: -0.8, blink: false, bubble: false, sparkle: false},
    {x: 605, groundY: 432, lift: 0, sx: 1.22, sy: 0.78, ear: -0.5, arm: 0.15, blink: true, bubble: false, sparkle: false},
    {x: 615, groundY: 432, lift: 0, sx: 1.02, sy: 0.98, ear: -0.1, arm: -0.35, blink: false, bubble: false, sparkle: false},
  ];

  return poses.map((p, idx) => {
    const [canvas, ctx] = makeCanvas();

    // Ground contact shadow
    const shadowScale = Math.max(0.45, 1 - p.lift / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(24, 24, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.groundY + 12, 58 * shadowScale, 14 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Motion lines when airborne
    if (p.lift > 70) {
      ctx.save();
      ctx.strokeStyle = 'rgba(24, 24, 22, 0.38)';
      ctx.lineWidth = 4;
      for (const offset of [-38, 0, 36]) {
        ctx.beginPath();
        ctx.moveTo(p.x + offset, p.groundY - p.lift + 26);
        ctx.lineTo(p.x + offset - 6, p.groundY - p.lift + 68);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Little orange fox-bunny cartoon character
    ctx.save();
    ctx.translate(p.x, p.groundY - p.lift);
    ctx.scale(p.sx, p.sy);

    // Tail
    ctx.save();
    ctx.translate(-44, -36);
    ctx.rotate(Math.sin(idx * 0.9) * 0.25 - 0.35);
    ctx.fillStyle = '#F07E2E';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-28, -8, 34, 18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // White tail tip
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-52, -16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Feet
    ctx.fillStyle = '#181816';
    ctx.beginPath();
    ctx.ellipse(-24, -4, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, -4, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back waving arm
    ctx.save();
    ctx.translate(46, -68);
    ctx.rotate(p.arm);
    ctx.fillStyle = '#F07E2E';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(24, 0, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Left arm
    ctx.save();
    ctx.translate(-48, -68);
    ctx.rotate(-p.arm * 0.45 + 0.3);
    ctx.fillStyle = '#F07E2E';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-22, 0, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Ears
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 34, -124);
      ctx.rotate(side * (0.28 + p.ear * 0.45));
      ctx.fillStyle = '#F07E2E';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.quadraticCurveTo(-8, -56, 2, -58);
      ctx.quadraticCurveTo(18, -54, 22, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner ear
      ctx.fillStyle = '#FFD3B0';
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.quadraticCurveTo(0, -34, 6, -34);
      ctx.quadraticCurveTo(10, -28, 10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Round body
    ctx.fillStyle = '#F07E2E';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -70, 56, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream belly patch
    ctx.fillStyle = '#FFF5E6';
    ctx.beginPath();
    ctx.ellipse(4, -52, 34, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (p.blink) {
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 18 + 6, -86, 10, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#181816';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(side * 18 + 6, -88, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#181816';
        ctx.beginPath();
        ctx.ellipse(side * 18 + 9, -86, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(side * 18 + 7, -90, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rosy cheeks
    ctx.fillStyle = 'rgba(217, 67, 48, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-26, -72, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(36, -72, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little nose & grin
    ctx.fillStyle = '#181816';
    ctx.beginPath();
    ctx.ellipse(6, -74, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(6, -70, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();

    if (p.sparkle) {
      drawStamp(ctx, 'sparkle', p.x - 108, p.groundY - p.lift - 135, 0.52, '#F5C932');
    }
    if (p.bubble) {
      drawSpeechBubble(ctx, p.x + 148, p.groundY - p.lift - 140, idx === 3 ? 'Hi!' : 'Yay!', 'speech', 0.92, '#181816');
    }

    return {
      id: createId('frm'),
      dataUrl: canvas.toDataURL('image/png'),
      caption: captions[idx],
    };
  });
}

function buildRocketBlastoffFrames(): CartoonFrame[] {
  const captions = [
    'All systems ready',
    'Ignition puff!',
    'Rumble rumble!',
    'Liftoff!',
    'Climbing fast!',
    'Past the clouds',
    'Zoom to orbit!',
    'See ya, Earth!',
  ];
  const lifts = [0, 0, 4, 34, 98, 178, 270, 390];
  const flames = [0, 12, 30, 62, 86, 98, 112, 124];
  const shakes = [0, 4, -5, 3, -2, 0, 2, 0];

  return lifts.map((lift, idx) => {
    const [canvas, ctx] = makeCanvas();
    const cx = 480 + shakes[idx];
    const baseY = 446 - lift;

    // Launchpad platform (stays on ground)
    ctx.fillStyle = '#8C92AC';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 4;
    ctx.fillRect(360, 446, 240, 24);
    ctx.strokeRect(360, 446, 240, 24);
    ctx.fillRect(382, 470, 18, 42);
    ctx.strokeRect(382, 470, 18, 42);
    ctx.fillRect(560, 470, 18, 42);
    ctx.strokeRect(560, 470, 18, 42);

    // Exhaust smoke puffs
    const puffCount = Math.min(idx * 2 + 1, 9);
    for (let i = 0; i < puffCount; i++) {
      const spread = (i - puffCount / 2) * (24 + idx * 4);
      const py = 440 + Math.sin(i * 2.1 + idx) * 14 - (idx > 4 ? (i % 3) * 18 : 0);
      const pr = 22 + (idx % 3) * 8 + ((i * 7) % 16);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#E5E7F0';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(480 + spread, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Speed lines during climb
    if (idx >= 4) {
      ctx.strokeStyle = 'rgba(255, 247, 206, 0.72)';
      ctx.lineWidth = 4;
      for (const ox of [-110, -72, 74, 118]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, baseY - 120);
        ctx.lineTo(cx + ox, baseY + 40);
        ctx.stroke();
      }
    }

    // Flame cone
    const fl = flames[idx];
    if (fl > 0) {
      ctx.fillStyle = '#F07E2E';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, baseY - 18);
      ctx.quadraticCurveTo(cx, baseY + fl + 28, cx + 26, baseY - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F5C932';
      ctx.beginPath();
      ctx.moveTo(cx - 14, baseY - 18);
      ctx.quadraticCurveTo(cx, baseY + fl * 0.7 + 10, cx + 14, baseY - 18);
      ctx.closePath();
      ctx.fill();
    }

    // Rocket body
    ctx.save();
    ctx.translate(cx, baseY);
    const stretch = idx >= 4 ? 1.09 : 1;
    ctx.scale(1 / Math.sqrt(stretch), stretch);

    // Fins
    ctx.fillStyle = '#D94330';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 34, -76);
      ctx.lineTo(side * 72, -16);
      ctx.lineTo(side * 34, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Thruster nozzle
    ctx.fillStyle = '#4B5568';
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(22, -26);
    ctx.lineTo(28, -8);
    ctx.lineTo(-28, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main fuselage
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-38, -26);
    ctx.lineTo(-38, -124);
    ctx.quadraticCurveTo(-36, -184, 0, -214);
    ctx.quadraticCurveTo(36, -184, 38, -124);
    ctx.lineTo(38, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nose cone accent
    ctx.fillStyle = '#D94330';
    ctx.beginPath();
    ctx.moveTo(-28, -158);
    ctx.quadraticCurveTo(-18, -196, 0, -214);
    ctx.quadraticCurveTo(18, -196, 28, -158);
    ctx.quadraticCurveTo(0, -148, -28, -158);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Porthole window
    ctx.fillStyle = '#2B7FFF';
    ctx.beginPath();
    ctx.arc(0, -108, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-6, -114, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (idx === 3) {
      drawSpeechBubble(ctx, 680, 175, 'LIFTOFF!', 'shout', 0.9, '#181816');
    } else if (idx === 1 || idx === 2) {
      drawSpeechBubble(ctx, 650, 210, idx === 1 ? '3... 2...' : '1!', 'speech', 0.85, '#181816');
    }

    return {
      id: createId('frm'),
      dataUrl: canvas.toDataURL('image/png'),
      caption: captions[idx],
    };
  });
}

function buildBouncingTabbyFrames(): CartoonFrame[] {
  const captions = [
    'Ooh, yarn!',
    'Wiggle wiggle...',
    'Pounce!',
    'Boop the ball!',
    'Roll roll roll',
    'Catch it!',
    'Purrfect stop',
    'Again!',
  ];
  const ballX = [600, 608, 620, 655, 725, 765, 730, 665];
  const ballY = [408, 408, 408, 360, 386, 408, 408, 408];
  const catX = [310, 326, 396, 495, 535, 505, 420, 345];
  const catLift = [0, 0, 74, 42, 0, 0, 18, 0];
  const squash = [1, 1.15, 0.88, 0.96, 1.05, 1.08, 0.94, 1];

  return ballX.map((bx, idx) => {
    const [canvas, ctx] = makeCanvas();
    const cx = catX[idx];
    const cy = 438 - catLift[idx];

    // Floor baseline
    ctx.strokeStyle = 'rgba(24,24,22,0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(100, 444);
    ctx.lineTo(860, 444);
    ctx.stroke();

    // Shadows
    ctx.fillStyle = 'rgba(24,24,22,0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, 446, 62, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bx, 446, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Yarn trailing string
    ctx.strokeStyle = '#D94330';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx - 18, ballY[idx] + 18);
    ctx.bezierCurveTo(bx - 80, 442, bx - 120, 395, bx - 170, 434);
    ctx.stroke();

    // Red yarn ball
    ctx.save();
    ctx.translate(bx, ballY[idx]);
    ctx.rotate(idx * 0.7);
    ctx.fillStyle = '#D94330';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, -0.7, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, 4, 16, 0.5, 2.8);
    ctx.stroke();
    ctx.restore();

    // Playful Tabby cat
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(squash[idx], 1 / squash[idx]);

    // Tail
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-54, -44);
    ctx.quadraticCurveTo(-112, -88 + Math.sin(idx) * 28, -92, -138);
    ctx.stroke();
    ctx.strokeStyle = '#F5C932';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Body
    ctx.fillStyle = '#F5C932';
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-6, -42, 60, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stripes on back
    ctx.fillStyle = '#7A4B2E';
    for (const sx of [-28, -10, 8]) {
      ctx.beginPath();
      ctx.ellipse(sx, -70, 5, 13, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reaching paw
    ctx.fillStyle = '#F5C932';
    ctx.beginPath();
    ctx.ellipse(54, idx === 3 ? -66 : -26, 22, 11, idx === 3 ? -0.4 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.translate(42, -78);
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#F5C932';
      ctx.beginPath();
      ctx.moveTo(side * 12, -18);
      ctx.lineTo(side * 28, -50);
      ctx.lineTo(side * 34, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#181816';
    ctx.beginPath();
    ctx.arc(10, -4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(26, -4, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#D94B8B';
    ctx.beginPath();
    ctx.moveTo(15, 6);
    ctx.lineTo(23, 6);
    ctx.lineTo(19, 12);
    ctx.closePath();
    ctx.fill();

    // Whiskers
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 2.5;
    for (const dy of [-2, 6]) {
      ctx.beginPath();
      ctx.moveTo(30, 8 + dy);
      ctx.lineTo(54, 6 + dy * 1.4);
      ctx.stroke();
    }

    ctx.restore();

    if (idx === 3) {
      drawStamp(ctx, 'sparkle', bx + 20, ballY[idx] - 48, 0.45, '#F5C932');
      drawSpeechBubble(ctx, cx - 20, 165, 'Boop!', 'speech', 0.85, '#181816');
    }

    return {
      id: createId('frm'),
      dataUrl: canvas.toDataURL('image/png'),
      caption: captions[idx],
    };
  });
}

function buildBlankFrames(): CartoonFrame[] {
  const [canvas] = makeCanvas();
  const blankUrl = canvas.toDataURL('image/png');
  return [0, 1, 2, 3].map((i) => ({
    id: createId('frm'),
    dataUrl: blankUrl,
    caption: `Scene ${i + 1}`,
  }));
}

export const CARTOON_TEMPLATES: CartoonTemplateSpec[] = [
  {
    id: 'hop-and-wave',
    title: 'Hop & Wave',
    subtitle: 'Squash-and-stretch fox jump cycle',
    frameCount: 8,
    fps: 8,
    background: 'hills',
    backgroundColor: '#FFFFFF',
    comicTitle: 'Hop & Wave',
    comicLayout: '4-grid',
    buildProject: () => ({
      id: createId('proj'),
      title: 'Hop & Wave',
      fps: 8,
      background: 'hills',
      backgroundColor: '#FFFFFF',
      frames: buildHopAndWaveFrames(),
      updatedAt: Date.now(),
      comicTitle: 'Hop & Wave',
      comicLayout: '4-grid',
    }),
  },
  {
    id: 'rocket-blastoff',
    title: 'Rocket Blastoff',
    subtitle: 'Countdown ignition into starry night',
    frameCount: 8,
    fps: 8,
    background: 'night',
    backgroundColor: '#141B38',
    comicTitle: 'Liftoff!',
    comicLayout: '4-grid',
    buildProject: () => ({
      id: createId('proj'),
      title: 'Rocket Blastoff',
      fps: 8,
      background: 'night',
      backgroundColor: '#141B38',
      frames: buildRocketBlastoffFrames(),
      updatedAt: Date.now(),
      comicTitle: 'Liftoff!',
      comicLayout: '4-grid',
    }),
  },
  {
    id: 'bouncing-tabby',
    title: 'Bouncing Tabby',
    subtitle: 'Playful cat chasing a yarn ball',
    frameCount: 8,
    fps: 8,
    background: 'paper',
    backgroundColor: '#FFFFFF',
    comicTitle: 'The Great Yarn Chase',
    comicLayout: '4-grid',
    buildProject: () => ({
      id: createId('proj'),
      title: 'Bouncing Tabby',
      fps: 8,
      background: 'paper',
      backgroundColor: '#FFFFFF',
      frames: buildBouncingTabbyFrames(),
      updatedAt: Date.now(),
      comicTitle: 'The Great Yarn Chase',
      comicLayout: '4-grid',
    }),
  },
  {
    id: 'blank-sheet',
    title: 'Blank Cartoon',
    subtitle: 'Fresh 4-frame animation desk sheet',
    frameCount: 4,
    fps: 8,
    background: 'paper',
    backgroundColor: '#FFFFFF',
    comicTitle: 'Untitled Comic',
    comicLayout: '4-grid',
    buildProject: () => ({
      id: createId('proj'),
      title: 'Untitled Cartoon',
      fps: 8,
      background: 'paper',
      backgroundColor: '#FFFFFF',
      frames: buildBlankFrames(),
      updatedAt: Date.now(),
      comicTitle: 'Untitled Comic',
      comicLayout: '4-grid',
    }),
  },
];

export function createEmptyFrameDataUrl(): string {
  const [canvas] = makeCanvas();
  return canvas.toDataURL('image/png');
}
