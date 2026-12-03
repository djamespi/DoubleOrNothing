import { Gfx, PB, offscreen } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
export function drawPerson(g, x, y, o) {
    const f = o.facing;
    const body = o.body ?? P.ink1;
    const rim = o.rim ?? P.amber2;
    const t = o.t ?? 0;
    const walking = o.walk !== undefined;
    const ph = o.walk ?? 0;
    const tall = o.tall ?? 0;
    const shW = o.wide ? 10 : 8;
    const bob = walking ? Math.round(Math.abs(Math.sin(ph)) * 1) : Math.round(Math.sin(t * 1.6) * 0.5 + 0.5) * 0;
    const top = y - 24 - tall - bob;
    x = Math.round(x);
    if (!o.dress) {
        const s = walking ? Math.sin(ph) * 3 : 0;
        g.rect(x - 2 + Math.round(s), y - 7, 2, 7, P.ink0);
        g.rect(x + 1 - Math.round(s), y - 7, 2, 7, body);
        g.rect(x - 3 + Math.round(s), y - 1, 3, 1, P.ink0);
        g.rect(x + 1 - Math.round(s), y - 1, 3, 1, P.ink0);
    } else {
        g.rect(x - 2, y - 4, 1, 4, P.ink0);
        g.rect(x + 1, y - 4, 1, 4, P.ink0);
    }
    const torsoTop = top + 8;
    const hem = o.dress ? y - 4 : y - 6;
    for(let yy = torsoTop; yy < hem; yy++){
        const k = (yy - torsoTop) / (hem - torsoTop);
        let w = Math.round(shW - (o.dress ? 2 : 1) + k * (o.dress ? 6 : 3));
        if (yy < torsoTop + 2) w = shW;
        const sway = walking && k > 0.6 ? Math.round(Math.sin(ph + 1) * 1) * -f : 0;
        const left = x - Math.floor(w / 2) + sway;
        g.rect(left, yy, w, 1, body);
        g.px(f > 0 ? left + w - 1 : left, yy, rim);
    }
    if (o.apron) g.rect(x - 3, torsoTop + 6, 6, hem - torsoTop - 6, P.bone);
    const armSwing = walking ? Math.round(Math.sin(ph + Math.PI) * 2) : 0;
    const ax = f > 0 ? x + Math.floor(shW / 2) - 1 : x - Math.floor(shW / 2);
    if (o.arm === 'cheer') {
        for (const side of [-1, 1]) {
            const shoulder = x + side * 3;
            const hand = x + side * 8;
            g.line(shoulder, torsoTop + 3, hand, torsoTop - 5, body);
            g.line(shoulder + side, torsoTop + 3, hand + side, torsoTop - 5, rim);
            g.rect(hand - 1, torsoTop - 7, 2, 3, P.paper);
        }
    } else if (o.arm === 'table' || o.arm === 'deal') {
        const reach = o.arm === 'deal' ? Math.round(Math.sin(t * 3) * 1.5) : 0;
        g.rect(ax - (f > 0 ? 0 : 3), torsoTop + 3, 4, 2, body);
        g.rect(x - 5 + reach, torsoTop + 8, 10, 2, body);
        g.rect(x - 6 + reach, torsoTop + 8, 2, 2, P.paperDim);
        g.rect(x + 4 + reach, torsoTop + 8, 2, 2, P.paperDim);
    } else {
        g.rect(ax + armSwing * f, torsoTop + 1, 2, 9, body);
        g.px(ax + armSwing * f + (f > 0 ? 1 : 0), torsoTop + 2, rim);
    }
    const hx = x - 2;
    const hy = top + 2;
    g.rect(hx, hy, 5, 6, body);
    g.rect(hx + (f > 0 ? 3 : -1), hy + 3, 2, 1, body);
    g.px(f > 0 ? hx + 4 : hx, hy + 1, rim);
    g.px(f > 0 ? hx + 4 : hx, hy + 2, rim);
    g.px(f > 0 ? hx + 5 : hx - 1, hy + 3, rim);
    g.rect(x - 1, top + 8, 3, 1, body);
    if (o.glasses) {
        const blink = Math.sin(t * 0.7) > 0.96;
        g.px(f > 0 ? hx + 3 : hx + 1, hy + 2, blink ? P.amber4 : P.amber3);
        g.px(f > 0 ? hx + 4 : hx, hy + 2, P.amber3);
    } else {
        g.px(f > 0 ? hx + 3 : hx + 1, hy + 2, P.ink0);
    }
    if (o.hat) {
        g.rect(hx - 2, hy - 1, 9, 1, P.ink0);
        g.rect(hx - 1, hy - 4, 7, 3, P.ink0);
        g.rect(hx - 1, hy - 2, 7, 1, P.red1);
        g.px(f > 0 ? hx + 6 : hx - 2, hy - 1, rim);
    } else if (o.hair === 'bob') {
        g.rect(hx - 1, hy - 1, 7, 3, P.ink0);
        g.rect(f > 0 ? hx - 1 : hx + 4, hy, 2, 6, P.ink0);
        g.px(f > 0 ? hx + 5 : hx - 1, hy, rim);
        g.px(hx + 2, hy - 1, P.red2);
    } else if (o.hair === 'slick') {
        g.rect(hx, hy - 1, 5, 2, P.ink0);
        g.px(f > 0 ? hx + 4 : hx, hy - 1, rim);
    }
    if (o.smoke) {
        const cx = f > 0 ? hx + 6 : hx - 3;
        g.rect(cx, hy + 4, 2, 1, P.bone);
        const lit = Math.sin(t * 2.2) > 0.2;
        g.px(cx + (f > 0 ? 2 : -1), hy + 4, lit ? P.red4 : P.red3);
    }
}
const RIMS = {
    vane: P.amber3,
    you: P.amber2,
    solange: P.pink,
    lucky: P.red3,
    sal: P.teal,
    isaac: P.amber2,
    pearl: P.teal,
    otto: P.green4,
    roux: P.amber3
};
export function portrait(who, t) {
    return offscreen(48, 48, (g)=>{
        const rim = RIMS[who];
        const lady = who === 'solange' || who === 'pearl';
        g.gradient(0, 0, 48, 48, [
            P.ink1,
            P.ink2,
            P.ink3
        ], 4);
        g.glow(lady ? 10 : 38, 12, 22, rim, 0.08);
        const f = who === 'vane' || who === 'isaac' || who === 'otto' ? -1 : 1;
        const cx = 24;
        for(let y = 34; y < 48; y++){
            const w = Math.round(26 + (y - 34) * 1.4) + (who === 'vane' ? 6 : 0);
            g.rect(cx - w / 2, y, w, 1, P.ink0);
            g.px(f > 0 ? cx + w / 2 - 1 : cx - w / 2, y, rim);
        }
        if (!lady) {
            g.rect(cx - 3, 34, 6, 6, P.bone);
            g.rect(cx - 1, 35, 2, 12, who === 'vane' ? P.red2 : who === 'roux' ? P.amber2 : P.ink3);
        } else {
            g.rect(cx - 6, 36, 12, 2, P.amber3);
            for(let i = 0; i < 6; i++)g.px(cx - 5 + i * 2, 37, P.bone);
        }
        g.rect(cx - 4, 28, 8, 7, P.ink0);
        g.rect(cx - 8, 10, 16, 20, P.ink0);
        g.rect(cx - 7, 9, 14, 1, P.ink0);
        g.rect(cx - 6, 30, 12, 2, P.ink0);
        const edge = f > 0 ? cx + 8 : cx - 9;
        g.rect(edge, 17, 1, 6, P.ink0);
        for(let y = 11; y < 30; y++)g.px(f > 0 ? cx + 7 : cx - 8, y, rim);
        g.px(f > 0 ? edge : edge, 18, rim);
        g.px(f > 0 ? edge : edge, 19, rim);
        if (who === 'vane') {
            const glint = Math.sin(t * 1.3) > 0.9 ? P.amber4 : P.amber3;
            g.rect(cx - 7, 16, 6, 2, P.ink3);
            g.rect(cx + 1, 16, 6, 2, P.ink3);
            g.rect(cx - 6, 16, 4, 1, glint);
            g.rect(cx + 2, 16, 4, 1, glint);
            g.rect(cx - 1, 16, 2, 1, P.ink3);
        } else {
            g.px(cx - 4, 17, P.bone);
            g.px(cx + 3, 17, P.bone);
        }
        if (who === 'vane' || who === 'you' || who === 'lucky' || who === 'otto') {
            g.rect(cx - 14, 9, 28, 2, P.ink0);
            g.rect(cx - 10, 1, 20, 8, P.ink0);
            g.rect(cx - 10, 6, 20, 2, who === 'lucky' ? P.amber2 : who === 'otto' ? P.green2 : P.red1);
            g.rect(f > 0 ? cx + 13 : cx - 14, 9, 1, 2, rim);
        } else if (lady) {
            g.rect(cx - 11, 6, 22, 6, P.ink0);
            g.rect(cx - 11, 10, 5, 16, P.ink0);
            g.rect(cx + 6, 10, 5, 16, P.ink0);
            g.px(cx - 4, 7, who === 'pearl' ? P.bone : P.red3);
            g.px(cx - 3, 7, who === 'pearl' ? P.pale : P.red2);
            g.rect(cx - 2, 24, 4, 1, P.red2);
        } else if (who === 'sal' || who === 'isaac' || who === 'roux') {
            g.rect(cx - 8, 8, 16, 3, P.ink0);
            g.rect(cx - 8, 8, 16, 1, who === 'isaac' ? P.fog : P.ink0);
        }
        if (who === 'otto') {
            g.rect(cx - 11, 12, 1, 6, P.amber3);
            g.px(cx - 11, 11, P.red3);
        }
        if (who === 'roux') {
            g.rect(cx + 1, 23, 7, 1, P.ink3);
            g.px(cx + 7, 22, rim);
        }
        if (who === 'vane') {
            g.rect(cx - 15, 25, 7, 2, P.wood2);
            g.px(cx - 16, 25, P.red3);
            g.px(cx - 16, 26, P.amber3);
            const s = Math.floor(t * 4) % 6;
            g.alpha(0.5, ()=>{
                g.px(cx - 17, 22 - s, P.fog);
                g.px(cx - 16, 19 - s, P.fog);
                g.px(cx - 18, 16 - s, P.fog);
            });
        }
        if (who === 'isaac') {
            g.disc(cx + 3, 17, 3, P.ink3);
            g.disc(cx + 3, 17, 2, P.amber3);
        }
        g.frame(0, 0, 48, 48, P.ink0);
    });
}
const SUIT_7 = {
    H: '.##.##.|#######|#######|#######|.#####.|..###..|...#...',
    D: '...#...|..###..|.#####.|#######|.#####.|..###..|...#...',
    S: '...#...|..###..|.#####.|#######|#######|...#...|..###..',
    C: '..###..|..###..|##.#.##|#######|##.#.##|...#...|..###..'
};
const SUIT_5 = {
    H: '##.##|#####|#####|.###.|..#..',
    D: '..#..|.###.|#####|.###.|..#..',
    S: '..#..|.###.|#####|..#..|.###.',
    C: '.###.|.###.|#####|..#..|.###.'
};
function stamp(pb, def, x, y, c) {
    def.split('|').forEach((row, j)=>[
            ...row
        ].forEach((ch, i)=>ch === '#' && pb.set(x + i, y + j, c)));
}
export const CARD_W = 24;
export const CARD_H = 34;
const cardCache = new Map();
export function cardSprite(rank, suit) {
    const key = rank + suit;
    const hit = cardCache.get(key);
    if (hit) return hit;
    const pb = new PB(CARD_W, CARD_H);
    pb.rect(1, 0, CARD_W - 2, CARD_H, P.bone);
    pb.rect(0, 1, CARD_W, CARD_H - 2, P.bone);
    pb.rect(1, CARD_H - 2, CARD_W - 2, 1, P.paper);
    pb.rect(CARD_W - 2, 1, 1, CARD_H - 2, P.paper);
    const red = suit === 'H' || suit === 'D';
    const c = red ? P.red2 : P.ink1;
    let rx = 2;
    for (const ch of rank){
        pb.glyph(ch, rx, 2, c);
        rx += (ch === '1' ? 3 : ch === 'M' || ch === 'W' ? 5 : 4) + 1;
    }
    stamp(pb, SUIT_5[suit], 2, 10, c);
    const face = rank === 'J' || rank === 'Q' || rank === 'K';
    if (face) {
        pb.rect(8, 12, 12, 18, red ? P.red4 : P.pale);
        pb.rect(9, 13, 10, 16, P.bone);
        stamp(pb, SUIT_7[suit], 11, 15, c);
        pb.glyph(rank, 12, 22, c);
    } else {
        stamp(pb, SUIT_7[suit], 10, 17, c);
        if (rank === 'A') {
            stamp(pb, SUIT_7[suit], 10, 17, c);
            pb.rect(9, 25, 9, 1, c);
        }
    }
    const cv = pb.canvas();
    cardCache.set(key, cv);
    return cv;
}
let backCache = null;
export function cardBack() {
    if (backCache) return backCache;
    const pb = new PB(CARD_W, CARD_H);
    pb.rect(1, 0, CARD_W - 2, CARD_H, P.bone);
    pb.rect(0, 1, CARD_W, CARD_H - 2, P.bone);
    pb.rect(2, 2, CARD_W - 4, CARD_H - 4, P.red1);
    for(let y = 3; y < CARD_H - 3; y++)for(let x = 3; x < CARD_W - 3; x++)if ((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) pb.set(x, y, P.red2);
    pb.rect(8, 13, 8, 8, P.red1);
    stamp(pb, SUIT_7.D, 9, 14, P.amber3);
    backCache = pb.canvas();
    return backCache;
}
export const CHIP_COLORS = {
    10: [
        P.pale,
        P.fog,
        P.ink2
    ],
    25: [
        P.red2,
        P.red1,
        P.bone
    ],
    50: [
        P.green3,
        P.green2,
        P.bone
    ],
    100: [
        P.ink3,
        P.ink2,
        P.amber3
    ],
    500: [
        P.amber3,
        P.amber2,
        P.ink1
    ]
};
export function drawChip(g, cx, cy, value, r = 7) {
    const [a, b, c] = CHIP_COLORS[value] ?? CHIP_COLORS[25];
    g.disc(cx, cy + 1, r, P.ink0);
    g.disc(cx, cy, r, a);
    for(let i = 0; i < 8; i++){
        const ang = i / 8 * Math.PI * 2;
        g.px(cx + Math.cos(ang) * (r - 1), cy + Math.sin(ang) * (r - 1), c);
    }
    g.disc(cx, cy, r - 3, b);
    g.disc(cx - 1, cy - 1, 1, a);
}
export function drawChipStack(g, x, y, amount) {
    const denoms = [
        500,
        100,
        50,
        25,
        10
    ];
    let left = amount;
    const chips = [];
    for (const d of denoms){
        while(left >= d && chips.length < 14){
            chips.push(d);
            left -= d;
        }
    }
    if (left > 0 && chips.length < 14) chips.push(10);
    chips.forEach((d, i)=>{
        const [a, b, c] = CHIP_COLORS[d];
        const yy = y - i * 2;
        g.rect(x - 5, yy, 10, 3, b);
        g.rect(x - 6, yy + 1, 12, 1, b);
        g.rect(x - 5, yy, 10, 1, a);
        g.px(x - 3, yy + 1, c);
        g.px(x + 2, yy + 1, c);
        g.rect(x - 5, yy + 3, 10, 1, P.ink0);
    });
}
const PIPS = {
    2: [
        [
            4,
            4
        ],
        [
            10,
            10
        ]
    ],
    3: [
        [
            4,
            4
        ],
        [
            7,
            7
        ],
        [
            10,
            10
        ]
    ],
    4: [
        [
            4,
            4
        ],
        [
            10,
            4
        ],
        [
            4,
            10
        ],
        [
            10,
            10
        ]
    ],
    5: [
        [
            4,
            4
        ],
        [
            10,
            4
        ],
        [
            7,
            7
        ],
        [
            4,
            10
        ],
        [
            10,
            10
        ]
    ],
    6: [
        [
            4,
            3
        ],
        [
            10,
            3
        ],
        [
            4,
            7
        ],
        [
            10,
            7
        ],
        [
            4,
            11
        ],
        [
            10,
            11
        ]
    ]
};
const dieCache = new Map();
export function dieSprite(v, gold = false) {
    const key = `${v}${gold}`;
    const hit = dieCache.get(key);
    if (hit) return hit;
    const pb = new PB(16, 17);
    const skull = v === 1;
    const face = skull ? P.red1 : gold ? P.amber3 : P.bone;
    const side = skull ? P.red0 : gold ? P.amber2 : P.paperDim;
    pb.rect(1, 0, 14, 16, face);
    pb.rect(0, 1, 16, 14, face);
    pb.rect(1, 15, 14, 2, side);
    pb.rect(0, 14, 16, 1, side);
    pb.rect(1, 0, 13, 1, skull ? P.red2 : gold ? P.amber4 : '#fffaf0');
    if (skull) {
        pb.rect(3, 5, 10, 5, P.red3);
        pb.rect(2, 6, 12, 3, P.red3);
        pb.rect(6, 5, 4, 5, P.ink0);
        pb.rect(7, 6, 1, 1, P.red4);
        pb.rect(3, 3, 3, 1, P.red2);
        pb.rect(10, 3, 3, 1, P.red2);
    } else {
        for (const [x, y] of PIPS[v]){
            pb.rect(x, y, 2, 2, gold ? P.amber0 : P.ink1);
        }
    }
    const cv = pb.canvas();
    dieCache.set(key, cv);
    return cv;
}
const symCache = new Map();
export function symSprite(s) {
    const hit = symCache.get(s);
    if (hit) return hit;
    const pb = new PB(18, 18);
    const o = 1;
    if (s === 'seven') {
        pb.glyph('7', 3 + o, 1 + o, P.red2, 2);
        pb.glyph('7', 4 + o, 1 + o, P.red2, 2);
        pb.map((x, y, c)=>y <= 3 + o ? P.red3 : c);
        pb.set(5 + o, 2 + o, P.red4);
    } else if (s === 'crown') {
        pb.rect(2 + o, 8 + o, 12, 5, P.amber3);
        for (const cx of [
            3,
            8,
            13
        ]){
            pb.rows((y)=>{
                const k = (y - 3 - o) / 5;
                const hw = Math.round(k * 2.5);
                return [
                    cx + o - hw,
                    cx + o + hw - (cx === 8 ? 0 : 0)
                ];
            }, P.amber3, 3 + o, 9 + o);
            pb.circle(cx + o + 0.5, 2.5 + o, 1.3, P.amber4);
        }
        pb.rect(2 + o, 12 + o, 12, 2, P.amber2);
        pb.set(5 + o, 10 + o, P.red3);
        pb.set(8 + o, 10 + o, P.teal);
        pb.set(11 + o, 10 + o, P.red3);
        pb.rect(3 + o, 8 + o, 10, 1, P.amber4);
    } else if (s === 'bar') {
        pb.rect(1 + o, 4 + o, 14, 8, P.ink2);
        pb.rect(1 + o, 4 + o, 14, 1, P.amber3);
        pb.rect(1 + o, 11 + o, 14, 1, P.amber3);
        const tiny = {
            B: '##.|#.#|##.|#.#|##.',
            A: '.#.|#.#|###|#.#|#.#',
            R: '##.|#.#|##.|#.#|#.#'
        };
        [
            'B',
            'A',
            'R'
        ].forEach((ch, i)=>stamp(pb, tiny[ch], 3 + o + i * 4, 5 + o, P.amber4));
    } else if (s === 'bell') {
        pb.rows((y)=>{
            const k = (y - 2 - o) / 10;
            const hw = 2 + Math.round(Math.pow(k, 0.7) * 4.5);
            return [
                8 + o - hw,
                7 + o + hw
            ];
        }, P.amber3, 2 + o, 12 + o);
        pb.rect(1 + o, 12 + o, 14, 1, P.amber2);
        pb.circle(8 + o, 14 + o, 1.6, P.amber2);
        pb.rect(7 + o, 1 + o, 2, 1, P.amber2);
        pb.rect(5 + o, 4 + o, 1, 6, P.amber4);
    } else if (s === 'gem') {
        pb.rows((y)=>{
            if (y < 3 + o) return null;
            if (y <= 6 + o) {
                const hw = 4 + (y - 3 - o);
                return [
                    8 + o - hw,
                    7 + o + hw
                ];
            }
            const hw = 7 - Math.round((y - 6 - o) * 0.9);
            return hw < 0 ? null : [
                8 + o - hw,
                7 + o + hw
            ];
        }, P.teal, 3 + o, 15 + o);
        pb.rect(4 + o, 6 + o, 8, 1, '#9ef0e8');
        pb.line(5 + o, 4 + o, 7 + o, 12 + o, '#9ef0e8');
        pb.rect(5 + o, 3 + o, 6, 1, '#d8fffb');
    } else if (s === 'cherry') {
        pb.line(5 + o, 9 + o, 9 + o, 2 + o, P.green3);
        pb.line(11 + o, 10 + o, 9 + o, 2 + o, P.green3);
        pb.rect(9 + o, 1 + o, 4, 2, P.green4);
        pb.circle(4.5 + o, 11.5 + o, 3.4, P.red2);
        pb.circle(11.5 + o, 12 + o, 3.4, P.red2);
        pb.set(3 + o, 10 + o, P.red4);
        pb.set(10 + o, 11 + o, P.red4);
    } else if (s === 'clover') {
        for (const [cx, cy] of [
            [
                8,
                4
            ],
            [
                4.5,
                7.5
            ],
            [
                11.5,
                7.5
            ],
            [
                8,
                11
            ]
        ])pb.circle(cx + o, cy + o, 3, P.green3);
        pb.circle(8 + o, 7.5 + o, 1.5, P.green2);
        pb.line(8 + o, 13 + o, 11 + o, 16 + o, P.green2);
        pb.set(7 + o, 3 + o, P.green4);
        pb.set(4 + o, 6 + o, P.green4);
    }
    pb.outline(P.ink0);
    const cv = pb.canvas();
    symCache.set(s, cv);
    return cv;
}
const iconCache = new Map();
export function icon(id) {
    const hit = iconCache.get(id);
    if (hit) return hit;
    const pb = new PB(9, 9);
    switch(id){
        case 'coin':
            pb.circle(4.5, 4.5, 4, P.amber3);
            pb.circle(4.5, 4.5, 2.6, P.amber2);
            pb.rect(4, 2, 1, 5, P.amber4);
            break;
        case 'ledger':
            pb.rect(1, 1, 7, 7, P.red2);
            pb.rect(1, 1, 1, 7, P.red1);
            pb.rect(3, 3, 4, 1, P.amber3);
            pb.rect(3, 5, 3, 1, P.red3);
            break;
        case 'moon':
            pb.circle(4.5, 4.5, 3.8, P.pale);
            pb.circle(6.2, 3.4, 3.2, '');
            pb.map((_, __, c)=>c === '' ? null : c);
            break;
        case 'sun':
            pb.circle(4.5, 4.5, 2.8, P.amber3);
            [
                [
                    4,
                    0
                ],
                [
                    4,
                    8
                ],
                [
                    0,
                    4
                ],
                [
                    8,
                    4
                ]
            ].forEach(([x, y])=>pb.set(x, y, P.amber4));
            break;
        case 'flame':
            pb.rows((y)=>y < 1 ? null : [
                    4 - Math.round(y / 8 * 3),
                    4 + Math.round(y / 8 * 3)
                ], P.red3, 1, 8);
            pb.rows((y)=>y < 4 ? null : [
                    4 - Math.round((y - 3) / 5 * 1.6),
                    4 + Math.round((y - 3) / 5 * 1.6)
                ], P.amber3, 4, 8);
            pb.set(4, 0, P.red3);
            break;
        case 'sleeve':
            pb.rect(1, 3, 7, 3, P.bone);
            pb.rect(2, 2, 5, 5, P.bone);
            pb.rect(3, 3, 3, 3, P.teal);
            pb.set(4, 4, P.ink0);
            break;
        case 'die':
            pb.rect(1, 1, 7, 7, P.bone);
            [
                [
                    2,
                    2
                ],
                [
                    6,
                    2
                ],
                [
                    4,
                    4
                ],
                [
                    2,
                    6
                ],
                [
                    6,
                    6
                ]
            ].forEach(([x, y])=>pb.set(x, y, P.ink1));
            break;
        case 'magnet':
            pb.rect(1, 1, 2, 6, P.red2);
            pb.rect(6, 1, 2, 6, P.red2);
            pb.rect(1, 6, 7, 2, P.red2);
            pb.rect(1, 1, 2, 2, P.pale);
            pb.rect(6, 1, 2, 2, P.pale);
            break;
        case 'marker':
            pb.rows((y)=>[
                    4 - (4 - Math.abs(4 - y)),
                    4 + (4 - Math.abs(4 - y))
                ], P.red3, 0, 9);
            pb.rect(3, 3, 3, 3, P.amber4);
            break;
        case 'second-chance':
            pb.rect(1, 2, 5, 7, P.teal);
            pb.rect(3, 0, 5, 7, P.bone);
            pb.rect(5, 2, 1, 3, P.red2);
            pb.rect(4, 3, 3, 1, P.red2);
            break;
        case 'track-ticket':
            pb.rect(0, 2, 9, 5, P.amber3);
            pb.set(0, 4, null);
            pb.set(8, 4, null);
            pb.rect(2, 3, 1, 3, P.wood2);
            pb.rect(4, 3, 3, 1, P.bone);
            pb.rect(4, 5, 2, 1, P.wood2);
            break;
        case 'green-token':
            pb.circle(4.5, 4.5, 4, P.green3);
            pb.circle(4.5, 4.5, 2.6, P.green2);
            pb.rect(3, 2, 3, 5, P.green4);
            pb.rect(4, 3, 1, 3, P.green2);
            break;
        case 'note':
            pb.rect(5, 0, 1, 7, P.pale);
            pb.rect(5, 0, 3, 1, P.pale);
            pb.rect(6, 1, 2, 1, P.pale);
            pb.circle(4, 7, 1.8, P.pale);
            break;
        case 'speaker':
            pb.rect(1, 3, 2, 3, P.pale);
            pb.rows((y)=>[
                    3,
                    3 + (3 - Math.abs(4 - y) > 0 ? 1 : 0) + (Math.abs(4 - y) < 3 ? 1 : 0)
                ], P.pale, 1, 8);
            pb.set(6, 3, P.pale);
            pb.set(6, 5, P.pale);
            pb.set(7, 2, P.pale);
            pb.set(7, 6, P.pale);
            break;
        case 'watch':
            pb.circle(4.5, 5, 3.6, P.amber3);
            pb.circle(4.5, 5, 2.6, P.bone);
            pb.rect(4, 0, 1, 2, P.amber3);
            pb.rect(4, 3, 1, 3, P.ink1);
            pb.set(5, 5, P.ink1);
            break;
        case 'ring':
            pb.circle(4.5, 5.5, 3.5, P.pale);
            pb.circle(4.5, 5.5, 2, '');
            pb.map((_, __, c)=>c === '' ? null : c);
            pb.rect(3, 0, 3, 2, P.teal);
            break;
        case 'keys':
            pb.circle(2.5, 3.5, 2.4, P.amber3);
            pb.set(2, 3, null);
            pb.rect(4, 3, 5, 1, P.amber3);
            pb.rect(7, 4, 1, 2, P.amber3);
            pb.rect(5, 4, 1, 1, P.amber3);
            break;
    }
    const cv = pb.canvas();
    iconCache.set(id, cv);
    return cv;
}
