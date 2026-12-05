import { H, W, lerp, offscreen, rng } from '../engine/gfx.js';
import { P } from '../engine/palette.js';

const SUN_X = 216;
const HORIZON = 101;
const EYE_HEIGHT = 106;
const CURB = 113;
const WALL = 206;

// World coordinates are relative to the camera. Every parallel curb, sill and
// cornice meets at the same point on the horizon.
function project(x, height, depth) {
    return [SUN_X + x / depth, HORIZON + (EYE_HEIGHT - height) / depth];
}

function wallStrip(g, x, near, far, bottom, top, color) {
    const [a, roofA] = project(x, top, near);
    const [b, roofB] = project(x, top, far);
    const [, baseA] = project(x, bottom, near);
    const [, baseB] = project(x, bottom, far);
    for (let col = Math.max(0, Math.ceil(Math.min(a, b))); col <= Math.min(W - 1, Math.floor(Math.max(a, b))); col++) {
        const fraction = (col - a) / (b - a);
        const y = Math.round(lerp(roofA, roofB, fraction));
        g.rect(col, y, 1, Math.round(lerp(baseA, baseB, fraction)) - y + 1, color);
    }
}

function drawBlock(g, side, near, far, height, random) {
    const x = side * WALL;
    const distant = near > 3;
    const masonry = distant ? P.dusk : side < 0 ? P.ink3 : P.ink2;
    const trim = distant ? P.slate : P.dusk;
    wallStrip(g, x, near, far, 0, height, masonry);
    wallStrip(g, x, near, far, height - 4, height, trim);
    wallStrip(g, x, near, far, 0, 5, P.ink1);
    wallStrip(g, x, near, far, 57, 60, trim);
    const bays = Math.max(2, Math.round((far - near) * 4));
    for (let i = 0; i < bays; i++) {
        const start = lerp(near, far, (i + 0.16) / bays);
        const end = lerp(near, far, (i + 0.81) / bays);
        // Recessed shopfronts at street level, sash windows on the floors above.
        wallStrip(g, x, start, end, 7, 52, P.ink1);
        wallStrip(g, x, start, end, 44, 47, trim);
        for (let sill = 75; sill + 18 < height; sill += 36) {
            const glass = random() < 0.18 ? P.paperDim : P.ink2;
            wallStrip(g, x, start, end, sill, sill + 19, glass);
            wallStrip(g, x, start, end, sill + 11, sill + 12, masonry);
            wallStrip(g, x, start, end, sill - 2, sill, trim);
        }
    }
    const [edge, roof] = project(x, height, far);
    const [, foot] = project(x, 0, far);
    g.line(edge, roof, edge, foot, trim);
}

function lamppost(g, side, depth) {
    const [x, foot] = project(side * (CURB + 8), 0, depth);
    const [, top] = project(0, 91, depth);
    const unit = 1 / depth;
    g.rect(x - unit, top, Math.max(1, 2 * unit), foot - top, P.ink1);
    g.rect(x - 3 * unit, foot - 4 * unit, 6 * unit, 4 * unit, P.ink1);
    g.rect(x - 4 * unit, top - 8 * unit, Math.max(1, 8 * unit), Math.max(1, 8 * unit), P.ink1);
    g.rect(x - 2 * unit, top - 7 * unit, Math.max(1, 4 * unit), Math.max(1, 5 * unit), P.amber3);
    g.line(x - 5 * unit, top - 9 * unit, x + 4 * unit, top - 9 * unit, P.ink0);
}

