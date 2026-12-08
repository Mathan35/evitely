import { useEffect, useRef } from 'react';

/**
 * Act I shoreline, stylized couple, and 3-stage proposal, ported from the
 * Kovalam beachfront invitation. Callers own the loop; prefers-reduced-motion
 * paints one still frame and does not requestAnimationFrame.
 *
 * Stages once opening starts: reveal 0–1.6s, kneel 1.55–3.3s, accept 3.25–5.0s,
 * hero push-in 4.95–6.6s.
 */

const PROPOSAL_BEACH_PLATE_SRC =
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=90';

const STAGE_REVEAL_MS = 1600;
const STAGE_KNEEL_START_MS = 1550;
const STAGE_KNEEL_MS = 1750;
const STAGE_ACCEPT_START_MS = 3250;
const STAGE_ACCEPT_MS = 1750;
const STAGE_ZOOM_START_MS = 4950;
const STAGE_ZOOM_MS = 1650;

let beachPlateImage: HTMLImageElement | null = null;

function loadBeachPlate(): HTMLImageElement {
    if (!beachPlateImage) {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.src = PROPOSAL_BEACH_PLATE_SRC;
        beachPlateImage = image;
    }
    return beachPlateImage;
}

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function clamp01(v: number): number {
    return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function safeRadial(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
): CanvasGradient {
    const inner = Math.max(0, r0);
    const outer = Math.max(inner + 0.5, r1);
    return ctx.createRadialGradient(x0, y0, inner, x1, y1, outer);
}

function drawImageCover(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement | null,
    x: number,
    y: number,
    w: number,
    h: number,
    alignY = 0.5,
): boolean {
    if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) {
        return false;
    }
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgRatio > boxRatio) {
        sw = img.naturalHeight * boxRatio;
        sx = (img.naturalWidth - sw) * 0.5;
    } else {
        sh = img.naturalWidth / boxRatio;
        sy = (img.naturalHeight - sh) * alignY;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return true;
}

