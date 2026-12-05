import { Gfx, H, W, clamp, ease, lerp, offscreen, rng } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawChip, drawPerson } from './art.js';
import { Office, Rain, Street, drawWalker } from './backdrops.js';
import { DawnAvenue } from './dawn-avenue.js';
import { money } from './game-catalog.js';

const CENTER = W / 2;
const PAGE = { x: 130, y: 38, w: 124, h: 103 };
const DOOR = { x: 258, y: 46, w: 59, h: 82 };
const DUST = [P.red3, P.amber2, P.amber3, P.amber4];
const centered = { align: 'center' };
export const progress = (t, start, end) => clamp((t - start) / (end - start), 0, 1);
const STREET_EXIT_END = 1.55;
const CELEBRATION_START = STREET_EXIT_END + 3;
export const WIN_STREET = {
    rainEnd: 2.18,
    dawn: 3.6,
    jumps: [[CELEBRATION_START, CELEBRATION_START + 0.44], [CELEBRATION_START + 0.58, CELEBRATION_START + 1.02]],
    walkAway: CELEBRATION_START + 1.24,
    duration: CELEBRATION_START + 3.44
};
const PUDDLES = [[57, 187, 39], [181, 200, 57], [291, 181, 46]];

function drawPuddles(g, t, morning) {
    for (const [i, [x, y, width]] of PUDDLES.entries()) {
        g.rect(x + 3, y, width - 6, 1, P.ink2);
        g.rect(x, y + 1, width, 3, P.ink2);
        g.rect(x + 5, y + 4, width - 10, 1, P.ink2);
        const gleam = Math.round(Math.sin(t * 1.8 + i) * 2);
        g.alpha(0.3 + morning * 0.38, ()=>{
            g.rect(x + 7 + gleam, y + 1, width * 0.48, 1, P.amber3);
            g.rect(x + 4, y + 3, width * 0.3, 1, P.fog);
        });
    }
}

function drawWinner(g, t) {
    const exit = progress(t, 0.36, STREET_EXIT_END);
    const stroll = Math.max(0, t - WIN_STREET.walkAway);
    const x = 194 + exit * 45 + stroll * 18;
    if (x >= W + 12) return;

    let arc = 0;
    let crouch = 0;
    for (const [start, end] of WIN_STREET.jumps) {
        const jump = progress(t, start, end);
        arc += 4 * jump * (1 - jump);
        crouch += 2 * Math.sin(Math.PI * progress(t, start - 0.12, start));
    }
    const airborne = arc > 0;
    const ground = lerp(160, 169, exit);
    const recovery = 2 * Math.sin(Math.PI * progress(t, WIN_STREET.jumps.at(-1)[1], WIN_STREET.walkAway));
    const y = ground + crouch + recovery - 15 * arc;
    const walk = exit > 0 && exit < 1 ? (t - 0.36) * 9 : stroll > 0 ? stroll * 5.7 : undefined;
    g.alpha(progress(t, 0.16, 0.46), ()=>{
        g.alpha(0.42 - arc * 0.22, ()=>g.rect(x - 6, ground, 12, 1, P.ink0));
        drawPerson(g, x, y, {
            facing: 1, t, walk, arm: airborne ? 'cheer' : undefined,
            hat: true, smoke: true, rim: P.amber4, body: P.ink1
        });
        if (airborne) g.text('!', x, y - 44, P.amber4, { ...centered, scale: 2, outline: P.ink0 });
    });
}

function wood(g) {
    g.rect(0, 0, W, H, P.wood0);
    for (let y = 4; y < H; y += 9) {
        g.rect(0, y, W, 1, P.wood1);
        g.dither(y % 18 ? 0 : 56, y + 2, 328, 3, P.wood2, 4);
    }
    g.dither(0, 0, W, 27, P.ink0, 8);
    g.dither(0, 171, W, 45, P.ink0, 8);
}

