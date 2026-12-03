import { audio } from '../engine/audio.js';
import { Gfx, H, W, offscreen } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawButton } from './button-view.js';
import { EpilogueArt, progress } from './epilogue-art.js';
import { Dialogue } from './overlays.js';

export const EPILOGUE_SKIP = [310, 2, 68, 13];
const FRAME_RATE = 12;
const FRAME_DURATION = 1 / FRAME_RATE;
const STREET_DURATION = 4.4;
const lastFrame = shot => Math.ceil(shot.duration * FRAME_RATE) - 1;
const HEIRLOOM_LINES = {
    watch: "My father's watch. I still reach for it.",
    ring: 'I still feel the band on my hand.',
    keys: 'My hand still goes to that empty pocket.'
};
const LOSS_OPENINGS = {
    bankrupt: {
        draw: (art, g, t)=>art.drawBust(g, t),
        caption: 'No chips. Nothing left to pawn.',
        cues: [[1.13, ()=>audio.chip(0.75)]]
    },
    missed: {
        draw: (art, g, t)=>art.drawMissed(g, t),
        caption: 'Dawn came before I had the vig.',
        cues: [
            [0.25, ()=>audio.tick()],
            [0.95, ()=>audio.tone(196, 0.85, { type: 'sine', vol: 0.045, verb: 0.35 })],
            [1.25, ()=>audio.paper()]
        ]
    },
    deadline: {
        draw: (art, g, t)=>art.drawDeadline(g, t),
        caption: 'The fifth night was over. The balance was still there.',
        cues: [[0.25, ()=>audio.paper()], [1.48, ()=>audio.nz(0.22, 0.04, 'bandpass', 1650)]]
    }
};

function makeShots(run, win) {
    const stairs = {
        id: 'stairs', duration: 3.75, draw: (art, g, t)=>art.drawStairs(g, t),
        impact: win ? { at: 1.84, duration: 0.13, strength: 1 } : { at: 1.16, duration: 0.2, strength: 2 },
        cues: win ? [
            [0.63, ()=>audio.unlock()],
            [1.38, ()=>audio.door()],
            [1.84, ()=>audio.chain()],
            [2.13, ()=>audio.step()], [2.61, ()=>audio.step()], [3.07, ()=>audio.step()]
        ] : [
            [0.78, ()=>audio.chain()],
            [1.16, ()=>audio.lock()]
        ]
    };
    const street = {
        id: 'street', duration: STREET_DURATION, draw: (art, g, t)=>art.drawStreet(g, t, STREET_DURATION),
        cues: win ? [
            [0, ()=>{ audio.music('dawn'); audio.rain(0.48, false); }],
            [0.92, ()=>audio.rain(0.23, false)], [2.14, ()=>audio.rain(0, false)],
            [2.68, ()=>audio.step()], [3.38, ()=>audio.step()]
        ] : [[0, ()=>audio.rain(0.72, false)]]
    };

    if (win) {
        const lost = run.heirlooms.find(item=>item.pawned && HEIRLOOM_LINES[item.id]);
        const shots = [
            { id: 'office', duration: 1.85, draw: (art, g, t)=>art.drawOffice(g, t) },
            {
                id: 'release', duration: 3.55, draw: (art, g, t)=>art.drawRelease(g, t),
                dialogue: { at: 0.84, who: 'vane', text: "You don't owe me another night." },
                impact: { at: 0.52, duration: 0.18, strength: 2 },
                cues: [[0.52, ()=>audio.stamp()], [1.67, ()=>audio.paper()]]
            },
            {
                id: 'burn', duration: 4.13, draw: (art, g, t)=>art.drawBurn(g, t),
                cues: [[0.73, ()=>audio.nz(0.85, 0.06, 'bandpass', 1350)], [2.05, ()=>audio.nz(0.65, 0.03, 'bandpass', 950)]]
            }
        ];
        if (lost) shots.push({
            id: 'heirloom', duration: 2.15, draw: (art, g, t)=>art.drawHeirloom(g, t, lost.id),
            dialogue: { at: 0.35, text: HEIRLOOM_LINES[lost.id] }
        });
        return [...shots, stairs, street];
    }

    const opening = LOSS_OPENINGS[run.ending] ?? LOSS_OPENINGS.missed;
    return [
        {
            id: 'loss', duration: 3.35, draw: opening.draw,
            dialogue: { at: 0.85, text: opening.caption }, cues: opening.cues
        },
        {
            id: 'close', duration: 3.35, draw: (art, g, t)=>art.drawClosed(g, t),
            dialogue: { at: 1.05, who: 'vane', text: 'The tables are closed. Your account is still open.' },
            cues: [[0.37, ()=>audio.paper()], [1.19, ()=>audio.stamp()]]
        },
        {
            id: 'hall', duration: 3.5, draw: (art, g, t)=>art.drawHall(g, t),
            cues: [0.67, 1.32, 1.97, 2.62].map(time=>[time, ()=>audio.tick()])
        },
        stairs,
        street
    ];
}

