import { useEffect, useRef } from 'react';

/**
 * Shoreline painters ported from the photorealistic beachfront invitation HTMLs.
 * Callers own the animation loop and pass progress in; prefers-reduced-motion
 * should draw a single frame and skip requestAnimationFrame.
 */

type Rgb = [number, number, number];

type Ripple = {
    rx: number;
    ry: number;
    width: number;
    speed: number;
    phase: number;
};

export type HeroGlint = {
    rx: number;
    ry: number;
    w: number;
    speed: number;
    phase: number;
};

const DAWN_TRANSITION_MS = 2800;

const COASTAL_CLOUDS = [
    { x: 0.14, y: 0.16, rx: 190, ry: 24, speed: 6 },
    { x: 0.68, y: 0.13, rx: 230, ry: 28, speed: 4.5 },
    { x: 0.42, y: 0.24, rx: 170, ry: 20, speed: 7.5 },
    { x: 0.85, y: 0.22, rx: 160, ry: 18, speed: 5.2 },
];

function makeRipples(count: number, spread: number): Ripple[] {
    return Array.from({ length: count }, () => ({
        rx: (Math.random() - 0.5) * spread,
        ry: Math.random(),
        width: Math.random() * 34 + 10,
        speed: Math.random() * 1.1 + 0.4,
        phase: Math.random() * Math.PI * 2,
    }));
}

const goldenRipples = makeRipples(70, 2.4);
const dawnRipples = makeRipples(75, 2.3);

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function lerpRgb(c1: Rgb, c2: Rgb, t: number): string {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
}

function multiStageColor(stops: Array<[number, Rgb]>, p: number): string {
    for (let i = 0; i < stops.length - 1; i += 1) {
        const [p0, c0] = stops[i];
        const [p1, c1] = stops[i + 1];
        if (p >= p0 && p <= p1) {
            const localT = (p - p0) / Math.max(0.0001, p1 - p0);
            return lerpRgb(c0, c1, localT);
        }
    }
    const last = stops[stops.length - 1][1];
    return `rgb(${last[0]}, ${last[1]}, ${last[2]})`;
}

function rgbAlpha(rgb: string, alpha: number): string {
    return rgb.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
}

function easeInOutCubic(raw: number): number {
    return raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
}