function note(g, run, paid, x, y) {
    const { w, h } = PAGE;
    g.rect(x + 3, y + 4, w, h, P.ink0);
    g.rect(x, y, w, h, P.paper);
    g.rect(x, y, w, 2, P.bone);
    g.frame(x + 3, y + 3, w - 6, h - 6, P.paperDim);
    g.text('PROMISSORY NOTE', x + w / 2, y + 11, P.red1, centered);
    g.text('THE SYNDICATE · 4TH ST.', x + w / 2, y + 23, P.wood2, { ...centered, size: 'sm' });
    for (let row = 37; row < h - 7; row += 10) g.rect(x + 10, y + row, w - 20, 1, P.paperDim);
    g.text(paid ? 'Balance' : 'Balance due', x + 13, y + 41, P.wood2);
    g.text(money(run.debt), x + w - 11, y + 41, paid ? P.green2 : P.red2, { align: 'right' });
    g.text('X ______________', x + 14, y + 66, P.wood2);
}

function stamp(g, t, x, y) {
    if (t < 0.52) {
        const drop = ease.outCubic(progress(t, 0.1, 0.52));
        const sy = y - 70 * (1 - drop);
        g.alpha(0.18 + drop * 0.28, ()=>g.rect(x - 39, y, 78, 13, P.ink0));
        g.rect(x - 41, sy, 82, 9, P.ink0);
        g.rect(x - 36, sy - 4, 72, 5, P.red1);
        g.rect(x - 12, sy - 24, 24, 21, P.wood1);
        g.disc(x, sy - 25, 11, P.wood1);
        g.rect(x - 7, sy - 28, 2, 13, P.wood2);
        return;
    }
    g.frame(x - 43, y - 3, 86, 14, P.red2);
    g.text('PAID IN FULL', x, y, P.red2, centered);
    const hit = 1 - progress(t, 0.52, 0.74);
    g.alpha(hit * 0.5, ()=>g.frame(x - 46, y - 6, 92, 20, P.amber4));
}

function drawCandle(g, x, y, t, level = 1) {
    const h = Math.round(13 + level * 8);
    g.rect(x - 8, y + 5, 16, 3, P.ink0);
    g.rect(x - 4, y - h + 5, 8, h, P.paperDim);
    g.rect(x - 3, y - h + 5, 5, h - 1, P.paper);
    g.px(x, y - h + 4, P.wood0);
    const sway = Math.round(Math.sin(t * 19));
    g.glow(x, y - h, 17, P.amber2, 0.12, 3);
    g.disc(x, y - h, 3, P.amber2);
    g.rect(x + sway, y - h - 5, 2, 6, P.amber4);
}

function hallBackdrop() {
    return offscreen(W + 52, H, g=>{
        g.gradient(0, 0, W + 52, 170, [P.ink0, P.red0, P.wood0], 7);
        for (let x = 16; x < W + 52; x += 24) {
            g.rect(x, 30, 2, 136, P.ink1);
            for (let y = 42; y < 114; y += 18) g.dither(x + 6, y, 8, 5, P.red1, 8);
        }
        g.rect(0, 117, W + 52, 3, P.wood2);
        g.rect(0, 120, W + 52, 36, P.wood1);
        g.rect(0, 156, W + 52, H - 156, P.ink1);
        g.rect(0, 178, W + 52, 20, P.red0);
        g.rect(0, 178, W + 52, 1, P.amber1);
        for (let x = 14; x < W + 52; x += 15) g.dither(x, 185, 6, 6, P.red2, 4);
    });
}

function stairsBackdrop() {
    return offscreen(W, H, g=>{
        g.gradient(0, 0, W, H, [P.ink0, P.ink1, P.red0, P.wood0]);
        for (let y = 16; y < 204; y += 9) {
            g.rect(0, y, W, 1, P.ink2);
            for (let x = y % 2 ? 0 : 12; x < W; x += 24) g.rect(x, y + 1, 1, 8, P.ink2);
        }
        g.dither(0, 16, W, 175, P.ink0, 9);
        g.rect(0, 174, W, 42, P.ink1);
        for (let i = 0; i < 8; i++) {
            const x = 94 + i * 22;
            const y = 173 - i * 6;
            g.rect(x, y, W - x, 6, P.ink2);
            g.rect(x, y, W - x, 1, P.dusk);
        }
        g.line(85, 143, 256, 90, P.wood2);
        g.line(85, 144, 256, 91, P.wood0);
        for (let i = 0; i < 5; i++) g.rect(94 + i * 37, 141 - i * 11, 2, 25, P.wood0);
        g.frame(DOOR.x - 4, DOOR.y - 4, DOOR.w + 8, DOOR.h + 7, P.fog);
        g.frame(DOOR.x - 3, DOOR.y - 3, DOOR.w + 6, DOOR.h + 5, P.wood0);
    });
}