export class Epilogue {
    index = 0;
    cueIndex = 0;
    time = 0;
    frame = 0;
    renderedShot = null;
    renderedFrame = -1;
    dialogue = null;
    done = false;

    constructor(game, win) {
        this.game = game;
        this.win = win;
        this.title = win ? 'THE LEDGER BURNS' : 'INK IN THE RED';
        this.art = new EpilogueArt(game.run, win);
        this.shots = makeShots(game.run, win);
        this.canvas = offscreen(W, H, ()=>{});
        this.graphics = new Gfx(this.canvas.getContext('2d'));
    }
    enter() {
        audio.music(this.win ? 'office' : 'ruin');
        audio.rain(this.win ? 0.42 : 0.58, true);
    }
    finish() {
        this.done = true;
    }
    update(dt) {
        let remaining = dt;
        while (remaining > 0 && !this.done) {
            const shot = this.shots[this.index];
            const step = Math.min(remaining, shot.duration - this.time);
            this.time += step;
            remaining -= step;
            const frame = Math.min(Math.floor(this.time * FRAME_RATE), lastFrame(shot));
            while (this.frame < frame) {
                this.frame++;
                this.art.update(shot.id, FRAME_DURATION);
            }
            if (shot.dialogue && this.time >= shot.dialogue.at) {
                this.dialogue ??= new Dialogue([shot.dialogue], { autoplay: true });
                const typingTime = Math.min(step, this.time - shot.dialogue.at);
                this.dialogue.update(typingTime, this.game);
            }
            const cues = shot.cues ?? [];
            while (this.cueIndex < cues.length && this.time >= cues[this.cueIndex][0]) {
                const [, play] = cues[this.cueIndex++];
                play(this.game);
            }
            if (this.time >= shot.duration) {
                this.index++;
                this.time = 0;
                this.cueIndex = 0;
                this.frame = 0;
                this.dialogue = null;
                if (this.index === this.shots.length) this.finish();
            }
        }
    }
    drawShot(g, shot, frame) {
        if (this.renderedShot !== shot || this.renderedFrame !== frame) {
            const view = this.graphics;
            const time = frame * FRAME_DURATION;
            view.rect(0, 0, W, H, P.ink0);
            const impact = shot.impact;
            view.ctx.save();
            if (impact && time >= impact.at && time < impact.at + impact.duration) {
                view.ctx.translate(frame % 2 ? -impact.strength : impact.strength, frame % 2);
            }
            shot.draw(this.art, view, time);
            view.ctx.restore();
            const out = shot.id === 'street' ? 1 : 1 - progress(time, shot.duration - 0.24, shot.duration);
            const visibility = progress(time, 0, 0.29) * out;
            view.dither(0, 0, W, H, P.ink0, (1 - visibility) * 16);
            this.renderedShot = shot;
            this.renderedFrame = frame;
        }
        g.sprite(this.canvas, 0, 0);
    }
    drawFinalShot(g) {
        const shot = this.shots.at(-1);
        this.drawShot(g, shot, lastFrame(shot));
    }
    draw(g, skipHover, skipPressed) {
        if (this.done) return;
        const shot = this.shots[this.index];
        this.drawShot(g, shot, this.frame);
        g.rect(0, 0, W, 16, P.ink0);
        g.rect(0, H - 10, W, 10, P.ink0);
        g.text(this.title, 8, 6, this.win ? P.amber3 : P.red4, { size: 'sm' });
        if (this.time < shot.duration - 0.24) this.dialogue?.draw(g, this.frame * FRAME_DURATION);
        drawButton(g, ...EPILOGUE_SKIP, 'Skip', { key: 'escape', cap: 'ESC', hover: skipHover, pressed: skipPressed });
    }
}
