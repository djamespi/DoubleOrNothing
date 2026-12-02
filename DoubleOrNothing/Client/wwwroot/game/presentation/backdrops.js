import { audio } from '../engine/audio.js';
import { Gfx, H, W, offscreen, rng } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawPerson } from './art.js';
export class Rain {
    floorMin;
    floorMax;
    color;
    drops = [];
    splash = [];
    constructor(n, floorMin, floorMax, color = P.fog){
        this.floorMin = floorMin;
        this.floorMax = floorMax;
        this.color = color;
        for(let i = 0; i < n; i++)this.drops.push(this.spawn(true));
    }
    spawn(any) {
        return {
            x: Math.random() * (W + 40),
            y: any ? Math.random() * H : -10 - Math.random() * 40,
            v: 240 + Math.random() * 140,
            l: 4 + Math.floor(Math.random() * 4),
            floor: this.floorMin + Math.random() * (this.floorMax - this.floorMin)
        };
    }
    update(dt) {
        for(let i = 0; i < this.drops.length; i++){
            const d = this.drops[i];
            d.y += d.v * dt;
            d.x -= d.v * dt * 0.18;
            if (d.y > d.floor) {
                if (Math.random() < 0.6) this.splash.push({
                    x: d.x,
                    y: d.floor,
                    t: 0
                });
                this.drops[i] = this.spawn(false);
            }
        }
        for(let i = this.splash.length - 1; i >= 0; i--){
            this.splash[i].t += dt;
            if (this.splash[i].t > 0.16) this.splash.splice(i, 1);
        }
    }
    draw(g, a = 0.55) {
        g.alpha(a, ()=>{
            for (const d of this.drops){
                const h = Math.floor(d.l / 2);
                g.rect(d.x, d.y, 1, h, this.color);
                g.rect(d.x - 1, d.y + h, 1, d.l - h, this.color);
            }
            for (const s of this.splash){
                const k = Math.round(s.t * 14);
                g.px(s.x - 1 - k, s.y - 1, this.color);
                g.px(s.x + 1 + k, s.y - 1, this.color);
            }
        });
    }
}
export class Street {
    dawn;
    bg;
    rain;
    boltT = 0;
    nextBolt = 4 + Math.random() * 5;
    bolt = [];
    constructor(dawn = false, { weather = !dawn } = {}){
        this.dawn = dawn;
        this.bg = buildStreet(dawn);
        this.rain = weather ? new Rain(170, 162, 214) : null;
    }
    update(dt, game) {
        this.rain?.update(dt);
        if (!this.dawn && this.rain) {
            this.nextBolt -= dt;
            this.boltT = Math.max(0, this.boltT - dt);
            if (this.nextBolt <= 0) {
                this.nextBolt = 9 + Math.random() * 10;
                this.boltT = 0.18;
                let x = 40 + Math.random() * 220;
                this.bolt = [
                    [
                        x,
                        0
                    ]
                ];
                for(let y = 0; y < 90; y += 6 + Math.random() * 8){
                    x += (Math.random() - 0.5) * 18;
                    this.bolt.push([
                        x,
                        y
                    ]);
                }
                game.flash(P.pale, 0.15);
                audio.thunder();
            }
        }
    }
    draw(g, t) {
        if (this.boltT > 0) {
            g.sprite(this.bg, 0, 0);
            for(let i = 1; i < this.bolt.length; i++)g.line(this.bolt[i - 1][0], this.bolt[i - 1][1], this.bolt[i][0], this.bolt[i][1], P.bone);
        } else g.sprite(this.bg, 0, 0);
        const flick = Math.sin(t * 31) > 0.97 ? 0.04 : 0.11;
        g.cone(104, 90, 6, 70, 72, this.dawn ? P.amber2 : P.amber3, this.dawn ? 0.04 : flick);
        g.alpha(this.dawn ? 0.05 : 0.12, ()=>g.rect(70, 160, 70, 2, P.amber3));
        g.px(103, 87, P.amber4);
        g.px(104, 87, P.amber4);
        const hotelOn = this.dawn ? 0.35 : 1;
        [
            'H',
            'O',
            'T',
            'E',
            'L'
        ].forEach((ch, i)=>{
            const dead = ch === 'T' && Math.sin(t * 3.1) > 0.6 && Math.sin(t * 17) > 0;
            const c = dead ? P.ink3 : P.pink;
            g.alpha(hotelOn, ()=>{
                if (!dead) g.glow(64, 36 + i * 10, 7, P.pink, 0.08, 2);
                g.text(ch, 62, 33 + i * 10, c);
            });
        });
        g.alpha(this.dawn ? 0.35 : 1, ()=>{
            g.glow(338, 64, 14, P.teal, 0.08, 2);
            g.frame(324, 58, 29, 13, P.teal);
            g.text('BAR', 338, 61, P.teal, {
                align: 'center'
            });
        });
        const blink = Math.floor(t * 2) % 2 === 0;
        g.alpha(this.dawn ? 0.4 : 1, ()=>{
            g.glow(192, 100, 18, P.red3, 0.07, 2);
            g.text('CASINO', 192, 96, P.red3, {
                align: 'center'
            });
            if (blink) g.text('↓', 192, 104, P.amber3, {
                align: 'center'
            });
        });
        if (!this.dawn) {
            const wob = Math.round(Math.sin(t * 2) * 1);
            g.dither(60 + wob, 176, 7, 36, P.pink, 3);
            g.dither(326 - wob, 176, 26, 30, P.teal, 2);
            g.dither(176 + wob, 176, 32, 34, P.red3, 2);
        }
        this.rain?.draw(g);
    }
}
function buildStreet(dawn) {
    return offscreen(W, H, (g)=>{
        const R = rng(dawn ? 11 : 7);
        g.gradient(0, 0, W, 152, dawn ? [
            P.ink2,
            P.dusk,
            P.red1,
            P.red2,
            P.amber2,
            P.amber3
        ] : [
            P.ink0,
            P.ink1,
            P.ink2,
            P.ink3,
            P.dusk
        ], 8);
        if (!dawn) {
            for(let i = 0; i < 70; i++)g.px(R() * W, R() * 80, R() < 0.3 ? P.pale : P.slate);
            g.glow(330, 26, 30, P.pale, 0.05, 3);
            g.disc(330, 26, 11, P.pale);
            g.disc(326, 22, 2, P.fog);
            g.disc(334, 30, 1.5, P.fog);
            g.disc(332, 21, 1, P.fog);
            g.dither(280, 30, 104, 3, P.ink2, 12);
            g.dither(250, 42, 140, 2, P.ink2, 7);
            g.dither(0, 60, 200, 4, P.ink2, 4);
        } else {
            g.glow(300, 140, 70, P.amber4, 0.07, 4);
            g.disc(300, 146, 18, P.amber4);
            g.dither(0, 70, W, 3, P.red3, 4);
            g.dither(140, 96, 240, 2, P.amber3, 5);
            for(let i = 0; i < 5; i++){
                const bx = 40 + i * 30 + R() * 10;
                const by = 40 + R() * 20;
                g.px(bx, by, P.ink2);
                g.px(bx - 1, by - 1, P.ink2);
                g.px(bx + 1, by - 1, P.ink2);
            }
        }
        const far = dawn ? P.red1 : P.ink2;
        let x = -4;
        while(x < W){
            const w = 12 + Math.floor(R() * 26);
            const h = 30 + Math.floor(R() * 66);
            const top = 152 - h;
            g.rect(x, top, w, h, far);
            if (R() < 0.25) g.rect(x + Math.floor(w / 2), top - 9, 1, 9, far);
            if (R() < 0.15) {
                g.rect(x + 3, top - 6, 7, 5, far);
                g.rect(x + 4, top - 1, 1, 1, far);
            }
            for(let wy = top + 4; wy < 150; wy += 5)for(let wx = x + 2; wx < x + w - 2; wx += 4)if (R() < (dawn ? 0.04 : 0.16)) g.px(wx, wy, R() < 0.5 ? P.amber2 : P.amber1);
            x += w + Math.floor(R() * 3);
        }
        const mid = dawn ? P.dusk : P.ink1;
        x = -10;
        while(x < W){
            const w = 26 + Math.floor(R() * 30);
            const h = 20 + Math.floor(R() * 40);
            g.rect(x, 160 - h, w, h, mid);
            for(let wy = 164 - h; wy < 156; wy += 6)for(let wx = x + 3; wx < x + w - 3; wx += 5)if (R() < (dawn ? 0.06 : 0.2)) g.rect(wx, wy, 2, 2, R() < 0.6 ? P.amber2 : P.amber3);
            x += w + 2;
        }
        const near = dawn ? P.ink2 : P.ink0;
        g.rect(0, 14, 86, 150, near);
        g.rect(300, 40, 84, 124, near);
        for(let wy = 24; wy < 150; wy += 14)for(let wx = 8; wx < 52; wx += 12){
            const lit = R() < 0.3;
            g.rect(wx, wy, 6, 8, lit ? P.amber1 : P.ink1);
            if (lit) g.rect(wx, wy + 6, 6, 2, P.amber2);
        }
        for(let wy = 80; wy < 150; wy += 14)for(let wx = 306; wx < 380; wx += 13){
            const lit = R() < 0.25;
            g.rect(wx, wy, 7, 8, lit ? P.amber1 : P.ink1);
        }
        for(let fy = 40; fy < 150; fy += 22){
            g.rect(4, fy, 46, 1, P.ink2);
            g.line(8, fy, 44, fy + 22, P.ink2);
            for(let i = 4; i < 50; i += 3)g.px(i, fy - 2, P.ink2);
        }
        g.rect(120, 74, 150, 90, dawn ? P.red1 : P.red0);
        for(let by = 76; by < 162; by += 4){
            g.rect(120, by, 150, 1, dawn ? P.red0 : P.ink1);
            for(let bx = 120 + by / 4 % 2 * 4; bx < 270; bx += 8)g.px(bx, by + 1, dawn ? P.red0 : P.ink1);
        }
        g.rect(118, 72, 154, 3, P.ink0);
        for(let i = 0; i < 52; i++)g.rect(166 + i, 112, 1, 9, Math.floor(i / 4) % 2 ? P.red2 : P.bone);
        for(let i = 0; i < 52; i += 4)g.rect(166 + i, 121, 3, 1, Math.floor(i / 4) % 2 ? P.red2 : P.bone);
        g.rect(166, 111, 52, 1, P.ink0);
        g.rect(176, 123, 32, 38, P.ink0);
        g.rect(178, 125, 28, 36, P.amber1);
        g.rect(184, 125, 16, 36, P.amber2);
        g.rect(189, 125, 6, 36, P.amber3);
        g.rect(191, 125, 1, 36, P.ink0);
        g.rect(0, 160, W, 12, dawn ? P.dusk : P.ink2);
        for(let sx = 0; sx < W; sx += 24)g.rect(sx, 160, 1, 12, dawn ? P.ink3 : P.ink1);
        g.rect(0, 171, W, 1, dawn ? P.fog : P.ink3);
        g.rect(0, 172, W, 44, dawn ? P.ink3 : P.ink1);
        g.dither(172, 172, 40, 44, P.amber2, dawn ? 2 : 4);
        g.dither(178, 160, 28, 12, P.amber2, 5);
        for(let i = 0; i < 6; i++){
            const px = R() * W;
            const pw = 20 + R() * 40;
            g.rect(px, 182 + R() * 28, pw, 2, dawn ? P.dusk : P.ink2);
        }
        if (dawn) g.dither(240, 174, 120, 42, P.amber3, 3);
        g.rect(103, 90, 2, 72, P.ink0);
        g.rect(98, 86, 12, 3, P.ink0);
        g.rect(100, 84, 8, 2, P.ink0);
        g.rect(101, 160, 6, 2, P.ink0);
    });
}
export class Office {
    dawn;
    bg;
    rain = new Rain(40, 120, 130, P.slate);
    smoke = [];
    constructor(dawn){
        this.dawn = dawn;
        this.bg = buildOffice(dawn);
    }
    setDawn(d) {
        if (d !== this.dawn) {
            this.dawn = d;
            this.bg = buildOffice(d);
        }
    }
    update(dt) {
        if (!this.dawn) this.rain.update(dt);
        if (Math.random() < dt * 6) this.smoke.push({
            x: 171,
            y: 96,
            t: 0,
            s: Math.random() * 6
        });
        if (Math.random() < dt * 3) this.smoke.push({
            x: 326,
            y: 145,
            t: 0,
            s: Math.random() * 6
        });
        for(let i = this.smoke.length - 1; i >= 0; i--){
            const s = this.smoke[i];
            s.t += dt;
            if (s.t > 3) this.smoke.splice(i, 1);
        }
    }
    draw(g, t, vaneMood = 'calm') {
        g.sprite(this.bg, 0, 0);
        if (!this.dawn) {
            g.ctx.save();
            g.ctx.beginPath();
            g.ctx.rect(134, 32, 116, 96);
            g.ctx.clip();
            this.rain.draw(g, 0.35);
            g.ctx.restore();
        }
        const lc = this.dawn ? P.amber3 : P.slate;
        g.alpha(this.dawn ? 0.12 : 0.06, ()=>{
            for(let i = 0; i < 9; i++){
                const y = 40 + i * 10;
                for(let k = 0; k < 4; k++)g.rect(256 + k * 8, y + k * 6, 40, 4, lc);
                for(let k = 0; k < 4; k++)g.rect(96 - k * 8, y + k * 6, 40, 4, lc);
            }
        });
        drawVane(g, 192, 150, t, this.dawn ? P.amber3 : P.pale, vaneMood);
        drawDesk(g, t, this.dawn);
        for (const s of this.smoke){
            const k = s.t / 3;
            const x = s.x + Math.sin(s.t * 1.7 + s.s) * (4 + k * 8) - k * 6;
            const y = s.y - s.t * 14;
            g.alpha((1 - k) * 0.45, ()=>g.rect(x, y, k > 0.5 ? 2 : 1, 1, P.fog));
        }
    }
}
function drawVane(g, cx, base, t, rim, mood) {
    const breathe = Math.round(Math.sin(t * 1.2) * 0.6);
    for(let y = 104; y < base; y++){
        const k = (y - 104) / (base - 104);
        const w = Math.round(62 + k * 26);
        g.rect(cx - w / 2, y + breathe, w, 1, P.ink0);
        g.px(cx - w / 2, y + breathe, rim);
        g.px(cx + w / 2 - 1, y + breathe, rim);
    }
    g.rect(cx - 6, 104 + breathe, 12, 14, P.bone);
    g.rect(cx - 2, 106 + breathe, 4, 30, P.red2);
    g.rect(cx - 1, 106 + breathe, 1, 30, P.red3);
    g.rect(cx - 9, 104 + breathe, 4, 18, P.ink1);
    g.rect(cx + 5, 104 + breathe, 4, 18, P.ink1);
    const hy = 70 + breathe;
    g.rect(cx - 11, hy, 22, 30, P.ink0);
    g.rect(cx - 9, hy + 30, 18, 4, P.ink0);
    for(let y = hy + 2; y < hy + 30; y++){
        g.px(cx - 11, y, rim);
        g.px(cx + 10, y, rim);
    }
    const glint = Math.sin(t * 0.9) > 0.92;
    const lens = mood === 'angry' ? P.red3 : P.amber3;
    g.rect(cx - 9, hy + 12, 8, 3, P.ink3);
    g.rect(cx + 1, hy + 12, 8, 3, P.ink3);
    g.rect(cx - 8, hy + 12, 6, 2, glint ? P.amber4 : lens);
    g.rect(cx + 2, hy + 12, 6, 2, glint ? P.amber4 : lens);
    g.rect(cx - 1, hy + 12, 2, 1, P.ink3);
    g.rect(cx - 20, hy - 2, 40, 3, P.ink0);
    g.rect(cx - 14, hy - 16, 28, 14, P.ink0);
    g.rect(cx - 13, hy - 17, 26, 1, P.ink0);
    g.rect(cx - 14, hy - 6, 28, 3, P.red1);
    g.px(cx - 20, hy - 2, rim);
    g.px(cx + 19, hy - 2, rim);
    for(let y = hy - 16; y < hy - 2; y++){
        g.px(cx - 14, y, rim);
        g.px(cx + 13, y, rim);
    }
    g.rect(cx - 24, hy + 23, 14, 2, P.wood2);
    g.rect(cx - 24, hy + 23, 14, 1, P.amber1);
    const ember = Math.sin(t * 2.4) > 0 ? P.red4 : P.red3;
    g.px(cx - 25, hy + 23, ember);
    g.px(cx - 25, hy + 24, P.amber3);
    g.glow(cx - 25, hy + 24, 4, P.red3, 0.1, 2);
}
function drawDesk(g, t, dawn) {
    g.alpha(0.16, ()=>{
        g.disc(92, 154, 30, P.amber3);
    });
    g.cone(92, 124, 18, 64, 28, P.amber3, 0.08);
    if (dawn) g.alpha(0.1 + Math.sin(t * 2) * 0.03, ()=>g.rect(246, 140, 58, 14, P.amber4));
}
function buildOffice(dawn) {
    return offscreen(W, H, (g)=>{
        const R = rng(3);
        g.rect(0, 0, W, 150, P.green0);
        for(let x = 0; x < W; x += 8)g.dither(x, 0, 3, 150, P.green1, 8);
        for(let y = 8; y < 150; y += 16)for(let x = 4; x < W; x += 16){
            g.px(x, y, P.green1);
            g.px(x - 1, y + 1, P.green1);
            g.px(x + 1, y + 1, P.green1);
            g.px(x, y + 2, P.green1);
        }
        g.dither(0, 0, W, 30, P.ink0, 8);
        g.rect(0, 0, W, 16, P.ink0);
        g.rect(0, 24, W, 2, P.wood1);
        g.rect(128, 26, 128, 108, P.wood0);
        g.rect(132, 30, 120, 100, P.wood2);
        if (dawn) g.gradient(134, 32, 116, 96, [
            P.dusk,
            P.red2,
            P.red3,
            P.amber3,
            P.amber4
        ], 6);
        else g.gradient(134, 32, 116, 96, [
            P.ink0,
            P.ink1,
            P.ink2,
            P.ink3
        ], 6);
        let x = 134;
        while(x < 250){
            const w = 8 + Math.floor(R() * 16);
            const h = 20 + Math.floor(R() * 50);
            const bw = Math.min(w, 250 - x);
            g.rect(x, 128 - h, bw, h, dawn ? P.red1 : P.ink1);
            for(let wy = 132 - h; wy < 126; wy += 5)for(let wx = x + 2; wx < x + bw - 1; wx += 3)if (R() < (dawn ? 0.05 : 0.2)) g.px(wx, wy, P.amber2);
            x += w + 1;
        }
        if (dawn) g.glow(214, 120, 30, P.amber4, 0.12, 3);
        for(let y = 32; y < 128; y += 5){
            g.rect(134, y, 116, 1, dawn ? P.amber1 : P.ink0);
            g.alpha(0.5, ()=>g.rect(134, y + 1, 116, 1, dawn ? P.amber2 : P.ink2));
        }
        g.rect(191, 30, 2, 100, P.wood2);
        g.rect(132, 79, 120, 2, P.wood2);
        g.rect(128, 132, 128, 4, P.wood1);
        g.rect(30, 46, 64, 46, P.amber1);
        g.rect(33, 49, 58, 40, P.ink2);
        g.gradient(33, 49, 58, 40, [
            P.ink2,
            P.dusk,
            P.red1
        ], 3);
        g.rect(33, 78, 58, 11, P.ink1);
        g.disc(70, 66, 4, P.amber3);
        g.rect(296, 34, 80, 116, P.wood0);
        for(let sy = 40; sy < 146; sy += 22){
            g.rect(298, sy + 18, 76, 3, P.wood2);
            let bx = 300;
            while(bx < 370){
                const bw = 3 + Math.floor(R() * 4);
                const bh = 11 + Math.floor(R() * 6);
                const cols = [
                    P.red1,
                    P.green1,
                    P.ink3,
                    P.amber1,
                    P.wood2,
                    P.dusk
                ];
                g.rect(bx, sy + 18 - bh, bw, bh, cols[Math.floor(R() * cols.length)]);
                g.px(bx + 1, sy + 20 - bh, P.amber2);
                bx += bw + (R() < 0.2 ? 3 : 0);
            }
        }
        g.rect(0, 136, W, 14, P.wood1);
        g.rect(20, 150, 344, 66, P.wood1);
        g.rect(20, 150, 344, 3, P.wood2);
        g.rect(20, 153, 344, 1, P.amber1);
        for(let px = 36; px < 350; px += 80){
            g.frame(px, 164, 64, 46, P.wood0);
            g.rect(px + 1, 165, 62, 1, P.wood2);
        }
        g.rect(90, 140, 4, 12, P.amber2);
        g.rect(84, 150, 16, 2, P.amber2);
        g.rect(78, 128, 28, 8, P.green2);
        g.rect(80, 127, 24, 1, P.green3);
        g.rect(78, 135, 28, 1, P.green1);
        g.rect(82, 136, 20, 1, P.amber4);
        g.rect(244, 140, 62, 12, P.red1);
        g.rect(246, 139, 28, 12, P.paper);
        g.rect(276, 139, 28, 12, P.paper);
        g.rect(274, 139, 2, 12, P.paperDim);
        for(let ly = 141; ly < 150; ly += 2){
            g.rect(248, ly, 24, 1, P.paperDim);
            g.rect(278, ly, 24, 1, P.paperDim);
        }
        g.rect(282, 145, 14, 1, P.red2);
        g.rect(316, 146, 16, 4, P.ink3);
        g.rect(318, 145, 12, 1, P.fog);
        g.rect(324, 144, 7, 2, P.wood2);
        g.rect(342, 134, 10, 16, P.pale);
        g.rect(343, 141, 8, 8, P.amber2);
        g.rect(343, 141, 8, 1, P.amber3);
        g.rect(40, 142, 24, 8, P.ink0);
        g.rect(38, 138, 28, 4, P.ink0);
        g.disc(52, 145, 3, P.ink2);
    });
}
export function drawWalker(g, x, y, t, walking, facing, rim = P.amber2) {
    drawPerson(g, x, y, {
        facing,
        walk: walking ? t * 9 : undefined,
        t,
        hat: true,
        smoke: true,
        rim,
        body: P.ink1
    });
}