function buildAvenue(g) {
    const random = rng(411);
    g.gradient(0, 0, W, HORIZON + 1, [P.ink3, P.dusk, P.red1, P.red2, P.amber2, P.amber3], 10);
    g.glow(SUN_X, HORIZON - 10, 49, P.amber4, 0.09, 4);
    g.disc(SUN_X, HORIZON - 10, 15, P.amber4);
    g.dither(SUN_X - 44, HORIZON - 13, 74, 2, P.amber3, 5);
    for (let x = 0; x < W; ) {
        const width = 3 + Math.floor(random() * 9);
        const height = 2 + Math.floor(random() * 7);
        g.rect(x, HORIZON - height, width, height, P.wood2);
        x += width;
    }
    g.rect(0, HORIZON, W, H - HORIZON, P.ink2);
    for (let y = HORIZON + 1; y < H; y++) {
        const scale = (y - HORIZON) / EYE_HEIGHT;
        const left = Math.round(SUN_X - CURB * scale);
        const right = Math.round(SUN_X + CURB * scale);
        g.rect(0, y, left, 1, P.ink3);
        g.rect(right, y, W - right, 1, P.ink3);
        g.alpha(0.34, ()=>{
            g.rect(0, y, left, 1, P.slate);
            g.rect(right, y, W - right, 1, P.slate);
        });
        // Broken amber slivers follow the sun across the wet asphalt.
        const spread = 4 + 44 * scale;
        const gleam = SUN_X + (random() - 0.5) * spread - spread / 4;
        g.alpha(0.5 - scale * 0.22, ()=>g.rect(gleam, y, 2 + random() * spread / 2, 1, P.amber3));
    }
    for (const side of [-1, 1]) {
        for (const z of [1.05, 1.35, 1.8, 2.5, 3.5, 5.2, 8]) {
            g.line(...project(side * CURB, 0, z), ...project(side * WALL, 0, z), P.ink2);
        }
        g.line(...project(side * CURB, 0, 0.88), SUN_X, HORIZON, P.paperDim);
        const blocks = [0.79, 1.32, 2.05, 2.85, 4.2, 5.9, 8.4, 12, 18];
        for (let i = blocks.length - 2; i >= 0; i--) {
            drawBlock(g, side, blocks[i], blocks[i + 1] - 0.045, 154 + Math.floor(random() * 83), random);
        }
        // Folding shop awnings break up the row of dark brick fronts.
        for (const depth of [1.48, 2.96]) {
            wallStrip(g, side * (WALL - 8), depth, depth + 0.42, 51, 58, P.green1);
            wallStrip(g, side * (WALL - 8), depth, depth + 0.42, 51, 52, P.paperDim);
        }
        for (const [depth, offset] of [[1.02, 22], [1.55, 40], [2.3, 27], [3.75, 18]]) {
            const [x, y] = project(side * (CURB + offset), 0, depth);
            const width = 21 / depth;
            g.rect(x - width / 2, y, width, 2, P.ink2);
            g.rect(x - width / 2 + 2, y + 1, width * 0.55, 1, P.slate);
        }
        for (const depth of [9, 5.3, 3.1, 1.7, 0.94]) lamppost(g, side, depth);
    }
}

function backFacingWalker(g, phase) {
    const stride = Math.sin(phase);
    const lift = Math.round(Math.abs(stride));
    for (const side of [-1, 1]) {
        const heel = Math.round(Math.max(0, side * stride) * 3);
        g.rect(8 + side * 2, 23 - heel, 2, 6, P.ink0);
        g.rect(8 + side * 2, 28 - heel, 3, 1, P.ink0);
    }
    g.rect(6, 7 - lift, 6, 5, P.ink1);
    g.rect(4, 12 - lift, 10, 12, P.ink1);
    g.rect(3, 21 - lift, 12, 3, P.ink1);
    g.line(5, 12 - lift, 8, 14 - lift, P.ink3);
    g.line(8, 14 - lift, 12, 12 - lift, P.dusk);
    g.rect(12, 12 - lift, 2, 1, P.paperDim);
    g.line(9, 19 - lift, 8, 23 - lift, P.ink0);
    for (const side of [-1, 1]) {
        const wrist = 19 - lift + Math.round(side * stride * 2);
        g.rect(8 + side * 5, 13 - lift, 2, wrist - 12 + lift, P.ink1);
        g.px(9 + side * 5, wrist, P.paperDim);
    }
    g.rect(5, 3 - lift, 8, 4, P.ink0);
    g.rect(5, 5 - lift, 8, 1, P.red1);
    g.rect(3, 7 - lift, 12, 1, P.ink0);
    g.rect(10, 3 - lift, 3, 1, P.amber3);
    g.rect(12, 7 - lift, 3, 1, P.amber4);
}

export class DawnAvenue {
    backdrop = offscreen(W, H, buildAvenue);
    strides = Array.from({ length: 12 }, (_, i)=>
        offscreen(18, 30, g=>backFacingWalker(g, i * Math.PI / 6)));

    draw(g, t) {
        g.sprite(this.backdrop, 0, 0);
        for (const [i, y] of [119, 135, 158, 177, 195].entries()) {
            const drift = Math.sin(t * 1.3 + i);
            g.alpha(0.3 + 0.12 * drift, ()=>g.rect(SUN_X - i * 3 + drift * 2, y, 4 + i * 2, 1, P.amber4));
        }
        const depth = 1.08 + t * 0.18;
        const [x, y] = project(-156, 0, depth);
        const scale = 1.35 / depth;
        if (scale < 0.11) return;
        const sprite = this.strides[Math.floor(t * 11) % this.strides.length];
        g.alpha(0.5, ()=>g.line(x, y, x - 11 * scale, y + 5 * scale, P.ink0));
        g.sprite(sprite, x - 9 * scale, y - 29 * scale, false, scale);
    }
}