function chain(g, t, win) {
    const stretch = ease.outCubic(progress(t, 0.72, 1.15));
    const fall = progress(t, 0.95, 1.85);
    const bounce = fall > 0.82 ? Math.sin((fall - 0.82) / 0.18 * Math.PI) * 8 : 0;
    const startX = DOOR.x - 6;
    for (let i = 0; i < 18; i++) {
        const droop = Math.sin(i / 17 * Math.PI);
        const x = startX + i * 4 + (win ? fall * (i - 9) * 2.5 : stretch * 3);
        const y = 86 + droop * (win ? 9 + fall * 5 : 12 * (1 - stretch)) + (win ? fall ** 2 * 65 - bounce : 0);
        g.frame(x, y, i % 2 ? 4 : 6, 4, P.ink0);
        g.frame(x, y - 1, i % 2 ? 4 : 6, 4, i % 2 ? P.fog : P.pale);
    }
    const lockX = DOOR.x + (win ? 36 - fall * 3 : 33 + stretch * 3);
    const lockY = 88 + (win ? fall ** 2 * 69 - bounce : (1 - stretch) * 11);
    g.frame(lockX - 3, lockY - 6, 7, 8, P.amber2);
    g.rect(lockX - 5, lockY, 11, 9, P.amber1);
    g.rect(lockX - 4, lockY + 1, 9, 7, P.amber3);
    g.px(lockX, lockY + 4, P.ink0);
    g.px(lockX, lockY + 5, P.ink0);
}