/** 3D cylindrical polished gold wedding ring rendered inside the open button. */
export function drawGoldRingButton(ctx: CanvasRenderingContext2D, width: number, height: number, t: number): void {
    if (width < 1 || height < 1) {
        return;
    }
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = 40;
    const ry = 35;
    const thickness = 11;

    ctx.clearRect(0, 0, width, height);
    ctx.save();

    const shadowGrad = ctx.createRadialGradient(cx, cy + ry + 10, 2, cx, cy + ry + 10, 34);
    shadowGrad.addColorStop(0, 'rgba(54, 32, 8, 0.42)');
    shadowGrad.addColorStop(1, 'rgba(54, 32, 8, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry + 10, 32, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.14, 0, Math.PI * 2);
    ctx.lineWidth = thickness;
    const metalGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    metalGrad.addColorStop(0, '#fff2cf');
    metalGrad.addColorStop(0.22, '#c89238');
    metalGrad.addColorStop(0.45, '#fff9e6');
    metalGrad.addColorStop(0.68, '#875715');
    metalGrad.addColorStop(0.88, '#e6b863');
    metalGrad.addColorStop(1, '#6c430e');
    ctx.strokeStyle = metalGrad;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - thickness * 0.34, ry - thickness * 0.34, -0.14, 0, Math.PI * 2);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255, 240, 198, 0.75)';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + thickness * 0.42, ry + thickness * 0.42, -0.14, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.92)';
    ctx.stroke();

    const glintAngle = -Math.PI * 0.32 + Math.sin(t * 1.6) * 0.28;
    const gx = cx + Math.cos(glintAngle) * rx;
    const gy = cy + Math.sin(glintAngle) * ry;
    const glint = ctx.createRadialGradient(gx, gy, 0, gx, gy, 18);
    glint.addColorStop(0, 'rgba(255, 255, 255, 1)');
    glint.addColorStop(0.35, 'rgba(255, 238, 186, 0.72)');
    glint.addColorStop(1, 'rgba(255, 238, 186, 0)');
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(gx, gy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/** Blooming ivory rose bouquet held during the proposal. */
export function drawBloomingFlower(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    bloomAmount: number,
    t: number,
): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const wrapGrad = ctx.createLinearGradient(-10, 4, 12, 30);
    wrapGrad.addColorStop(0, '#fffaf0');
    wrapGrad.addColorStop(0.55, '#ead8b8');
    wrapGrad.addColorStop(1, '#c8a878');
    ctx.fillStyle = wrapGrad;
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.lineTo(11, 4);
    ctx.lineTo(4, 28);
    ctx.lineTo(-4, 28);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#c89238';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-7, 15);
    ctx.lineTo(7, 15);
    ctx.stroke();

    ctx.fillStyle = '#476b39';
    ctx.beginPath();
    ctx.ellipse(-11, 1, 7.5, 3.2, -0.55, 0, Math.PI * 2);
    ctx.ellipse(11, 1, 7.5, 3.2, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f874e';
    ctx.beginPath();
    ctx.ellipse(-6, -3, 6.5, 2.8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, -3, 6.5, 2.8, 0.35, 0, Math.PI * 2);
    ctx.fill();

    const halo = safeRadial(ctx, 0, -6, 1, 0, -6, 32 * bloomAmount);
    halo.addColorStop(0, 'rgba(255, 246, 218, 0.92)');
    halo.addColorStop(0.55, 'rgba(255, 206, 148, 0.42)');
    halo.addColorStop(1, 'rgba(255, 206, 148, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -6, Math.max(2, 32 * bloomAmount), 0, Math.PI * 2);
    ctx.fill();

    const blooms = [
        { bx: -7.5, by: -3, rScale: 0.84, tint: '#f7d5cc' },
        { bx: 7.5, by: -3, rScale: 0.84, tint: '#fae4d4' },
        { bx: 0, by: -7, rScale: 1, tint: '#fce8d2' },
    ];
    for (let bIdx = 0; bIdx < blooms.length; bIdx += 1) {
        const bl = blooms[bIdx];
        ctx.save();
        ctx.translate(bl.bx, bl.by);
        ctx.scale(bl.rScale, bl.rScale);
        const petalCount = 7;
        for (let i = 0; i < petalCount; i += 1) {
            const angle = (i - (petalCount - 1) * 0.5) * 0.34 * bloomAmount + Math.sin(t * 2 + i + bIdx) * 0.02;
            const isInner = i >= 2 && i <= 4;
            ctx.save();
            ctx.rotate(angle);
            const pGrad = ctx.createRadialGradient(-2, -9 * bloomAmount, 1, 0, -5 * bloomAmount, 11);
            pGrad.addColorStop(0, '#ffffff');
            pGrad.addColorStop(0.55, isInner ? bl.tint : '#f9e6d2');
            pGrad.addColorStop(1, '#d89b74');
            ctx.fillStyle = pGrad;
            ctx.beginPath();
            ctx.ellipse(
                0,
                -7.5 * bloomAmount,
                isInner ? 4 : 4.6,
                Math.max(0.05, (isInner ? 8 : 9.4) * bloomAmount),
                0,
                0,
                Math.PI * 2,
            );
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 250, 240, 0.65)';
            ctx.lineWidth = 0.65;
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }
    ctx.restore();
}

/** Driftwood platform, gold arch, silk drapes, florals, and lanterns. */
function drawBeachfrontWeddingStage(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    stageY: number,
    scale: number,
    stage3Accept: number,
    t: number,
): void {
    const breeze = Math.sin(t * 1.4);
    const archW = 248 * scale;
    const archH = 266 * scale;
    const archTopY = stageY - archH;

    ctx.save();

    const deckShadow = ctx.createRadialGradient(centerX, stageY + 12 * scale, 20, centerX, stageY + 12 * scale, 230 * scale);
    deckShadow.addColorStop(0, 'rgba(28, 16, 6, 0.56)');
    deckShadow.addColorStop(0.65, 'rgba(28, 16, 6, 0.24)');
    deckShadow.addColorStop(1, 'rgba(28, 16, 6, 0)');
    ctx.fillStyle = deckShadow;
    ctx.beginPath();
    ctx.ellipse(centerX, stageY + 12 * scale, 226 * scale, 24 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const deckGrad = ctx.createLinearGradient(centerX, stageY - 12 * scale, centerX, stageY + 16 * scale);
    deckGrad.addColorStop(0, '#c8a477');
    deckGrad.addColorStop(0.45, '#9d7649');
    deckGrad.addColorStop(1, '#684826');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(centerX - 165 * scale, stageY - 8 * scale);
    ctx.lineTo(centerX + 165 * scale, stageY - 8 * scale);
    ctx.lineTo(centerX + 205 * scale, stageY + 13 * scale);
    ctx.lineTo(centerX - 205 * scale, stageY + 13 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 236, 198, 0.72)';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(centerX - 205 * scale, stageY + 13 * scale);
    ctx.lineTo(centerX + 205 * scale, stageY + 13 * scale);
    ctx.stroke();

    const runnerGrad = ctx.createLinearGradient(centerX, stageY - 8 * scale, centerX, stageY + 13 * scale);
    runnerGrad.addColorStop(0, 'rgba(255, 249, 238, 0.86)');
    runnerGrad.addColorStop(1, 'rgba(236, 218, 188, 0.92)');
    ctx.fillStyle = runnerGrad;
    ctx.beginPath();
    ctx.moveTo(centerX - 96 * scale, stageY - 8 * scale);
    ctx.lineTo(centerX + 96 * scale, stageY - 8 * scale);
    ctx.lineTo(centerX + 122 * scale, stageY + 13 * scale);
    ctx.lineTo(centerX - 122 * scale, stageY + 13 * scale);
    ctx.closePath();
    ctx.fill();

    const drawArchCurve = (offsetX: number, offsetY: number) => {
        ctx.beginPath();
        ctx.moveTo(centerX - archW * 0.5 + offsetX, stageY - 6 * scale);
        ctx.bezierCurveTo(
            centerX - archW * 0.54 + offsetX,
            archTopY + archH * 0.28 + offsetY,
            centerX - archW * 0.34 + offsetX,
            archTopY + offsetY,
            centerX + offsetX,
            archTopY + offsetY,
        );
        ctx.bezierCurveTo(
            centerX + archW * 0.34 + offsetX,
            archTopY + offsetY,
            centerX + archW * 0.54 + offsetX,
            archTopY + archH * 0.28 + offsetY,
            centerX + archW * 0.5 + offsetX,
            stageY - 6 * scale,
        );
    };

    const woodGrad = ctx.createLinearGradient(centerX - archW * 0.5, archTopY, centerX + archW * 0.5, stageY);
    woodGrad.addColorStop(0, '#e8cfa6');
    woodGrad.addColorStop(0.35, '#8c653c');
    woodGrad.addColorStop(0.75, '#5e4022');
    woodGrad.addColorStop(1, '#3d2814');
    ctx.strokeStyle = woodGrad;
    ctx.lineWidth = 10 * scale;
    ctx.lineCap = 'round';
    drawArchCurve(0, 0);
    ctx.stroke();

    const goldArchGrad = ctx.createLinearGradient(centerX - archW * 0.45, archTopY, centerX + archW * 0.45, stageY);
    goldArchGrad.addColorStop(0, '#fff2cf');
    goldArchGrad.addColorStop(0.4, '#d49b3b');
    goldArchGrad.addColorStop(0.75, '#8f5e18');
    goldArchGrad.addColorStop(1, '#e6b863');
    ctx.strokeStyle = goldArchGrad;
    ctx.lineWidth = 3.2 * scale;
    drawArchCurve(0, 4 * scale);
    ctx.stroke();

    const drawSilkDrape = (side: number) => {
        const isLeft = side < 0;
        const anchorTopX = centerX + side * archW * 0.24;
        const anchorTopY = archTopY + 12 * scale;
        const tieX = centerX + side * archW * 0.51;
        const tieY = stageY - archH * 0.36;
        const hemX = centerX + side * archW * 0.54 + breeze * 10 * scale;
        const hemY = stageY - 6 * scale;

        const silkGrad = ctx.createLinearGradient(anchorTopX, anchorTopY, hemX, hemY);
        silkGrad.addColorStop(0, isLeft ? 'rgba(255, 252, 245, 0.88)' : 'rgba(255, 244, 224, 0.82)');
        silkGrad.addColorStop(0.55, 'rgba(255, 242, 218, 0.58)');
        silkGrad.addColorStop(1, 'rgba(244, 222, 188, 0.72)');
        ctx.fillStyle = silkGrad;

        ctx.beginPath();
        ctx.moveTo(centerX + side * 6 * scale, archTopY + 2 * scale);
        ctx.quadraticCurveTo(anchorTopX + side * 12 * scale, archTopY + 28 * scale + breeze * 4 * scale, tieX, tieY);
        ctx.quadraticCurveTo(tieX + side * 8 * scale + breeze * 8 * scale, (tieY + hemY) * 0.5, hemX, hemY);
        ctx.lineTo(hemX - side * 24 * scale, hemY);
        ctx.quadraticCurveTo(tieX - side * 14 * scale + breeze * 5 * scale, (tieY + hemY) * 0.5, tieX - side * 10 * scale, tieY);
        ctx.quadraticCurveTo(anchorTopX - side * 8 * scale, archTopY + 38 * scale + breeze * 3 * scale, centerX + side * 2 * scale, archTopY + 8 * scale);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#d49b3b';
        ctx.beginPath();
        ctx.arc(tieX - side * 4 * scale, tieY, 3.5 * scale, 0, Math.PI * 2);
        ctx.fill();
    };
    drawSilkDrape(-1);
    drawSilkDrape(1);

    const drawFloralCluster = (fx: number, fy: number, radius: number, count: number) => {
        for (let g = 0; g < count; g += 1) {
            const ang = (g / count) * Math.PI * 2 + 0.3;
            const lx = fx + Math.cos(ang) * radius * 0.78;
            const ly = fy + Math.sin(ang) * radius * 0.58;
            ctx.fillStyle = g % 2 === 0 ? '#496b3b' : '#658852';
            ctx.beginPath();
            ctx.ellipse(lx, ly, 9 * scale, 4 * scale, ang, 0, Math.PI * 2);
            ctx.fill();
        }
        for (let b = 0; b < count; b += 1) {
            const ang = (b / count) * Math.PI * 2;
            const bx = fx + Math.cos(ang) * radius * 0.52;
            const by = fy + Math.sin(ang) * radius * 0.38;
            const r = (5.5 + (b % 3) * 1.6) * scale;
            const bGrad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, 1, bx, by, r);
            bGrad.addColorStop(0, '#ffffff');
            bGrad.addColorStop(0.65, b % 2 === 0 ? '#fff6ea' : '#f8d8ce');
            bGrad.addColorStop(1, '#d9a48a');
            ctx.fillStyle = bGrad;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    drawFloralCluster(centerX, archTopY + 3 * scale, 34 * scale, 11);
    drawFloralCluster(centerX - archW * 0.36, archTopY + 36 * scale, 25 * scale, 8);
    drawFloralCluster(centerX + archW * 0.36, archTopY + 36 * scale, 25 * scale, 8);
    drawFloralCluster(centerX - archW * 0.5, stageY - 12 * scale, 22 * scale, 7);
    drawFloralCluster(centerX + archW * 0.5, stageY - 12 * scale, 22 * scale, 7);

    const lanternPositions = [-142, -112, 112, 142];
    for (let idx = 0; idx < lanternPositions.length; idx += 1) {
        const lx = centerX + lanternPositions[idx] * scale;
        const ly = stageY + (idx % 2 === 0 ? 4 : -1) * scale;
        const flicker = 0.85 + Math.sin(t * 4.5 + idx * 1.7) * 0.15 + stage3Accept * 0.25;

        const glow = ctx.createRadialGradient(lx, ly - 8 * scale, 1, lx, ly - 8 * scale, 28 * scale);
        glow.addColorStop(0, `rgba(255, 236, 178, ${0.78 * flicker})`);
        glow.addColorStop(0.5, `rgba(255, 192, 108, ${0.28 * flicker})`);
        glow.addColorStop(1, 'rgba(255, 192, 108, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly - 8 * scale, 28 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#8f5e18';
        ctx.fillRect(lx - 5 * scale, ly - 15 * scale, 10 * scale, 14 * scale);
        ctx.fillStyle = '#fff5d6';
        ctx.fillRect(lx - 3.2 * scale, ly - 13 * scale, 6.4 * scale, 10 * scale);
        ctx.beginPath();
        ctx.moveTo(lx - 6.5 * scale, ly - 15 * scale);
        ctx.lineTo(lx, ly - 21 * scale);
        ctx.lineTo(lx + 6.5 * scale, ly - 15 * scale);
        ctx.closePath();
        ctx.fillStyle = '#6e4510';
        ctx.fill();
    }

    ctx.restore();
}

function createSkinGradient(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
): CanvasGradient {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, '#f8d2b4');
    grad.addColorStop(0.32, '#e2a67d');
    grad.addColorStop(0.75, '#c6835a');
    grad.addColorStop(1, '#9e603d');
    return grad;
}

/** Stylized couple: bouquet reveal, kneel, then the bride accepts. */
function drawCinematicCouple(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    groundY: number,
    scale: number,
    step1Reveal: number,
    step2Kneel: number,
    step3Accept: number,
    t: number,
): void {
    const breeze = Math.sin(t * 1.45);
    const microBreath = Math.sin(t * 2.1) * 1.2;
    const groomX = centerX - lerp(62, 54, step2Kneel) * scale;
    const brideX = centerX + lerp(62, 50, step3Accept) * scale;

    const shadowGrad = ctx.createRadialGradient(centerX, groundY + 3 * scale, 12, centerX, groundY + 3 * scale, 150 * scale);
    shadowGrad.addColorStop(0, 'rgba(32, 18, 8, 0.44)');
    shadowGrad.addColorStop(0.6, 'rgba(32, 16, 8, 0.18)');
    shadowGrad.addColorStop(1, 'rgba(32, 18, 8, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, groundY + 3 * scale, 148 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(groomX, groundY);
    ctx.scale(scale, scale);

    const kneelDrop = step2Kneel * 52;
    const torsoLean = lerp(0.01, 0.14, step2Kneel);

    if (step2Kneel < 0.45) {
        const legBackGrad = ctx.createLinearGradient(-16, -98, 4, 0);
        legBackGrad.addColorStop(0, '#e8dcc7');
        legBackGrad.addColorStop(1, '#bfa988');
        ctx.fillStyle = legBackGrad;
        ctx.beginPath();
        ctx.moveTo(-14, -98);
        ctx.quadraticCurveTo(-17, -50, -14, -4);
        ctx.lineTo(-2, -4);
        ctx.quadraticCurveTo(-1, -50, -2, -98);
        ctx.closePath();
        ctx.fill();

        const legFrontGrad = ctx.createLinearGradient(-4, -98, 16, 0);
        legFrontGrad.addColorStop(0, '#fff9ee');
        legFrontGrad.addColorStop(0.55, '#eadbc2');
        legFrontGrad.addColorStop(1, '#c7b08e');
        ctx.fillStyle = legFrontGrad;
        ctx.beginPath();
        ctx.moveTo(-2, -98);
        ctx.quadraticCurveTo(0, -50, 1, -4);
        ctx.lineTo(14, -4);
        ctx.quadraticCurveTo(15, -50, 13, -98);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#5c391e';
        ctx.beginPath();
        ctx.ellipse(9, -2, 11, 4.2, 0, 0, Math.PI * 2);
        ctx.ellipse(-6, -2, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const kneeLegGrad = ctx.createLinearGradient(-22, -52, 26, 0);
        kneeLegGrad.addColorStop(0, '#fff7e8');
        kneeLegGrad.addColorStop(0.6, '#e6d4b7');
        kneeLegGrad.addColorStop(1, '#bda480');
        ctx.fillStyle = kneeLegGrad;

        ctx.beginPath();
        ctx.moveTo(-14, -52);
        ctx.quadraticCurveTo(-24, -26, -24, -4);
        ctx.lineTo(-44, -2);
        ctx.quadraticCurveTo(-45, 3, -36, 3);
        ctx.lineTo(-13, 2);
        ctx.quadraticCurveTo(-8, -22, -1, -44);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.quadraticCurveTo(16, -54, 27, -45);
        ctx.quadraticCurveTo(28, -24, 24, -4);
        ctx.lineTo(11, -4);
        ctx.quadraticCurveTo(13, -24, 12, -35);
        ctx.lineTo(-4, -38);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#5c391e';
        ctx.beginPath();
        ctx.ellipse(20, -2, 11, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.save();
    ctx.translate(0, -96 + kneelDrop + microBreath * 0.4);
    ctx.rotate(torsoLean);

    if (step1Reveal < 0.55) {
        ctx.save();
        ctx.translate(-22, -26);
        ctx.rotate(-0.42);
        drawBloomingFlower(ctx, 0, 0, 0.72 * (1 - step1Reveal * 0.5), 0.9, t);
        ctx.restore();
    }

    const sherwaniGrad = ctx.createLinearGradient(-24, -76, 26, 22);
    sherwaniGrad.addColorStop(0, '#fffdf7');
    sherwaniGrad.addColorStop(0.28, '#f6ead4');
    sherwaniGrad.addColorStop(0.72, '#dfc69f');
    sherwaniGrad.addColorStop(1, '#b89668');
    ctx.fillStyle = sherwaniGrad;
    ctx.beginPath();
    ctx.moveTo(-19, -72);
    ctx.quadraticCurveTo(0, -78, 19, -71);
    ctx.quadraticCurveTo(24, -26, 23, 24);
    ctx.quadraticCurveTo(2, 29, -23, 23);
    ctx.quadraticCurveTo(-24, -26, -19, -72);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 236, 190, 0.92)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-19, -72);
    ctx.quadraticCurveTo(-24, -26, -23, 22);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(154, 118, 68, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, -68);
    ctx.lineTo(10, 22);
    ctx.moveTo(-6, -34);
    ctx.quadraticCurveTo(2, -26, 9, -29);
    ctx.stroke();

    for (let b = 0; b < 4; b += 1) {
        ctx.fillStyle = '#c89238';
        ctx.beginPath();
        ctx.arc(8.5, -54 + b * 14, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = '#efe0c4';
    ctx.beginPath();
    ctx.roundRect(-9, -79, 21, 9, 3);
    ctx.fill();
    ctx.strokeStyle = '#c89238';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const stoleGrad = ctx.createLinearGradient(6, -72, 26, 28);
    stoleGrad.addColorStop(0, 'rgba(236, 192, 114, 0.94)');
    stoleGrad.addColorStop(0.6, 'rgba(204, 152, 74, 0.88)');
    stoleGrad.addColorStop(1, 'rgba(168, 118, 48, 0.85)');
    ctx.fillStyle = stoleGrad;
    ctx.beginPath();
    ctx.moveTo(11, -72);
    ctx.quadraticCurveTo(24 + breeze * 4.5, -20, 20 + breeze * 7.5, 26);
    ctx.lineTo(11 + breeze * 6, 26);
    ctx.quadraticCurveTo(15 + breeze * 3, -20, 4, -70);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = createSkinGradient(ctx, -6, -90, 8, -76);
    ctx.beginPath();
    ctx.roundRect(-5, -90, 12, 14, 4);
    ctx.fill();

    ctx.save();
    ctx.translate(3, -101);
    ctx.rotate(lerp(-0.02, -0.25, step2Kneel));

    ctx.fillStyle = createSkinGradient(ctx, -13, -15, 14, 15);
    ctx.beginPath();
    ctx.moveTo(-11, -12);
    ctx.quadraticCurveTo(4, -17, 13, -8);
    ctx.quadraticCurveTo(15, -2, 13, 3);
    ctx.quadraticCurveTo(14, 9, 10, 14);
    ctx.quadraticCurveTo(2, 17, -8, 12);
    ctx.quadraticCurveTo(-14, 3, -11, -12);
    ctx.closePath();
    ctx.fill();

    const groomCheek = ctx.createRadialGradient(5, 3, 1, 5, 3, 7);
    groomCheek.addColorStop(0, 'rgba(218, 118, 92, 0.34)');
    groomCheek.addColorStop(1, 'rgba(218, 118, 92, 0)');
    ctx.fillStyle = groomCheek;
    ctx.beginPath();
    ctx.arc(5, 3, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2b1b12';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4.5, -5.5);
    ctx.quadraticCurveTo(8.5, -7, 11.5, -5.2);
    ctx.stroke();

    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.ellipse(8.2, -2.5, 2.7, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24160e';
    ctx.beginPath();
    ctx.arc(8.8, -2.5, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9.2, -2.9, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7d4431';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(7.5, 7.2);
    ctx.quadraticCurveTo(10.5, 8.6, 12.6, 6.6);
    ctx.stroke();

    const groomHairGrad = ctx.createLinearGradient(-15, -18, 12, 4);
    groomHairGrad.addColorStop(0, '#4d3624');
    groomHairGrad.addColorStop(0.35, '#23160f');
    groomHairGrad.addColorStop(1, '#140c08');
    ctx.fillStyle = groomHairGrad;
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.quadraticCurveTo(-16, -12, -3, -18);
    ctx.quadraticCurveTo(10, -19, 14, -10);
    ctx.quadraticCurveTo(7, -11, 2, -8);
    ctx.quadraticCurveTo(-4, -6, -5, 2);
    ctx.quadraticCurveTo(-8, 5, -12, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 218, 160, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.quadraticCurveTo(-15 + breeze * 1.5, -16, -9 + breeze * 2, -19);
    ctx.moveTo(-5, -16);
    ctx.quadraticCurveTo(-2 + breeze * 2, -20, 4 + breeze * 2.5, -18);
    ctx.stroke();

    ctx.restore();

    const armAngle = lerp(2.28, 0.14, step1Reveal) - step2Kneel * 0.46;
    const armOriginX = lerp(-4, 8, step1Reveal);
    ctx.save();
    ctx.translate(armOriginX, -60);
    ctx.rotate(armAngle);

    const sleeveGrad = ctx.createLinearGradient(0, -6, 42, 6);
    sleeveGrad.addColorStop(0, '#f4e6ce');
    sleeveGrad.addColorStop(1, '#d8be96');
    ctx.fillStyle = sleeveGrad;
    ctx.beginPath();
    ctx.roundRect(-2, -6, 42, 12, 6);
    ctx.fill();

    ctx.fillStyle = '#c89238';
    ctx.fillRect(35, -6, 4, 12);

    ctx.fillStyle = createSkinGradient(ctx, 39, -5, 50, 5);
    ctx.beginPath();
    ctx.ellipse(45, 0, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
    ctx.restore();

    ctx.save();
    ctx.translate(brideX, groundY);
    ctx.scale(scale, scale);

    const brideLean = lerp(-0.02, -0.14, step3Accept);
    ctx.rotate(brideLean);

    const lehengaGrad = ctx.createLinearGradient(-44, -108, 48, 0);
    lehengaGrad.addColorStop(0, '#fffdf8');
    lehengaGrad.addColorStop(0.32, '#f8ead5');
    lehengaGrad.addColorStop(0.72, '#e4c59e');
    lehengaGrad.addColorStop(1, '#c59c6e');
    ctx.fillStyle = lehengaGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -108);
    ctx.lineTo(15, -108);
    ctx.quadraticCurveTo(38 + breeze * 5.5, -50, 48 + breeze * 9, 0);
    ctx.quadraticCurveTo(0, 6, -42 + breeze * 4.5, 0);
    ctx.quadraticCurveTo(-28, -50, -15, -108);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(164, 122, 74, 0.28)';
    ctx.lineWidth = 1.4;
    for (let p = -2; p <= 2; p += 1) {
        ctx.beginPath();
        ctx.moveTo(p * 5, -106);
        ctx.quadraticCurveTo(p * 11 + breeze * 3, -52, p * 15 + breeze * 6, -2);
        ctx.stroke();
    }

    ctx.strokeStyle = '#c89238';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-40 + breeze * 4.5, -5);
    ctx.quadraticCurveTo(0, 1, 46 + breeze * 9, -5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 244, 212, 0.85)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-38 + breeze * 4.5, -9);
    ctx.quadraticCurveTo(0, -3, 44 + breeze * 9, -9);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = createSkinGradient(ctx, -13, -120, 13, -106);
    ctx.beginPath();
    ctx.roundRect(-13, -120, 26, 14, 3);
    ctx.fill();

    const choliGrad = ctx.createLinearGradient(-16, -154, 16, -116);
    choliGrad.addColorStop(0, '#fffaf0');
    choliGrad.addColorStop(0.5, '#eed3ad');
    choliGrad.addColorStop(1, '#cfa674');
    ctx.fillStyle = choliGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -154);
    ctx.quadraticCurveTo(0, -157, 15, -154);
    ctx.lineTo(17, -117);
    ctx.quadraticCurveTo(0, -114, -17, -117);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#d49b3b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -154);
    ctx.quadraticCurveTo(-2, -142, 8, -154);
    ctx.stroke();

    ctx.fillStyle = createSkinGradient(ctx, -6, -168, 7, -152);
    ctx.beginPath();
    ctx.roundRect(-5, -168, 10, 15, 4);
    ctx.fill();

    ctx.save();
    ctx.translate(-3, -179 + microBreath * 0.35);
    ctx.rotate(lerp(-0.02, -0.15, step2Kneel));

    ctx.fillStyle = createSkinGradient(ctx, -13, -14, 12, 14);
    ctx.beginPath();
    ctx.moveTo(10, -11);
    ctx.quadraticCurveTo(-3, -16, -12, -7);
    ctx.quadraticCurveTo(-14, -1, -12, 3);
    ctx.quadraticCurveTo(-12, 9, -8, 13);
    ctx.quadraticCurveTo(-1, 16, 8, 11);
    ctx.quadraticCurveTo(13, 2, 10, -11);
    ctx.closePath();
    ctx.fill();

    const brideCheek = ctx.createRadialGradient(-5, 3, 1, -5, 3, 6.5);
    brideCheek.addColorStop(0, 'rgba(226, 124, 102, 0.38)');
    brideCheek.addColorStop(1, 'rgba(226, 124, 102, 0)');
    ctx.fillStyle = brideCheek;
    ctx.beginPath();
    ctx.arc(-5, 3, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c89238';
    ctx.beginPath();
    ctx.arc(-10.5, -6.2, 1.1, 0, Math.PI * 2);
    ctx.fill();

    const browLift = step1Reveal * 1.1;
    ctx.strokeStyle = '#2b1b12';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -5.2 - browLift);
    ctx.quadraticCurveTo(-7.8, -6.8 - browLift, -10.8, -5 - browLift);
    ctx.stroke();

    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.ellipse(-7.6, -2.3, 2.6, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24160e';
    ctx.beginPath();
    ctx.arc(-8.2, -2.3, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8.6, -2.7, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9e473b';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-6.8, 6.8);
    ctx.quadraticCurveTo(-9.6, 8.7 + step3Accept * 0.8, -11.6, 6.4);
    ctx.stroke();

    ctx.fillStyle = '#e6b863';
    ctx.beginPath();
    ctx.arc(2.5, 4, 2.2, 0, Math.PI * 2);
    ctx.moveTo(0, 9);
    ctx.lineTo(5, 9);
    ctx.lineTo(2.5, 4.5);
    ctx.closePath();
    ctx.fill();

    const brideHairGrad = ctx.createLinearGradient(-12, -16, 18, 28);
    brideHairGrad.addColorStop(0, '#4a3220');
    brideHairGrad.addColorStop(0.35, '#21140d');
    brideHairGrad.addColorStop(1, '#120a06');
    ctx.fillStyle = brideHairGrad;
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.quadraticCurveTo(-4, -17, 9, -13);
    ctx.quadraticCurveTo(17, -6, 14, 7);
    ctx.quadraticCurveTo(22 + breeze * 4.5, 22, 16 + breeze * 7, 42);
    ctx.quadraticCurveTo(8 + breeze * 4, 24, 4, 10);
    ctx.quadraticCurveTo(3, -3, -3, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff9ee';
    ctx.beginPath();
    ctx.arc(13, -5, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 222, 168, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.quadraticCurveTo(-13 + breeze * 1.5, -5, -10 + breeze * 2, 2);
    ctx.moveTo(12, 4);
    ctx.quadraticCurveTo(22 + breeze * 6, 18, 25 + breeze * 9, 34);
    ctx.stroke();

    ctx.restore();

    const veilGrad = ctx.createLinearGradient(-4, -192, 82, -24);
    veilGrad.addColorStop(0, 'rgba(255, 252, 245, 0.78)');
    veilGrad.addColorStop(0.55, 'rgba(255, 238, 208, 0.44)');
    veilGrad.addColorStop(1, 'rgba(255, 224, 182, 0)');
    ctx.fillStyle = veilGrad;
    ctx.beginPath();
    ctx.moveTo(4, -190);
    ctx.quadraticCurveTo(48 + breeze * 11, -155, 80 + breeze * 15, -48);
    ctx.quadraticCurveTo(50 + breeze * 8, -22, 16, -28);
    ctx.quadraticCurveTo(24 + breeze * 5, -108, 4, -190);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(230, 186, 117, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -190);
    ctx.quadraticCurveTo(48 + breeze * 11, -155, 80 + breeze * 15, -48);
    ctx.stroke();

    const reachAngle = lerp(-0.22, 0.36, step3Accept);
    ctx.save();
    ctx.translate(-9, -144);
    ctx.rotate(reachAngle);

    ctx.fillStyle = '#eed3ad';
    ctx.beginPath();
    ctx.roundRect(-14, -5, 16, 10, 4);
    ctx.fill();

    ctx.fillStyle = createSkinGradient(ctx, -38, -4, -12, 4);
    ctx.beginPath();
    ctx.roundRect(-37, -4, 25, 8, 4);
    ctx.fill();

    ctx.strokeStyle = '#d49b3b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-32, -4);
    ctx.lineTo(-32, 4);
    ctx.moveTo(-29, -4);
    ctx.lineTo(-29, 4);
    ctx.stroke();

    ctx.fillStyle = createSkinGradient(ctx, -44, -4, -35, 4);
    ctx.beginPath();
    ctx.ellipse(-40, 0, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    if (step1Reveal > 0.35) {
        const bloomScale = clamp01((step1Reveal - 0.35) / 0.65);
        const groomStandHandX = groomX + 52 * scale;
        const groomStandHandY = groundY - 148 * scale;
        const groomKneelHandX = groomX + 54 * scale;
        const groomKneelHandY = groundY - 102 * scale;
        const groomOfferX = lerp(groomStandHandX, groomKneelHandX, step2Kneel);
        const groomOfferY = lerp(groomStandHandY, groomKneelHandY, step2Kneel);

        const brideHoldX = brideX - 28 * scale;
        const brideHoldY = groundY - 130 * scale;
        const flowerX = lerp(groomOfferX, brideHoldX, step3Accept);
        const flowerY = lerp(groomOfferY, brideHoldY, step3Accept);
        drawBloomingFlower(ctx, flowerX, flowerY, scale * (0.85 + bloomScale * 0.32), bloomScale, t);
    }
}

/**
 * Full-bleed golden-hour shore, wedding stage, and the four proposal stages.
 * `transitionStartTime` is null until the invitation opens.
 */
export function drawCoupleAndProposalScene(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timestamp: number,
    transitionStartTime: number | null,
    beachPlate: HTMLImageElement | null,
): void {
    const w = width;
    const h = height;
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
        return;
    }
    const safeTimestamp = Number.isFinite(timestamp) ? timestamp : performance.now();
    const t = safeTimestamp * 0.001;

    let step1Reveal = 0;
    let step2Kneel = 0;
    let step3Accept = 0;
    let step4Zoom = 0;

    if (transitionStartTime !== null) {
        const elapsed = Math.max(0, safeTimestamp - transitionStartTime);
        step1Reveal = easeInOutCubic(elapsed / STAGE_REVEAL_MS);
        step2Kneel = easeInOutCubic((elapsed - STAGE_KNEEL_START_MS) / STAGE_KNEEL_MS);
        step3Accept = easeInOutCubic((elapsed - STAGE_ACCEPT_START_MS) / STAGE_ACCEPT_MS);
        step4Zoom = easeInOutCubic((elapsed - STAGE_ZOOM_START_MS) / STAGE_ZOOM_MS);
    }

    ctx.setLineDash([]);
    ctx.clearRect(0, 0, w, h);

    const camScale = 1.02 + Math.sin(t * 0.28) * 0.01 + step4Zoom * 0.34;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.48);
    ctx.scale(camScale, camScale);
    ctx.translate(-w * 0.5, -h * 0.48);

    const drewBeach = drawImageCover(ctx, beachPlate, 0, 0, w, h, 0.52);
    if (!drewBeach) {
        const fallbackSky = ctx.createLinearGradient(0, 0, 0, h);
        fallbackSky.addColorStop(0, '#375066');
        fallbackSky.addColorStop(0.46, '#eeb57b');
        fallbackSky.addColorStop(1, '#7a5d42');
        ctx.fillStyle = fallbackSky;
        ctx.fillRect(0, 0, w, h);
    }

    const sunsetFlareStrength = 0.34 + step3Accept * 0.32 + step4Zoom * 0.34;
    const horizonSunX = w * 0.5;
    const horizonSunY = h * 0.41;
    const sunGlow = safeRadial(ctx, horizonSunX, horizonSunY, 12, horizonSunX, horizonSunY, Math.max(w, h) * 0.62);
    sunGlow.addColorStop(0, `rgba(255, 250, 234, ${Math.min(0.95, sunsetFlareStrength + 0.25)})`);
    sunGlow.addColorStop(0.28, `rgba(255, 206, 142, ${Math.min(0.75, sunsetFlareStrength)})`);
    sunGlow.addColorStop(0.65, 'rgba(228, 154, 88, 0.16)');
    sunGlow.addColorStop(1, 'rgba(228, 154, 88, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    for (let wIdx = 0; wIdx < 4; wIdx += 1) {
        const cycle = (t * 0.19 + wIdx / 4) % 1;
        const easeWave = 1 - Math.pow(1 - cycle, 1.65);
        const waveY = lerp(h * 0.54, h * 0.78, easeWave);
        const alpha = Math.sin(cycle * Math.PI) * 0.28;

        const waveGrad = ctx.createRadialGradient(
            w * 0.5 + Math.sin(t * 0.45 + wIdx) * (w * 0.1),
            waveY,
            10,
            w * 0.5,
            waveY,
            Math.max(12, w * 0.68),
        );
        waveGrad.addColorStop(0, `rgba(255, 244, 220, ${Math.max(0, alpha)})`);
        waveGrad.addColorStop(0.6, `rgba(255, 218, 172, ${Math.max(0, alpha * 0.45)})`);
        waveGrad.addColorStop(1, 'rgba(255, 218, 172, 0)');
        ctx.fillStyle = waveGrad;
        ctx.fillRect(0, waveY - 22, w, 44);
    }

    const coupleScale = Math.max(0.78, Math.min(1.22, Math.min(w, h) / 680));
    const shoreGroundY = transitionStartTime !== null ? h * 0.68 : h * 0.62;
    drawBeachfrontWeddingStage(ctx, w * 0.5, shoreGroundY, coupleScale, step3Accept, t);
    drawCinematicCouple(ctx, w * 0.5, shoreGroundY, coupleScale, step1Reveal, step2Kneel, step3Accept, t);

    const oatsCount = Math.ceil(w / 46);
    if (oatsCount > 1) {
        for (let i = 0; i < oatsCount; i += 1) {
            const edgeRatio = Math.abs((i / (oatsCount - 1)) * 2 - 1);
            if (edgeRatio < 0.35) {
                continue;
            }
            const baseX = (i / (oatsCount - 1)) * w;
            const bladeH = (42 + (i % 4) * 16) * edgeRatio;
            const sway = Math.sin(t * 1.35 + i * 0.7) * (10 * edgeRatio);

            ctx.save();
            ctx.strokeStyle = `rgba(46, 33, 18, ${0.22 + edgeRatio * 0.26})`;
            ctx.lineWidth = 3.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(baseX, h + 4);
            ctx.quadraticCurveTo(baseX + sway * 0.5, h - bladeH * 0.55, baseX + sway, h - bladeH);
            ctx.stroke();

            const plumeGrad = ctx.createRadialGradient(baseX + sway, h - bladeH, 1, baseX + sway, h - bladeH, 14);
            plumeGrad.addColorStop(0, `rgba(214, 172, 108, ${0.42 * edgeRatio})`);
            plumeGrad.addColorStop(1, 'rgba(214, 172, 108, 0)');
            ctx.fillStyle = plumeGrad;
            ctx.beginPath();
            ctx.ellipse(baseX + sway, h - bladeH, 7, 15, sway * 0.02, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    if (step4Zoom > 0.01) {
        ctx.fillStyle = `rgba(255, 248, 232, ${step4Zoom * 0.92})`;
        ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
}

function resizeSceneCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): { width: number; height: number } {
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
 * Scene canvas plus the ring-button canvas. Skips the loop when
 * prefers-reduced-motion matches and paints one idle frame instead.
 */
export function useProposalIntroCanvas(opening: boolean) {
    const sceneCanvasRef = useRef<HTMLCanvasElement>(null);
    const ringCanvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const sceneCanvas = sceneCanvasRef.current;
        const ringCanvas = ringCanvasRef.current;
        if (!sceneCanvas) {
            return;
        }
        const oceanCtx = sceneCanvas.getContext('2d');
        if (!oceanCtx) {
            return;
        }
        const ringCtx = ringCanvas?.getContext('2d') ?? null;
        if (ringCanvas && (ringCanvas.width !== 136 || ringCanvas.height !== 136)) {
            ringCanvas.width = 136;
            ringCanvas.height = 136;
        }

        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        let reduced = media.matches;
        let alive = true;
        let raf = 0;
        let width = 1;
        let height = 1;
        let transitionStartTime: number | null = opening && !reduced ? window.performance.now() : null;
        const plate = loadBeachPlate();

        const paint = (timestamp: number) => {
            const safeTimestamp = Number.isFinite(timestamp) ? timestamp : window.performance.now();
            if (ringCtx && ringCanvas && ringCanvas.width > 0 && ringCanvas.height > 0) {
                drawGoldRingButton(ringCtx, ringCanvas.width, ringCanvas.height, reduced ? 0 : safeTimestamp * 0.001);
            }
            drawCoupleAndProposalScene(oceanCtx, width, height, safeTimestamp, reduced ? null : transitionStartTime, plate);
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

        const resize = () => {
            const next = resizeSceneCanvas(sceneCanvas, oceanCtx);
            width = next.width;
            height = next.height;
            if (reduced && alive) {
                paint(window.performance.now());
            }
        };

        const onMotion = (event: MediaQueryListEvent) => {
            reduced = event.matches;
            if (reduced) {
                window.cancelAnimationFrame(raf);
                raf = 0;
                paint(window.performance.now());
                return;
            }
            if (opening && transitionStartTime === null) {
                transitionStartTime = window.performance.now();
            }
            if (alive && raf === 0) {
                raf = window.requestAnimationFrame(frame);
            }
        };

        const onPlate = () => {
            if (alive && reduced) {
                paint(window.performance.now());
            }
        };

        resize();
        const host = sceneCanvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => resize()) : null;
        observer?.observe(host as Element);
        window.addEventListener('resize', resize);
        if (typeof media.addEventListener === 'function') {
            media.addEventListener('change', onMotion);
        }
        plate.addEventListener('load', onPlate);
        plate.addEventListener('error', onPlate);

        if (reduced) {
            paint(0);
        } else {
            raf = window.requestAnimationFrame(frame);
        }

        return () => {
            alive = false;
            window.cancelAnimationFrame(raf);
            observer?.disconnect();
            window.removeEventListener('resize', resize);
            if (typeof media.removeEventListener === 'function') {
                media.removeEventListener('change', onMotion);
            }
            plate.removeEventListener('load', onPlate);
            plate.removeEventListener('error', onPlate);
        };
    }, [opening]);

    return { sceneCanvasRef, ringCanvasRef };
}
