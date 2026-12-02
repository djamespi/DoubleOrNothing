import { audio } from '../../engine/audio.js';
import { H, W, clamp } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { Office, Street, drawWalker } from '../backdrops.js';
import { drawPerson } from '../art.js';
import { money } from '../game-catalog.js';
import { TitleScene } from './title.js';
export class EndingScene {
    game;
    t = 0;
    street = null;
    office = null;
    win;
    constructor(game){
        this.game = game;
        this.win = game.run.ending === 'free';
        if (this.win) this.street = new Street(true);
        else this.office = new Office(false);
    }
    enter() {
        audio.music(this.win ? 'dawn' : 'ruin');
        audio.rain(this.win ? 0 : 0.8, !this.win);
        if (this.win) {
            audio.jackpot();
            this.game.coinBurst(W / 2, 60, 80);
        }
    }
    update(dt) {
        this.t += dt;
        this.street?.update(dt, this.game);
        this.office?.update(dt);
        if (this.t > 2 && (this.game.input.key('enter', ' ') || this.game.input.pressed)) {
            this.game.input.consume();
            audio.select();
            this.game.go(()=>new TitleScene(this.game));
        }
    }
    draw(g) {
        const r = this.game.run;
        const t = this.t;
        if (this.win) {
            const x = 192 + t * 18;
            g.closeup(artwork=>{
                this.street.draw(artwork, t);
                drawWalker(artwork, x, 166, t, x < 420, 1, P.amber4);
            });
            if (Math.random() < 0.05) this.game.burst(Math.random() * W, 0, 3, [
                P.amber3,
                P.bone
            ], 0.5, 0.03);
        } else {
            g.closeup(artwork=>{
                this.office.draw(artwork, t, 'angry');
                artwork.alpha(0.35, ()=>artwork.rect(0, 0, W, H, P.red0));
                drawPerson(artwork, 60, 210, {
                    facing: 1,
                    t,
                    apron: true,
                    hair: 'slick',
                    rim: P.red3,
                    arm: 'deal'
                });
            });
        }
        const k = clamp(t * 1.2, 0, 1);
        g.alpha(k, ()=>{
            g.rect(0, 0, W, 16, P.ink0);
            g.alpha(0.75, ()=>g.rect(40, 26, W - 80, 118, P.ink0));
            const title = this.win ? 'THE LEDGER BURNS' : 'INK IN THE RED';
            g.text(title, W / 2, 34, this.win ? P.amber4 : P.red3, {
                scale: 2,
                align: 'center',
                shadow: this.win ? P.amber1 : P.red0
            });
            const why = r.ending === 'free' ? 'Vane torches your note. The door opens onto a dry sunrise.' : r.ending === 'bankrupt' ? 'No cash. Nothing left to pawn. Vane hands you an apron.' : r.ending === 'deadline' ? "Five sunrises. The debt still stands. So do Vane's boys." : 'Short on the vig. Vane does not accept excuses.';
            g.text(why, W / 2, 54, P.bone, {
                align: 'center'
            });
            const stats = [
                [
                    'Nights',
                    `${r.night} / ${r.maxNights}`
                ],
                [
                    'Hands played',
                    String(r.played)
                ],
                [
                    'Biggest win',
                    money(r.biggest)
                ],
                [
                    'Best streak',
                    `${r.bestStreak}`
                ],
                [
                    'Heirlooms kept',
                    `${r.heirlooms.filter((h)=>!h.pawned).length} / 3`
                ],
                [
                    this.win ? 'Walked out with' : 'Debt remaining',
                    this.win ? money(r.cash) : money(r.debt)
                ]
            ];
            stats.forEach(([a, b], i)=>{
                const y = 70 + i * 11;
                g.text(a, 110, y, P.fog);
                g.text(b, 274, y, this.win ? P.amber3 : P.red4, {
                    align: 'right'
                });
                g.rect(110, y + 8, 164, 1, P.ink2);
            });
            if (t > 2 && Math.sin(t * 4) > -0.3) g.text('Press Enter or click to play again', W / 2, 152, P.pale, {
                align: 'center',
                outline: P.ink0
            });
        });
    }
}