export class EpilogueArt {
    constructor(run, win) {
        this.run = run;
        this.win = win;
        this.night = new Street(false, { weather: false });
        this.dawn = new Street(true);
        this.avenue = win ? new DawnAvenue() : null;
        this.rain = new Rain(170, 162, 214);
        this.office = win ? new Office(false) : null;
        this.officeView = win ? offscreen(W, H, ()=>{}) : null;
        this.officeGfx = win ? new Gfx(this.officeView.getContext('2d')) : null;
        this.hall = win ? null : hallBackdrop();
        this.steps = stairsBackdrop();
        this.desk = offscreen(W, H, wood);
        this.burningPage = win ? offscreen(W, H, g=>{
            note(g, run, true, PAGE.x, PAGE.y);
            stamp(g, 1, CENTER, PAGE.y + 78);
        }) : null;
        const random = rng(204);
        this.embers = Array.from({ length: 75 }, ()=>({
            start: 0.74 + random() * 3,
            row: random() * PAGE.h,
            speed: 15 + random() * 38,
            drift: (random() - 0.4) * 25,
            life: 0.5 + random() * 1.1,
            phase: random() * 6.28,
            color: DUST[Math.floor(random() * DUST.length)]
        }));
    }
    update(shot, dt) {
        if (shot === 'office') this.office.update(dt);
        if (shot === 'street') this.rain.update(dt);
    }
    drawOffice(g, t) {
        const view = this.officeGfx;
        this.office.draw(view, t);
        view.rect(166, 146, 54, 17, P.ink0);
        view.rect(169, 145, 49, 15, P.red1);
        view.rect(173, 148, 41, 1, P.amber2);
        view.text('LEDGER', CENTER, 150, P.amber3, { ...centered, size: 'sm' });
        const zoom = ease.inOut(progress(t, 0.17, 1.8));
        const w = Math.round(lerp(W, 216, zoom));
        const h = Math.round(w * H / W);
        g.ctx.drawImage(this.officeView, Math.round((W - w) / 2), Math.round((H - h) * zoom), w, h, 0, 0, W, H);
    }
    drawRelease(g, t) {
        g.sprite(this.desk, 0, 0);
        g.glow(CENTER, 86, 72, P.amber2, 0.1, 3);
        const slide = ease.inOut(progress(t, 1.66, 2.65));
        const y = PAGE.y - 9 + slide * 21;
        g.rect(68, 31, 246, 101, P.ink0);
        g.rect(71, 28, 242, 99, P.red1);
        g.rect(76, 32, 230, 91, P.paperDim);
        g.rect(78, 32, 226, 89, P.paper);
        g.rect(CENTER - 1, 32, 3, 89, P.wood2);
        for (let row = 50; row < 116; row += 9) g.rect(85, row, 212, 1, P.paperDim);
        note(g, this.run, true, PAGE.x, y);
        stamp(g, t, CENTER, y + 78);
        if (slide > 0 && slide < 1) {
            g.rect(223, y - 17, 11, 24, P.ink2);
            g.rect(224, y + 3, 9, 6, P.paperDim);
            g.rect(225, y + 8, 6, 2, P.paper);
        }
    }
    burnEdge(t, row) {
        const burn = ease.inOut(progress(t, 0.72, 3.65));
        const curl = (Math.sin(row * 0.18 + t * 9) + Math.sin(row * 0.07)) * 5 * progress(t, 0.72, 1.2);
        return clamp(PAGE.w + 3 - burn * (PAGE.w + 19) + curl, 0, PAGE.w + 3);
    }
    drawBurn(g, t) {
        g.sprite(this.desk, 0, 0);
        drawCandle(g, 267 - 15 * ease.outCubic(progress(t, 0, 0.72)), 117, t, 0.18);
        const light = (1 - progress(t, 2.9, 4.1)) * progress(t, 0.55, 1.2);
        g.glow(PAGE.x + this.burnEdge(t, 60), 91, 55, P.red3, light * 0.11, 3);
        for (let row = 0; row < PAGE.h + 4; row += 3) {
            const width = Math.round(this.burnEdge(t, row));
            if (!width) continue;
            const y = PAGE.y + row;
            const h = Math.min(3, PAGE.h + 4 - row);
            g.ctx.drawImage(this.burningPage, PAGE.x, y, width, h, PAGE.x, y, width, h);
            if (width < PAGE.w && t > 0.72) {
                g.rect(PAGE.x + width - 2, y, 2, h, P.wood0);
                g.rect(PAGE.x + width, y, 1, h, row % 2 ? P.amber3 : P.red3);
            }
        }
        const flame = progress(t, 0.82, 1.28) * (1 - progress(t, 3.12, 3.65));
        for (let i = 0; i < 5 && flame > 0; i++) {
            const row = 16 + i * 17 + Math.sin(t * 6 + i) * 4;
            const edge = this.burnEdge(t, row);
            if (edge <= 1 || edge >= PAGE.w) continue;
            const h = Math.round((10 + Math.sin(t * 21 + i * 2) * 4) * flame);
            for (let rise = 0; rise < h; rise++) {
                const x = PAGE.x + edge + rise * 0.44 + Math.sin(t * 18 + rise * 0.52 + i) * 2;
                const width = Math.max(1, Math.round(6 * (1 - rise / h) * flame));
                g.rect(x - 2, PAGE.y + row - rise, width, 1, rise < h * 0.55 ? P.amber3 : P.red3);
                if (rise < h * 0.32) g.px(x, PAGE.y + row - rise, P.amber4);
            }
        }
        for (const ember of this.embers) {
            const age = t - ember.start;
            if (age < 0 || age >= ember.life) continue;
            const x = PAGE.x + this.burnEdge(ember.start, ember.row) + age * ember.drift + Math.sin(ember.phase + age * 6) * 3;
            const y = PAGE.y + ember.row - ember.speed * age;
            g.alpha(1 - age / ember.life, ()=>{
                g.px(x, y, ember.color);
                if (age < 0.22) g.px(x - 1, y + 1, P.amber2);
                if (ember.speed < 26) g.dither(x - 4, y - 6, 8, 6, P.fog, 3);
            });
        }
    }
    drawHeirloom(g, t, heirloom) {
        g.sprite(this.desk, 0, 0);
        const x = Math.round(lerp(42, 157, ease.outCubic(progress(t, 0.15, 0.82))));
        const y = 108 - Math.round(Math.sin(progress(t, 0.2, 1.4) * Math.PI) * 6);
        g.glow(CENTER, 104, 63, P.amber2, 0.1, 3);
        if (heirloom === 'keys') {
            g.rect(143, 43, 99, 130, P.ink2);
            g.dither(143, 43, 99, 130, P.ink3, 6);
            g.line(156, 78, 229, 92, P.fog);
            g.line(156, 79, 229, 93, P.ink0);
        }
        g.rect(x - 80, y, 96, 20, P.ink2);
        g.rect(x - 30, y - 1, 42, 23, P.ink3);
        g.rect(x - 26, y + 1, 35, 1, P.dusk);
        g.rect(x - 20, y + 16, 2, 2, P.wood2);
        g.rect(x - 13, y + 16, 2, 2, P.wood2);
        g.rect(x + 7, y + 2, 35, 16, P.paperDim);
        g.rect(x + 10, y + 2, 28, 2, P.paper);
        for (let i = 0; i < 4; i++) g.rect(x + 36, y + i * 4 + 1, 9 - i, 3, P.paperDim);
        if (heirloom === 'watch') g.rect(x + 15, y + 3, 5, 14, P.paper);
        if (heirloom === 'ring') g.rect(x + 34, y + 6, 2, 3, P.paper);
    }
    drawBust(g, t) {
        g.sprite(this.desk, 0, 0);
        g.glow(CENTER, 78, 91, P.green3, 0.12, 3);
        g.rect(72, 45, 240, 109, P.ink0);
        g.panel(76, 41, 232, 106, P.green0, P.wood2, P.amber2);
        for (let i = 0; i < 5; i++) {
            const x = 90 + i * 42;
            g.rect(x, 58, 36, 68, P.ink1);
            g.frame(x, 58, 36, 68, P.green2);
            g.dither(x + 4, 63, 28, 57, P.ink0, 8);
        }
        const fall = ease.inOut(progress(t, 0.14, 1.14));
        if (fall < 1) drawChip(g, lerp(234, 326, fall), 96 + Math.sin(fall * Math.PI) * 13, 25, 9);
        g.rect(72, 145, 240, 5, P.wood2);
    }
    drawMissed(g, t) {
        g.sprite(this.desk, 0, 0);
        g.glow(102, 83, 65, P.amber3, 0.1, 3);
        g.disc(102, 83, 44, P.ink0);
        g.disc(102, 81, 42, P.wood2);
        g.disc(102, 81, 38, P.paperDim);
        g.disc(102, 81, 36, P.paper);
        for (let i = 0; i < 12; i++) {
            const a = i / 12 * Math.PI * 2;
            g.disc(102 + Math.sin(a) * 31, 81 - Math.cos(a) * 31, i % 3 ? 1 : 2, P.wood2);
        }
        const minute = lerp(5.61, Math.PI * 2, ease.outCubic(progress(t, 0.18, 0.95)));
        g.line(102, 81, 102 + Math.sin(minute) * 28, 81 - Math.cos(minute) * 28, P.ink0);
        g.line(102, 81, 102, 101, P.red1);
        g.disc(102, 81, 2, P.red2);
        const slide = progress(t, 1.21, 2.38);
        const cash = Math.round(lerp(233, 278, ease.inOut(slide)));
        const hand = progress(t, 0.97, 1.25) * (1 - progress(t, 2.15, 2.57));
        if (hand > 0) {
            const wrist = 96 - 21 * hand;
            g.rect(cash + 9, wrist - 62, 21, 64, P.ink2);
            g.rect(cash + 10, wrist - 5, 19, 4, P.paperDim);
            g.rect(cash + 12, wrist - 1, 15, 11, P.paper);
            for (let i = 0; i < 4; i++) g.rect(cash + 13 + i * 4, wrist + 9, 2, 7 - i, P.paperDim);
        }
        g.rect(cash - 4, 93, 72, 32, P.ink0);
        g.rect(cash, 89, 66, 31, P.green3);
        g.frame(cash + 3, 93, 60, 23, P.green1);
        g.text(money(this.run.cash), cash + 33, 100, P.green0, centered);
        g.text(`${money(Math.max(0, this.run.vigDue - this.run.cash))} short`, 216, 56, P.red4, centered);
    }
    drawDeadline(g, t) {
        g.sprite(this.desk, 0, 0);
        g.glow(CENTER, 79, 75, P.red3, 0.088, 3);
        const x = 120;
        const y = 28;
        const w = 148;
        g.rect(x - 6, y + 4, w + 12, 117, P.ink0);
        g.rect(x - 4, y, w + 8, 113, P.red1);
        g.rect(x, y + 2, w, 105, P.paper);
        g.text(`NIGHT ${this.run.maxNights}`, x + w / 2, 44, P.red1, centered);
        for (let row = 64; row < 125; row += 12) g.rect(x + 9, row, w - 18, 1, P.paperDim);
        g.text('Balance due', x + w / 2, 73, P.ink2, centered);
        g.text(money(this.run.debt), x + w / 2, 89, P.red2, centered);
        const page = Math.round(w * (1 - ease.inOut(progress(t, 0.22, 1.14))));
        if (page > 0) {
            g.rect(x, y + 2, page, 105, P.paperDim);
            g.rect(x + page - 1, y + 2, 1, 105, P.bone);
            if (page > 60) g.text(`NIGHT ${this.run.maxNights - 1}`, x + 29, 44, P.wood2);
        }
        const circle = Math.round(44 * progress(t, 1.45, 2.23));
        for (let i = 0; i <= circle && circle > 0; i++) {
            const a = i / 44 * Math.PI * 2;
            g.px(x + w / 2 + Math.cos(a) * 30, 92 + Math.sin(a) * 10, P.red2);
            g.px(x + w / 2 + Math.cos(a) * 31, 92 + Math.sin(a) * 11, P.red1);
        }
    }
    drawClosed(g, t) {
        g.sprite(this.desk, 0, 0);
        g.glow(CENTER, 87, 74, P.amber2, 0.09, 3);
        const close = ease.inOut(progress(t, 0.35, 1.19));
        const x = 99;
        const y = 48;
        g.rect(x + 3, y + 5, 192, 88, P.ink0);
        g.rect(x, y, 192, 87, P.paperDim);
        g.rect(x + 3, y + 2, 186, 81, P.paper);
        g.text('Balance carried forward', CENTER, 70, P.red1, centered);
        g.text(money(this.run.debt), CENTER, 86, P.red2, centered);
        const cover = Math.round(192 * close);
        g.rect(x, y - 1, cover, 89, P.red1);
        if (cover > 4) g.frame(x + 2, y + 2, cover - 4, 83, P.amber1);
        if (cover > 96) g.text('THE LEDGER', x + cover / 2, 73, P.amber2, centered);
        if (this.run.ending === 'bankrupt') {
            const push = ease.outCubic(progress(t, 1.33, 2.38));
            const apronX = lerp(W + 10, 271, push);
            g.rect(apronX + 4, 111, 49, 44, P.ink0);
            g.rect(apronX, 108, 49, 43, P.paperDim);
            g.line(apronX + 5, 108, apronX + 19, 123, P.bone);
            g.line(apronX + 43, 108, apronX + 31, 123, P.bone);
            g.frame(apronX + 9, 129, 31, 15, P.paper);
        }
    }
    drawHall(g, t) {
        const pan = ease.inOut(progress(t, 0.25, 3.4)) * 50;
        g.sprite(this.hall, -pan, 0);
        for (let i = 0; i < 4; i++) {
            const x = 51 + i * 103 - pan;
            const off = 0.67 + i * 0.65;
            const power = 1 - progress(t, off - 0.08, off + 0.24);
            if (power > 0) {
                g.cone(x, 51, 9, 95, 138, P.amber3, (0.14 + Math.sin(t * 18 + i) * 0.026) * power);
                g.glow(x, 53, 14, P.amber2, power * 0.12, 3);
            }
            g.rect(x, 15, 1, 34, P.ink2);
            g.rect(x - 10, 48, 20, 4, P.green2);
            g.rect(x - 8, 52, 16, 2, power > 0 ? P.amber3 : P.ink1);
            g.rect(x - 27, 145, 5, 20, P.wood0);
            g.rect(x + 24, 145, 5, 20, P.wood0);
            g.rect(x - 30, 164, 62, 3, P.ink0);
            g.rect(x - 37, 133, 74, 14, P.green0);
            g.rect(x - 36, 133, 72, 1, power > 0 ? P.green3 : P.green1);
            g.rect(x - 36, 143, 72, 3, P.wood0);
        }
        const walk = progress(t, 0, 3.6);
        drawPerson(g, lerp(58, W + 48, walk) - pan, 179, {
            facing: 1, t, walk: t * 11, wide: true, tall: 4, hat: true, rim: P.red2, body: P.ink0
        });
        g.alpha(progress(t, 2.63, 3.5) * 0.43, ()=>g.rect(0, 0, W, H, P.ink0));
    }
    drawStairs(g, t) {
        const lift = this.win ? 0 : Math.round(ease.inOut(progress(t, 2.34, 3.62)) * 145);
        g.rect(0, 0, W, H, P.ink0);
        g.ctx.save();
        g.ctx.translate(0, lift);
        g.sprite(this.steps, 0, 0);
        const { x, y, w, h } = DOOR;
        const open = this.win ? ease.inOut(progress(t, 1.02, 2.05)) : 0;
        g.rect(x, y, w, h, P.ink0);
        if (open > 0) {
            const width = Math.ceil(w * open);
            g.rect(x + w - width, y, width, h, P.amber4);
            g.dither(x + w - width, y + 23, width, h - 23, P.amber3, 5);
            g.cone(x + w - width / 2, y + 65, width / 2, 175, 91, P.amber4, 0.13 * open);
            g.glow(x + w - width / 2, y + 47, 35, P.amber3, 0.09 * open, 3);
        }
        const panel = Math.max(3, Math.round(w * (1 - open)));
        g.rect(x, y, panel, h, P.ink3);
        g.frame(x, y, panel, h, P.fog);
        if (panel > 7) g.rect(x + panel - 7, y + 44, 3, 3, P.amber3);
        chain(g, t, this.win);
        const climb = progress(t, 1.39, 3.66);
        if (!this.win || climb < 1) {
            const x = this.win ? lerp(58, 300, climb) : 68;
            const y = this.win ? 174 - Math.floor(progress(climb, 0.15, 0.86) * 8) * 6 : 174;
            const rim = this.win ? P.amber3 : P.red2;
            g.alpha(this.win ? 1 - progress(climb, 0.91, 1) : 1, ()=>drawWalker(g, x, y, t, this.win && climb > 0, 1, rim));
        }
        if (!this.win) g.cone(108, 80, 3, 80, 112, P.amber2, 0.06 + Math.sin(t * 3) * 0.02);
        g.ctx.restore();
    }
    drawStreet(g, t, duration) {
        const morning = ease.inOut(progress(t, 0, this.win ? WIN_STREET.dawn : duration * 0.79));
        if (morning < 1) this.night.draw(g, t);
        g.alpha(morning, ()=>this.dawn.draw(g, t));
        if (!this.win) g.alpha(0.12 + morning * 0.16, ()=>g.rect(0, 0, W, H, P.dusk));
        const light = morning * (this.win ? 1 : 0.55);
        g.alpha(light * 0.42, ()=>{
            for (let i = 0; i < 19; i++) {
                const x = 53 + i * 17 + Math.sin(i * 3.7 + t * 1.5) * 6;
                const y = 176 + i * 13 % 36;
                g.rect(x, y, Math.max(1, (17 + i % 5 * 2) * morning), 1, i % 3 ? P.amber2 : P.amber4);
            }
        });
        if (this.win) {
            drawPuddles(g, t, morning);
            const atDoor = 1 - progress(t, 0.95, 1.75);
            const doorWidth = Math.ceil(24 * atDoor);
            if (doorWidth > 0) {
                g.rect(191 - doorWidth / 2, 126, doorWidth, 34, P.ink0);
                g.rect(191 - doorWidth / 2, 128, 1, 32, P.amber4);
            }
            drawWinner(g, t);
        }
        const rain = this.win ? (1 - progress(t, 0, WIN_STREET.rainEnd)) * 0.46 : 0.51;
        if (rain > 0) this.rain.draw(g, rain);
    }
}
