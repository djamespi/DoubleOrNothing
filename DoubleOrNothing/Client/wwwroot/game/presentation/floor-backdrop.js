import { measure } from '../engine/font.js';
import { H, W, offscreen, rng } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { cardSprite, drawPerson, symSprite } from './art.js';
import { config, GAMES, gameSpec, money, unlocked } from './game-catalog.js';

export const WORLD_W = 1180;
export const SPOTS = {
    stairs: 32,
    bar: 128,
    blackjack: 256,
    slots: 388,
    dice: 520,
    hilo: 648,
    rats: 786,
    roulette: 926,
    pawn: 1046,
    door: 1132
};
const TABLES = GAMES.map(table => table.id);
const RED_NUMS = new Set(config.rouletteReds);

export class FloorBackdrop {
    bg;
    bottles = [];
    motes = [];
    constructor(){
        this.bg = buildFloor();
        const R = rng(21);
        const cols = [
            P.green3,
            P.amber2,
            P.red2,
            P.teal,
            P.amber3,
            P.pale,
            P.green2
        ];
        for(let row = 0; row < 3; row++)for(let x = 88; x < 168; x += 4 + Math.floor(R() * 3)){
            if (R() < 0.15) continue;
            this.bottles.push({
                x,
                y: 84 + row * 14,
                c: cols[Math.floor(R() * cols.length)],
                h: 6 + Math.floor(R() * 4)
            });
        }
        for(let i = 0; i < 90; i++)this.motes.push({
            x: R() * WORLD_W,
            y: 20 + R() * 150,
            s: R() * 10
        });
    }
    draw(g, t, cam, game) {
        const cx = (x)=>Math.round(x - cam);
        const open = (id)=>game ? unlocked(game.run, id) : true;
        g.sprite(this.bg, -Math.round(cam), 0);
        g.alpha(0.08, ()=>g.cone(cx(30), 16, 30, 70, 140, P.slate, 1));
        g.text('EXIT', cx(30), 38, P.red2, {
            align: 'center'
        });
        for (const b of this.bottles){
            const bx = cx(b.x);
            g.rect(bx, b.y - b.h, 3, b.h, b.c);
            g.rect(bx + 1, b.y - b.h - 2, 1, 2, b.c);
            g.px(bx, b.y - b.h + 1, P.bone);
        }
        const barOn = Math.sin(t * 13) > -0.93;
        if (barOn) g.glow(cx(128), 54, 22, P.teal, 0.07, 2);
        g.text('BAR', cx(128), 50, barOn ? P.teal : P.ink3, {
            align: 'center',
            scale: 2
        });
        drawPerson(g, cx(128), 152, {
            facing: 1,
            t,
            hair: 'slick',
            rim: P.teal,
            apron: true,
            arm: 'table',
            wide: true
        });
        g.rect(cx(78), 140, 100, 4, P.wood2);
        g.rect(cx(78), 140, 100, 1, P.amber2);
        g.rect(cx(80), 144, 96, 38, P.wood1);
        for(let i = 0; i < 4; i++)g.frame(cx(84 + i * 23), 148, 20, 28, P.wood0);
        g.rect(cx(80), 176, 96, 2, P.amber2);
        g.rect(cx(100), 135, 3, 5, P.pale);
        g.rect(cx(101), 137, 1, 3, P.amber3);
        g.rect(cx(150), 134, 4, 6, P.pale);
        const bj = SPOTS.blackjack;
        this.lamp(g, cx(bj), 60, t, open('blackjack'));
        this.plaque(g, cx(bj), 42, 'VELVET 21', P.amber3, open('blackjack'));
        if (open('blackjack')) drawPerson(g, cx(bj), 160, {
            facing: 1,
            t,
            hair: 'bob',
            dress: true,
            rim: P.pink,
            arm: 'deal'
        });
        this.table(g, cx(bj), 84, P.green2, P.green3);
        g.rect(cx(bj - 16), 159, 5, 3, P.bone);
        g.rect(cx(bj - 9), 159, 5, 3, P.bone);
        g.rect(cx(bj + 10), 160, 4, 2, P.red3);
        if (open('blackjack')) drawPerson(g, cx(bj - 34), 192, {
            facing: 1,
            t: t + 2,
            hat: true,
            rim: P.amber2,
            smoke: true,
            body: P.ink2
        });
        const sl = SPOTS.slots;
        this.plaque(g, cx(sl), 42, 'GILDED CROWN', P.amber4, open('slots'));
        if (game) g.text(money(game.run.jackpot), cx(sl), 54, P.red3, {
            align: 'center'
        });
        this.miniSlot(g, cx(sl - 54), t, P.dusk);
        this.miniSlot(g, cx(sl + 54), t + 3, P.ink3);
        this.bigSlot(g, cx(sl), t);
        drawPerson(g, cx(sl - 68), 194, {
            facing: 1,
            t: t + 1,
            hat: true,
            rim: P.amber3,
            body: P.ink2
        });
        const dc = SPOTS.dice;
        this.lamp(g, cx(dc), 60, t + 1, open('dice'));
        this.plaque(g, cx(dc), 42, "DEVIL'S BONES", P.red3, open('dice'));
        if (open('dice')) drawPerson(g, cx(dc), 160, {
            facing: -1,
            t,
            hat: true,
            wide: true,
            rim: P.red3,
            arm: 'table'
        });
        this.table(g, cx(dc), 100, P.red1, P.red2);
        g.rect(cx(dc - 12), 159, 3, 3, P.bone);
        g.rect(cx(dc - 6), 160, 3, 3, P.bone);
        if (open('dice')) drawPerson(g, cx(dc - 42), 194, {
            facing: 1,
            t: t + 4,
            hair: 'bob',
            dress: true,
            rim: P.amber3,
            body: P.ink2
        });
        const hl = SPOTS.hilo;
        this.lamp(g, cx(hl), 60, t + 2, open('hilo'));
        this.plaque(g, cx(hl), 42, 'MIDNIGHT HI-LO', P.teal, open('hilo'));
        if (open('hilo')) drawPerson(g, cx(hl + 16), 160, {
            facing: -1,
            t,
            hair: 'bob',
            dress: true,
            rim: P.teal,
            arm: 'deal'
        });
        g.rect(cx(hl - 22), 104, 2, 52, P.wood0);
        g.rect(cx(hl - 34), 104, 2, 52, P.wood0);
        g.rect(cx(hl - 40), 98, 26, 4, P.wood2);
        const face = Math.floor(t / 2.2) % 4;
        g.sprite(cardSprite([
            'K',
            '7',
            'A',
            '3'
        ][face], [
            'H',
            'S',
            'D',
            'C'
        ][face]), cx(hl - 39), 102);
        this.table(g, cx(hl + 10), 64, P.green1, P.green2);
        g.rect(cx(hl + 4), 159, 5, 3, P.bone);
        const rr = SPOTS.rats;
        this.plaque(g, cx(rr), 42, 'RAT RACE', P.green4, open('rats'));
        g.rect(cx(rr - 44), 64, 88, 44, P.wood1);
        g.rect(cx(rr - 42), 66, 84, 40, P.green0);
        [
            '1 SEWER KING',
            '2 LITTLE NICKY',
            '3 BOOTLEG',
            '4 MADAME FUR',
            '5 TWO-TOES'
        ].forEach((n, i)=>g.text(n, cx(rr - 38), 69 + i * 7, P.pale, {
                size: 'sm'
            }));
        if (open('rats')) drawPerson(g, cx(rr + 48), 160, {
            facing: -1,
            t,
            hat: true,
            rim: P.green4,
            arm: 'table'
        });
        g.rect(cx(rr - 58), 152, 116, 14, P.wood2);
        g.rect(cx(rr - 56), 153, 112, 11, P.green1);
        for(let l = 0; l < 4; l++)g.rect(cx(rr - 56), 155 + l * 2.5, 112, 1, P.green2);
        g.rect(cx(rr + 48), 153, 1, 11, P.bone);
        if (open('rats')) for(let i = 0; i < 3; i++){
            const p = (t * (18 + i * 5) + i * 37) % 104 - 52;
            g.rect(cx(rr + p), 154 + i * 3, 3, 2, P.fog);
            g.px(cx(rr + p + 3), 154 + i * 3, P.pink);
        }
        g.rect(cx(rr - 58), 166, 116, 10, P.wood1);
        g.rect(cx(rr - 54), 176, 4, 14, P.wood0);
        g.rect(cx(rr + 50), 176, 4, 14, P.wood0);
        const rw = SPOTS.roulette;
        this.lamp(g, cx(rw), 60, t + 3, open('roulette'));
        this.plaque(g, cx(rw), 42, 'RED WHEEL', P.red4, open('roulette'));
        if (open('roulette')) drawPerson(g, cx(rw + 22), 160, {
            facing: -1,
            t,
            hair: 'slick',
            rim: P.amber3,
            arm: 'deal'
        });
        this.table(g, cx(rw), 100, P.green2, P.green3);
        const wcx = cx(rw - 22);
        const spin = open('roulette') ? t * 2 : 0;
        for(let dy = -4; dy <= 4; dy++)for(let dx = -18; dx <= 18; dx++){
            if (dx * dx / 324 + dy * dy / 16 > 1) continue;
            const ang = Math.atan2(dy * 4.5, dx) + spin;
            const seg = Math.floor((ang / (Math.PI * 2) * 37 + 370) % 37);
            const c = seg === 0 ? P.green3 : seg % 2 ? P.red2 : P.ink0;
            g.px(wcx + dx, 158 + dy, dx * dx / 324 + dy * dy / 16 < 0.2 ? P.amber2 : c);
        }
        g.px(wcx, 155, P.amber4);
        for(let i = 0; i < 6; i++)g.rect(cx(rw + 2 + i * 6), 157, 5, 3, RED_NUMS.has(i + 1) ? P.red2 : P.ink0);
        const pw = SPOTS.pawn;
        const pawnSignX = cx(pw);
        g.glow(pawnSignX - 15, 45, 22, P.amber2, 0.12, 3);
        g.glow(pawnSignX + 15, 45, 22, P.amber2, 0.12, 3);
        this.plaque(g, pawnSignX, 42, 'PAWN · LOANS', P.amber4);
        for (const offset of [-14, 0, 14]) {
            const x = cx(pw + offset);
            g.rect(x, 52, 1, 6, P.amber1);
            g.disc(x, 62, 3, P.amber3);
            g.px(x - 1, 61, P.amber4);
        }
        drawPerson(g, cx(pw), 140, {
            facing: -1,
            t,
            glasses: true,
            rim: P.amber3,
            hair: 'slick'
        });
        for(let bx = pw - 24; bx < pw + 26; bx += 5)g.rect(cx(bx), 72, 1, 68, P.fog);
        g.rect(cx(pw - 26), 72, 54, 1, P.fog);
        g.rect(cx(pw - 30), 140, 62, 5, P.wood2);
        g.rect(cx(pw - 30), 140, 62, 1, P.amber2);
        const dr = SPOTS.door;
        const urgent = game ? game.run.hands <= 0 || game.run.cash >= game.run.debt : false;
        const glow = urgent ? 0.12 + Math.sin(t * 5) * 0.06 : 0.06;
        g.glow(cx(dr), 86, 30, P.red3, glow, 3);
        g.rect(cx(dr - 2), 82, 4, 4, P.amber3);
        g.rect(cx(dr - 18), 92, 36, 90, P.ink0);
        g.rect(cx(dr - 16), 94, 32, 88, P.red1);
        g.frame(cx(dr - 12), 128, 24, 22, P.red0);
        g.frame(cx(dr - 12), 154, 24, 22, P.red0);
        g.rect(cx(dr - 12), 100, 24, 22, P.pale);
        g.dither(cx(dr - 12), 100, 24, 22, P.fog, 8);
        g.text('VANE', cx(dr), 108, P.ink2, {
            align: 'center'
        });
        g.rect(cx(dr + 10), 140, 3, 3, P.amber3);
        drawPerson(g, cx(dr + 30), 192, {
            facing: -1,
            t,
            wide: true,
            hat: true,
            rim: P.red3,
            tall: 3,
            body: P.ink0
        });
        if (game) for (const id of TABLES){
            if (open(id)) continue;
            const x = cx(SPOTS[id]);
            if (x < -80 || x > W + 80) continue;
            g.dither(x - 60, 64, 120, 92, P.ink0, 7);
            this.sheet(g, x, id === 'slots' ? 70 : 60);
            this.rope(g, x, gameSpec(id).night);
        }
        for (const m of this.motes){
            const x = cx(m.x + Math.sin(t * 0.3 + m.s) * 6);
            const y = m.y + Math.sin(t * 0.5 + m.s * 2) * 4;
            if (x < -2 || x > W + 2) continue;
            g.alpha(0.25 + 0.2 * Math.sin(t + m.s), ()=>g.px(x, y, P.amber3));
        }
    }
    sheet(g, x, hw) {
        for(let y = 148; y < 190; y++){
            const k = (y - 148) / 42;
            const w = Math.round(hw * (0.78 + k * 0.22));
            g.rect(x - w, y, w * 2, 1, y < 151 ? P.slate : P.ink3);
        }
        for(let fx = -hw + 8; fx < hw - 4; fx += 11){
            g.rect(x + fx, 152, 1, 37, P.ink2);
            g.rect(x + fx + 1, 152, 1, 37, P.dusk);
        }
        for(let i = -hw; i < hw; i += 3)g.px(x + i, 189, P.ink2);
    }
    rope(g, x, night) {
        for (const px of [
            x - 34,
            x + 34
        ]){
            g.rect(px - 1, 168, 3, 22, P.amber2);
            g.rect(px - 2, 166, 5, 3, P.amber3);
            g.rect(px - 3, 189, 7, 2, P.amber1);
        }
        for(let i = -32; i <= 32; i++){
            const k = i / 32;
            g.rect(x + i, 169 + Math.round((1 - k * k) * 6), 1, 2, P.red2);
        }
        g.rect(x - 22, 176, 44, 11, P.paper);
        g.text(`NIGHT ${night}`, x, 178, P.red1, {
            align: 'center',
            size: 'sm'
        });
        g.px(x - 10, 175, P.ink3);
        g.px(x + 10, 175, P.ink3);
    }
    lamp(g, x, y, t, on = true) {
        g.rect(x, 16, 1, y - 16, P.ink2);
        const sway = Math.round(Math.sin(t * 0.8) * 1);
        if (on) g.cone(x + sway, y + 5, 14, 96, 96, P.amber3, 0.09);
        g.rect(x - 8 + sway, y, 17, 4, P.green2);
        g.rect(x - 6 + sway, y - 1, 13, 1, P.green3);
        g.rect(x - 7 + sway, y + 4, 15, 1, on ? P.amber4 : P.ink3);
    }
    plaque(g, x, y, text, c, on = true) {
        const w = measure(text) + 12;
        g.rect(x - w / 2, y - 3, w, 13, P.ink0);
        g.frame(x - w / 2, y - 3, w, 13, on ? P.amber1 : P.ink3);
        g.text(text, x, y, on ? c : P.slate, {
            align: 'center'
        });
    }
    table(g, x, w, felt, feltHi) {
        for(let i = 0; i < 9; i++){
            const rw = w - 10 + i;
            g.rect(x - rw / 2, 156 + i, rw, 1, i < 2 ? feltHi : felt);
        }
        g.rect(x - w / 2, 165, w, 4, P.wood2);
        g.rect(x - w / 2, 165, w, 1, P.amber2);
        g.rect(x - w / 2 + 2, 169, w - 4, 8, P.wood1);
        g.rect(x - w / 2 + 6, 177, 4, 12, P.wood0);
        g.rect(x + w / 2 - 10, 177, 4, 12, P.wood0);
        g.rect(x - 2, 177, 4, 14, P.wood0);
    }
    miniSlot(g, x, t, body) {
        g.rect(x - 12, 112, 24, 72, P.ink0);
        g.rect(x - 11, 113, 22, 70, body);
        g.rect(x - 8, 128, 16, 10, P.ink0);
        const on = Math.floor(t * 2) % 2;
        g.rect(x - 7, 129, 4, 8, on ? P.amber2 : P.amber1);
        g.rect(x - 2, 129, 4, 8, P.red1);
        g.rect(x + 3, 129, 4, 8, on ? P.amber1 : P.amber2);
        g.rect(x - 11, 113, 22, 3, P.amber1);
    }
    bigSlot(g, x, t) {
        g.glow(x, 120, 34, P.amber3, 0.06, 3);
        g.rect(x - 19, 98, 38, 86, P.ink0);
        g.rect(x - 18, 99, 36, 84, P.amber1);
        g.rect(x - 16, 101, 32, 80, P.wood1);
        g.rect(x - 18, 96, 36, 4, P.amber2);
        g.rect(x - 14, 92, 28, 4, P.amber2);
        g.rect(x - 8, 88, 16, 4, P.amber3);
        for(let i = 0; i < 12; i++){
            const on = (Math.floor(t * 8) + i) % 3 === 0;
            g.px(x - 17 + i * 3, 97, on ? P.amber4 : P.amber1);
        }
        g.rect(x - 14, 116, 28, 18, P.bone);
        [
            'seven',
            'crown',
            'bell'
        ].forEach((id, i)=>g.sprite(symSprite(id), x - 14 + i * 9 - 4, 116, false, 0.5));
        g.rect(x - 14, 124, 28, 1, P.red3);
        g.rect(x - 12, 144, 24, 6, P.ink0);
        g.rect(x - 10, 160, 20, 10, P.amber0);
        g.rect(x + 19, 118, 3, 4, P.fog);
        g.rect(x + 21, 102, 1, 18, P.fog);
        g.disc(x + 21, 101, 2, P.red3);
    }
}
function buildFloor() {
    return offscreen(WORLD_W, H, (g)=>{
        const R = rng(5);
        g.rect(0, 0, WORLD_W, 34, P.ink0);
        g.rect(0, 16, WORLD_W, 16, P.ink1);
        for(let x = 0; x < WORLD_W; x += 96)g.rect(x, 16, 6, 18, P.ink0);
        g.rect(0, 32, WORLD_W, 2, P.amber1);
        g.rect(0, 34, WORLD_W, 96, P.red0);
        for(let ty = 46; ty < 130; ty += 16)for(let tx = ty / 16 % 2 ? 0 : 12; tx < WORLD_W + 24; tx += 24){
            for(let a = 0; a <= Math.PI; a += Math.PI / 14){
                g.px(tx + Math.cos(a) * 7, ty - Math.sin(a) * 7, P.red1);
                g.px(tx + Math.cos(a) * 4, ty - Math.sin(a) * 4, P.red1);
            }
            g.px(tx, ty - 1, P.amber1);
        }
        g.dither(0, 34, WORLD_W, 18, P.ink0, 8);
        g.dither(0, 110, WORLD_W, 20, P.ink0, 5);
        g.rect(0, 34, 62, 96, P.ink1);
        for(let i = 0; i < 10; i++){
            const sy = 128 - i * 10;
            g.rect(0, sy, 62 - i * 5, 3, P.ink3);
            g.rect(0, sy + 3, 62 - i * 5, 7, P.ink2);
        }
        g.line(62, 120, 12, 30, P.amber1);
        g.line(62, 121, 12, 31, P.wood0);
        g.rect(84, 66, 88, 64, P.ink2);
        g.dither(84, 66, 88, 64, P.dusk, 3);
        g.frame(82, 64, 92, 68, P.amber1);
        for(let r = 0; r < 3; r++)g.rect(86, 84 + r * 14, 84, 2, P.wood2);
        const pw = SPOTS.pawn;
        g.rect(pw - 30, 66, 62, 76, P.ink0);
        g.rect(pw - 26, 70, 54, 70, P.ink1);
        g.dither(pw - 26, 70, 54, 70, P.amber0, 4);
        for(let i = 0; i < 6; i++)g.rect(pw - 20 + i * 8, 100 + R() * 20, 5, 20, [
            P.wood2,
            P.amber1,
            P.ink3
        ][i % 3]);
        g.rect(0, 128, WORLD_W, 24, P.wood1);
        g.rect(0, 128, WORLD_W, 2, P.wood2);
        for(let x = 4; x < WORLD_W; x += 48){
            g.frame(x, 133, 42, 15, P.wood0);
            g.rect(x + 1, 134, 40, 1, P.wood2);
        }
        g.rect(0, 150, WORLD_W, 3, P.wood0);
        let y = 153;
        [
            4,
            5,
            6,
            7,
            8,
            9,
            11,
            13
        ].forEach((h, ri)=>{
            const tw = 12 + ri * 3;
            for(let x = -(ri * 7 % tw); x < WORLD_W; x += tw){
                const odd = Math.floor((x + ri * 7) / tw) % 2 === ri % 2;
                g.rect(x, y, tw, h, odd ? P.ink2 : P.ink1);
            }
            g.rect(0, y, WORLD_W, 1, P.ink0);
            y += h;
        });
        g.dither(0, 153, WORLD_W, 10, P.ink0, 8);
        g.rect(0, 186, WORLD_W, 18, P.red1);
        g.rect(0, 186, WORLD_W, 1, P.amber2);
        g.rect(0, 188, WORLD_W, 1, P.amber1);
        g.rect(0, 203, WORLD_W, 1, P.amber1);
        g.rect(0, 205, WORLD_W, 1, P.amber2);
        for(let x = 0; x < WORLD_W; x += 12){
            g.px(x + 6, 195, P.red2);
            g.px(x + 5, 196, P.red2);
            g.px(x + 7, 196, P.red2);
            g.px(x + 6, 197, P.red2);
        }
    });
}