/** Golden-hour sky, sun, wet sand, sea, shimmer, foam, and shoreline lace. */
export function drawGoldenHourShoreline(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timestamp: number,
    waveSurgeProgress: number,
): void {
    if (w < 1 || h < 1) {
        return;
    }
    const t = timestamp * 0.001;
    const surge = Math.max(0, Math.min(1, waveSurgeProgress));

    ctx.clearRect(0, 0, w, h);

    const horizonY = h * 0.42;
    const baseShoreY = h * 0.72;
    const sunX = w * 0.5;
    const sunY = horizonY - h * 0.035;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#1a3446');
    skyGrad.addColorStop(0.45, '#4b5b63');
    skyGrad.addColorStop(0.78, '#b88356');
    skyGrad.addColorStop(1, '#f3c68f');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, Math.max(w, h) * 0.42);
    sunGlow.addColorStop(0, 'rgba(255, 248, 228, 0.95)');
    sunGlow.addColorStop(0.08, 'rgba(255, 224, 170, 0.55)');
    sunGlow.addColorStop(0.32, 'rgba(235, 168, 102, 0.18)');
    sunGlow.addColorStop(1, 'rgba(235, 168, 102, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, horizonY + 40);

    const sandGrad = ctx.createLinearGradient(0, horizonY + 40, 0, h);
    sandGrad.addColorStop(0, '#6c5a49');
    sandGrad.addColorStop(0.45, '#8c7258');
    sandGrad.addColorStop(0.8, '#a68868');
    sandGrad.addColorStop(1, '#7c6249');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const wetReflectGrad = ctx.createLinearGradient(0, baseShoreY - 40, 0, h * 0.94);
    wetReflectGrad.addColorStop(0, 'rgba(243, 198, 143, 0.28)');
    wetReflectGrad.addColorStop(0.5, 'rgba(218, 166, 114, 0.16)');
    wetReflectGrad.addColorStop(1, 'rgba(124, 98, 73, 0)');
    ctx.fillStyle = wetReflectGrad;
    ctx.fillRect(0, baseShoreY - 40, w, h - (baseShoreY - 40));

    const surgeReach = surge * (h * 0.36);
    const activeShoreY = baseShoreY + Math.sin(t * 0.72) * (h * 0.045) + surgeReach;

    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, activeShoreY);
    seaGrad.addColorStop(0, '#193b4d');
    seaGrad.addColorStop(0.35, '#224f63');
    seaGrad.addColorStop(0.75, '#2d687b');
    seaGrad.addColorStop(1, 'rgba(64, 118, 130, 0.86)');

    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.lineTo(w, activeShoreY);
    for (let x = w; x >= 0; x -= 18) {
        const contour = Math.sin(x * 0.005 + t * 0.9) * 9 + Math.sin(x * 0.013 - t * 0.6) * 4;
        ctx.lineTo(x, activeShoreY + contour);
    }
    ctx.closePath();
    ctx.fillStyle = seaGrad;
    ctx.fill();

    for (const r of goldenRipples) {
        const py = horizonY + 6 + r.ry * Math.max(20, activeShoreY - horizonY - 18);
        const spread = 28 + r.ry * (w * 0.22);
        const px = sunX + r.rx * spread + Math.sin(t * r.speed + r.phase) * 7;
        const shimmerAlpha = (0.14 + 0.16 * Math.sin(t * r.speed * 1.4 + r.phase)) * (1 - r.ry * 0.35);

        ctx.beginPath();
        ctx.ellipse(px, py, r.width * (0.45 + r.ry * 0.8), 1.1 + r.ry * 1.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 210, ${Math.max(0, shimmerAlpha)})`;
        ctx.fill();
    }

    const waveCount = 4;
    for (let i = 0; i < waveCount; i += 1) {
        const cycle = (t * 0.22 + i / waveCount) % 1;
        const easeCycle = 1 - Math.pow(1 - cycle, 1.6);
        const waveY =
            horizonY + (activeShoreY - horizonY) * (0.28 + easeCycle * 0.72) + surge * (i * 18);
        const foamAlpha = Math.sin(cycle * Math.PI) * (0.32 + i * 0.12);

        ctx.beginPath();
        for (let x = 0; x <= w; x += 14) {
            const swell =
                Math.sin(x * 0.006 + t * (1.1 + i * 0.15) + i * 2.1) * (5 + easeCycle * 6) +
                Math.cos(x * 0.017 - t * 0.8 + i) * 2.5;
            const y = waveY + swell;
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.strokeStyle = `rgba(252, 248, 240, ${Math.max(0, foamAlpha)})`;
        ctx.lineWidth = 1.6 + easeCycle * 2.4;
        ctx.stroke();
    }

    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
        const lace =
            Math.sin(x * 0.005 + t * 0.9) * 9 +
            Math.sin(x * 0.013 - t * 0.6) * 4 +
            Math.sin(x * 0.045 + t * 1.8) * 1.6;
        const y = activeShoreY + lace;
        if (x === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.strokeStyle = 'rgba(255, 251, 245, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
}

/** Moonlit shore that eases through twilight into a warm sunrise. `dawnProgress` is 0–1. */
export function drawMoonlitToSunrise(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timestamp: number,
    dawnProgress: number,
): void {
    if (w < 1 || h < 1) {
        return;
    }
    const t = timestamp * 0.001;
    const dawn = Math.max(0, Math.min(1, dawnProgress));

    ctx.clearRect(0, 0, w, h);

    const horizonY = h * 0.43;
    const baseShoreY = h * 0.73;

    const skyTop = multiStageColor(
        [
            [0.0, [6, 15, 28]],
            [0.35, [18, 32, 56]],
            [0.68, [64, 96, 134]],
            [1.0, [132, 178, 214]],
        ],
        dawn,
    );
    const skyMid = multiStageColor(
        [
            [0.0, [13, 28, 48]],
            [0.38, [44, 56, 86]],
            [0.7, [166, 124, 136]],
            [1.0, [218, 206, 192]],
        ],
        dawn,
    );
    const skyHorizon = multiStageColor(
        [
            [0.0, [24, 46, 72]],
            [0.35, [92, 82, 108]],
            [0.68, [224, 152, 124]],
            [1.0, [252, 224, 176]],
        ],
        dawn,
    );

    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.55, skyMid);
    skyGrad.addColorStop(1, skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    const moonAlpha = Math.max(0, 1 - dawn * 2.1);
    const moonX = w * 0.36;
    const moonY = h * 0.19 + dawn * (h * 0.06);

    if (moonAlpha > 0.01) {
        const moonHalo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 135);
        moonHalo.addColorStop(0, `rgba(225, 238, 255, ${0.32 * moonAlpha})`);
        moonHalo.addColorStop(0.45, `rgba(175, 202, 232, ${0.1 * moonAlpha})`);
        moonHalo.addColorStop(1, 'rgba(175, 202, 232, 0)');
        ctx.fillStyle = moonHalo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 135, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, 21, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 248, 255, ${0.94 * moonAlpha})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(moonX + 8.5, moonY - 3.5, 19.5, 0, Math.PI * 2);
        ctx.fillStyle = skyTop;
        ctx.fill();
        ctx.restore();
    }

    const sunX = w * 0.56;
    const sunRiseFactor = Math.max(0, (dawn - 0.32) / 0.68);
    const sunY = horizonY + 26 - sunRiseFactor * (h * 0.095);

    if (sunRiseFactor > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, horizonY);
        ctx.clip();

        const sunAtmosphere = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, Math.max(w, h) * 0.45);
        sunAtmosphere.addColorStop(0, `rgba(255, 250, 234, ${0.95 * sunRiseFactor})`);
        sunAtmosphere.addColorStop(0.12, `rgba(255, 224, 168, ${0.58 * sunRiseFactor})`);
        sunAtmosphere.addColorStop(0.4, `rgba(240, 174, 114, ${0.22 * sunRiseFactor})`);
        sunAtmosphere.addColorStop(1, 'rgba(240, 174, 114, 0)');
        ctx.fillStyle = sunAtmosphere;
        ctx.fillRect(0, 0, w, horizonY);

        ctx.beginPath();
        ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 249, 235, ${Math.min(1, sunRiseFactor * 1.4)})`;
        ctx.fill();
        ctx.restore();
    }

    for (const c of COASTAL_CLOUDS) {
        const cx = ((c.x * w + t * c.speed) % (w + c.rx * 2)) - c.rx;
        const cy = c.y * h;
        const cloudGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.rx);
        const cloudColor = multiStageColor(
            [
                [0.0, [34, 54, 82]],
                [0.55, [154, 118, 126]],
                [1.0, [248, 236, 220]],
            ],
            dawn,
        );
        cloudGrad.addColorStop(0, rgbAlpha(cloudColor, 0.24));
        cloudGrad.addColorStop(1, rgbAlpha(cloudColor, 0));

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, c.ry / c.rx);
        ctx.beginPath();
        ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
        ctx.fillStyle = cloudGrad;
        ctx.fill();
        ctx.restore();
    }

    const sandTop = multiStageColor(
        [
            [0.0, [14, 24, 34]],
            [0.5, [62, 56, 54]],
            [1.0, [156, 134, 108]],
        ],
        dawn,
    );
    const sandBottom = multiStageColor(
        [
            [0.0, [20, 32, 44]],
            [0.5, [82, 72, 66]],
            [1.0, [188, 164, 134]],
        ],
        dawn,
    );

    const sandGrad = ctx.createLinearGradient(0, horizonY + 30, 0, h);
    sandGrad.addColorStop(0, sandTop);
    sandGrad.addColorStop(1, sandBottom);
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const sheenAlpha = lerp(0.16, 0.32, dawn);
    const sheenColor = multiStageColor(
        [
            [0.0, [175, 204, 232]],
            [0.6, [224, 162, 126]],
            [1.0, [252, 224, 176]],
        ],
        dawn,
    );
    const wetReflectGrad = ctx.createLinearGradient(0, baseShoreY - 35, 0, h * 0.95);
    wetReflectGrad.addColorStop(0, rgbAlpha(sheenColor, sheenAlpha));
    wetReflectGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = wetReflectGrad;
    ctx.fillRect(0, baseShoreY - 35, w, h - (baseShoreY - 35));

    const activeShoreY = baseShoreY + Math.sin(t * 0.72) * (h * 0.042);

    const seaFar = multiStageColor(
        [
            [0.0, [8, 22, 38]],
            [0.55, [22, 48, 68]],
            [1.0, [34, 82, 102]],
        ],
        dawn,
    );
    const seaNear = multiStageColor(
        [
            [0.0, [15, 36, 56]],
            [0.55, [36, 72, 92]],
            [1.0, [64, 126, 142]],
        ],
        dawn,
    );

    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, activeShoreY);
    seaGrad.addColorStop(0, seaFar);
    seaGrad.addColorStop(1, seaNear);

    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.lineTo(w, activeShoreY);
    for (let x = w; x >= 0; x -= 18) {
        const contour = Math.sin(x * 0.005 + t * 0.85) * 8 + Math.sin(x * 0.013 - t * 0.55) * 3.5;
        ctx.lineTo(x, activeShoreY + contour);
    }
    ctx.closePath();
    ctx.fillStyle = seaGrad;
    ctx.fill();

    const reflectCenterX = lerp(moonX, sunX, dawn);
    const shimmerRgb = multiStageColor(
        [
            [0.0, [216, 232, 250]],
            [0.55, [242, 198, 166]],
            [1.0, [255, 242, 212]],
        ],
        dawn,
    );

    for (const r of dawnRipples) {
        const py = horizonY + 6 + r.ry * Math.max(20, activeShoreY - horizonY - 16);
        const spread = 24 + r.ry * (w * 0.21);
        const px = reflectCenterX + r.rx * spread + Math.sin(t * r.speed + r.phase) * 6.5;
        const alpha = (0.14 + 0.16 * Math.sin(t * r.speed * 1.35 + r.phase)) * (1 - r.ry * 0.35);

        ctx.beginPath();
        ctx.ellipse(px, py, r.width * (0.45 + r.ry * 0.8), 1.1 + r.ry * 1.0, 0, 0, Math.PI * 2);
        ctx.fillStyle = rgbAlpha(shimmerRgb, Math.max(0, alpha));
        ctx.fill();
    }

    const foamRgb = multiStageColor(
        [
            [0.0, [206, 222, 240]],
            [0.5, [238, 228, 222]],
            [1.0, [255, 252, 246]],
        ],
        dawn,
    );

    const waveCount = 4;
    for (let i = 0; i < waveCount; i += 1) {
        const cycle = (t * 0.21 + i / waveCount) % 1;
        const easeCycle = 1 - Math.pow(1 - cycle, 1.6);
        const waveY = horizonY + (activeShoreY - horizonY) * (0.28 + easeCycle * 0.72);
        const foamAlpha = Math.sin(cycle * Math.PI) * (0.24 + i * 0.1);

        ctx.beginPath();
        for (let x = 0; x <= w; x += 14) {
            const swell =
                Math.sin(x * 0.006 + t * (1.05 + i * 0.14) + i * 2.1) * (4.5 + easeCycle * 5.5) +
                Math.cos(x * 0.017 - t * 0.75 + i) * 2.2;
            const y = waveY + swell;
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.strokeStyle = rgbAlpha(foamRgb, Math.max(0, foamAlpha));
        ctx.lineWidth = 1.5 + easeCycle * 2.2;
        ctx.stroke();
    }

    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
        const lace =
            Math.sin(x * 0.005 + t * 0.85) * 8 +
            Math.sin(x * 0.013 - t * 0.55) * 3.5 +
            Math.sin(x * 0.045 + t * 1.7) * 1.4;
        const y = activeShoreY + lace;
        if (x === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.strokeStyle = rgbAlpha(foamRgb, 0.72);
    ctx.lineWidth = 3;
    ctx.stroke();
}

export function createHeroGlints(scene: 'beachgold' | 'beachdawn'): HeroGlint[] {
    if (scene === 'beachdawn') {
        return Array.from({ length: 64 }, () => ({
            rx: (Math.random() - 0.5) * 2.4,
            ry: Math.random(),
            w: Math.random() * 34 + 10,
            speed: Math.random() * 1.15 + 0.45,
            phase: Math.random() * Math.PI * 2,
        }));
    }
    return Array.from({ length: 45 }, () => ({
        rx: (Math.random() - 0.5) * 2.2,
        ry: Math.random(),
        w: Math.random() * 28 + 8,
        speed: Math.random() * 1.1 + 0.5,
        phase: Math.random() * Math.PI * 2,
    }));
}

/** Ease-in-out quad used by the morning sun climb (24s cycle). */
export function dawnSunProgress(elapsedMs: number, cycleMs = 24000): number {
    const raw = Math.min(1, Math.max(0, elapsedMs / cycleMs));
    return raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
}

/** Calm golden-hour glints and shoreline swells over the hero photograph. */
export function drawGoldenHourHeroSea(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timestamp: number,
    glints: HeroGlint[],
): void {
    if (w < 1 || h < 1) {
        return;
    }
    const t = timestamp * 0.001;
    ctx.clearRect(0, 0, w, h);

    const horizonY = h * 0.44;
    const shoreY = h * 0.84;
    const sunX = w * 0.52;

    for (const g of glints) {
        const py = horizonY + g.ry * (shoreY - horizonY);
        const spread = 35 + g.ry * (w * 0.28);
        const px = sunX + g.rx * spread + Math.sin(t * g.speed + g.phase) * 8;
        const alpha = (0.08 + 0.1 * Math.sin(t * g.speed * 1.2 + g.phase)) * (1 - g.ry * 0.4);

        ctx.beginPath();
        ctx.ellipse(px, py, g.w * (0.5 + g.ry * 0.7), 1.1 + g.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 242, 215, ${Math.max(0, alpha)})`;
        ctx.fill();
    }

    for (let s = 0; s < 3; s += 1) {
        const baseY = horizonY + ((s + 1) / 4) * (shoreY - horizonY);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
            const y = baseY + Math.sin(x * 0.0045 + t * (0.7 + s * 0.2) + s * 1.5) * (3 + s * 2);
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.strokeStyle = `rgba(252, 246, 234, ${0.06 + s * 0.04})`;
        ctx.lineWidth = 1.2 + s * 0.5;
        ctx.stroke();
    }
}

/** Rising morning sun, ripple glints, and calm swells for the dawn hero. */
export function drawDawnHeroSea(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timestamp: number,
    glints: HeroGlint[],
    sunProgress: number,
): void {
    if (w < 1 || h < 1) {
        return;
    }
    const t = timestamp * 0.001;
    const sun = Math.max(0, Math.min(1, sunProgress));
    ctx.clearRect(0, 0, w, h);

    const horizonY = h * 0.43;
    const shoreY = h * 0.84;
    const sunX = w * 0.52 + Math.sin(t * 0.08) * (w * 0.015);
    const sunStartY = horizonY + 14;
    const sunEndY = h * 0.23;
    const sunY = lerp(sunStartY, sunEndY, sun);

    const sunGlowRadius = Math.max(w, h) * lerp(0.32, 0.46, sun);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunGlowRadius);
    sunGlow.addColorStop(0, `rgba(255, 248, 224, ${lerp(0.55, 0.42, sun)})`);
    sunGlow.addColorStop(0.22, `rgba(255, 206, 146, ${lerp(0.34, 0.22, sun)})`);
    sunGlow.addColorStop(0.55, `rgba(238, 158, 118, ${lerp(0.14, 0.07, sun)})`);
    sunGlow.addColorStop(1, 'rgba(238, 158, 118, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizonY + 8);
    ctx.clip();

    const sunDisc = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 28);
    sunDisc.addColorStop(0, 'rgba(255, 253, 245, 0.98)');
    sunDisc.addColorStop(0.65, 'rgba(255, 232, 182, 0.85)');
    sunDisc.addColorStop(1, 'rgba(255, 204, 140, 0)');
    ctx.fillStyle = sunDisc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const g of glints) {
        const py = horizonY + 4 + g.ry * Math.max(16, shoreY - horizonY - 10);
        const spread = 32 + g.ry * (w * 0.28);
        const px = sunX + g.rx * spread + Math.sin(t * g.speed + g.phase) * 9;
        const alpha = (0.12 + 0.14 * Math.sin(t * g.speed * 1.25 + g.phase)) * (1 - g.ry * 0.35);

        ctx.beginPath();
        ctx.ellipse(px, py, g.w * (0.48 + g.ry * 0.75), 1.1 + g.ry * 1.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 206, ${Math.max(0, alpha)})`;
        ctx.fill();
    }

    for (let s = 0; s < 4; s += 1) {
        const cycle = (t * 0.16 + s / 4) % 1;
        const easeCycle = 1 - Math.pow(1 - cycle, 1.5);
        const baseY = horizonY + (shoreY - horizonY) * (0.24 + easeCycle * 0.76);
        const waveAlpha = Math.sin(cycle * Math.PI) * (0.12 + s * 0.04);

        ctx.beginPath();
        for (let x = 0; x <= w; x += 20) {
            const y =
                baseY +
                Math.sin(x * 0.005 + t * (0.85 + s * 0.15) + s * 1.6) * (3.5 + easeCycle * 4.5) +
                Math.cos(x * 0.014 - t * 0.55 + s) * 1.8;
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.strokeStyle = `rgba(255, 250, 240, ${Math.max(0, waveAlpha)})`;
        ctx.lineWidth = 1.2 + easeCycle * 1.6;
        ctx.stroke();
    }
}

function resizeBeachCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): { width: number; height: number } {
    const host = canvas.parentElement;
    const rect = host?.getBoundingClientRect();
    const width = Math.max(1, rect?.width || canvas.clientWidth || 1);
    const height = Math.max(1, rect?.height || canvas.clientHeight || 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.floor(width * dpr);
    const nextH = Math.floor(height * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
}

/**
 * Full-bleed intro canvas. Skips the animation loop when prefers-reduced-motion matches
 * and paints one settled frame instead.
 */
export function useBeachSceneCanvas(scene: 'beachgold' | 'beachdawn', opening: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const reduced = media.matches;
        let width = 1;
        let height = 1;
        let raf = 0;
        let alive = true;
        let surge = 0;
        let dawnStart: number | null = null;

        const resize = () => {
            const next = resizeBeachCanvas(canvas, ctx);
            width = next.width;
            height = next.height;
        };

        const paint = (timestamp: number) => {
            if (scene === 'beachgold') {
                if (!opening) {
                    surge = 0;
                } else if (reduced) {
                    surge = 1;
                }
                drawGoldenHourShoreline(ctx, width, height, timestamp, surge);
                if (opening && !reduced && surge < 1) {
                    surge = Math.min(1, surge + 0.022);
                }
                return;
            }

            let dawn = 0;
            if (!opening) {
                dawnStart = null;
            } else if (reduced) {
                dawn = 1;
            } else {
                if (dawnStart === null) {
                    dawnStart = timestamp;
                }
                const raw = Math.min(1, (timestamp - dawnStart) / DAWN_TRANSITION_MS);
                dawn = easeInOutCubic(raw);
            }
            drawMoonlitToSunrise(ctx, width, height, timestamp, dawn);
        };

        const frame = (timestamp: number) => {
            if (!alive) {
                return;
            }
            paint(timestamp);
            if (!reduced) {
                raf = window.requestAnimationFrame(frame);
            }
        };

        resize();
        const host = canvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => resize()) : null;
        observer?.observe(host as Element);

        if (reduced) {
            paint(0);
        } else {
            raf = window.requestAnimationFrame(frame);
        }

        return () => {
            alive = false;
            window.cancelAnimationFrame(raf);
            observer?.disconnect();
        };
    }, [scene, opening]);

    return canvasRef;
}
