import { audio } from '../../engine/audio.js';
import { measure } from '../../engine/font.js';
import { W } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { Street, drawWalker } from '../backdrops.js';
import { FloorScene } from './floor.js';
import { IntroScene } from './intro.js';
export class TitleScene {
    game;
    street = new Street(false);
    t = 0;
    sel = 0;
    awake = false;
    constructor(game){
        this.game = game;
    }
    enter() {
        audio.music('street');
        audio.rain(1, false);
    }
    update(dt) {
        this.t += dt;
        this.street.update(dt, this.game);
        const inp = this.game.input;
        if (!this.awake) {
            if (inp.pressed || inp.key('enter', ' ', 'e')) {
                inp.consume();
                this.awake = true;
                audio.select();
            }
            return;
        }
        if (inp.key('arrowup', 'w')) {
            this.sel = (this.sel + 2) % 3;
            audio.hover();
        }
        if (inp.key('arrowdown', 's')) {
            this.sel = (this.sel + 1) % 3;
            audio.hover();
        }
    }
    choose(i) {
        const game = this.game;
        audio.select();
        if (i === 0) {
            game.newRun();
            game.go(()=>new IntroScene(game));
        } else if (i === 1) {
            game.newRun();
            game.go(()=>new FloorScene(game, true));
        } else {
            audio.toggleMusic();
        }
    }
    draw(g) {
        const t = this.t;
        g.closeup(artwork=>{
            this.street.draw(artwork, t);
            drawWalker(artwork, 140, 166, t, false, 1);
        });
        const y = 22 + Math.round(Math.sin(t * 1.4) * 1);
        g.glow(W / 2, y + 12, 90, P.red2, 0.05, 3);
        g.text('Double Or', W / 2, y - 11, P.amber3, {
            align: 'center',
            outline: P.ink0
        });
        g.text('NOTHING?', W / 2, y + 3, P.red1, {
            scale: 3,
            align: 'center'
        });
        g.text('NOTHING?', W / 2, y, P.red3, {
            scale: 3,
            align: 'center',
            outline: P.ink0
        });
        g.text('A noir gambling survival game', W / 2, y + 28, P.fog, {
            align: 'center',
            outline: P.ink0
        });
        if (!this.awake) {
            if (Math.sin(t * 4) > -0.2) g.text('Click or press any key', W / 2, 128, P.bone, {
                align: 'center',
                outline: P.ink0
            });
            return;
        }
        const items = [
            'Sign the ledger',
            'Skip the story',
            `Music: ${audio.musicOn ? 'on' : 'off'}`
        ];
        items.forEach((label, i)=>{
            const iy = 116 + i * 13;
            const w = measure(label) + 20;
            const x = W / 2 - w / 2;
            const hover = this.game.hot(x, iy - 3, w, 12, `title${i}`);
            if (hover) this.sel = i;
            const on = this.sel === i;
            if (on) {
                g.alpha(0.85, ()=>g.rect(x, iy - 3, w, 12, P.ink0));
                g.text('>', x + 3 + Math.round(Math.sin(t * 8)), iy, P.amber3);
            }
            g.text(label, W / 2, iy, on ? P.amber4 : P.pale, {
                align: 'center',
                outline: on ? null : P.ink0
            });
            if (hover && this.game.input.pressed) {
                this.game.input.consume();
                this.choose(i);
            }
        });
        if (this.game.input.key('enter', ' ', 'e')) this.choose(this.sel);
        g.text('↑↓ Choose · Enter select · M music', W / 2, 205, P.slate, {
            align: 'center',
            outline: P.ink0
        });
    }
}
