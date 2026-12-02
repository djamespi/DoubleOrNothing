import { audio } from '../engine/audio.js';
import { H, W, offscreen } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { FloorScene } from './scenes/floor.js';
import { IntroScene } from './scenes/intro.js';
import { TitleScene } from './scenes/title.js';

export const MENU_BUTTON = [W - 14, 0, 14, 14];

export class PauseMenu {
    #backdrop = null;
    busy = false;
    notice = '';

    get open() {
        return this.#backdrop !== null;
    }

    show(game) {
        this.#backdrop = offscreen(W, H, g => g.sprite(game.g.ctx.canvas, 0, 0));
        audio.select();
    }

    close() {
        this.#backdrop = null;
        this.busy = false;
        this.notice = '';
    }

    draw(game) {
        const g = game.g;
        g.sprite(this.#backdrop, 0, 0);
        g.alpha(0.48, () => g.rect(0, 0, W, H, P.ink0));
        g.alpha(0.9, () => g.panel(76, 29, 232, 158, P.ink1, P.amber2, P.ink3));
        g.text('PAUSED', W / 2, 40, P.amber4, { align: 'center', scale: 2 });
        const disabled = this.busy;
        if (game.button('resume', 101, 62, 182, 21, 'Resume', { tone: 'gold', disabled })) {
            audio.back();
            this.close();
        } else if (game.button('restart', 101, 86, 182, 21, 'Restart game', { disabled })) {
            game.newRun();
            game.go(() => new IntroScene(game));
        } else if (game.button('checkpoint', 101, 110, 182, 21, 'Return to checkpoint', { disabled: disabled || !game.checkpoint })) {
            if (game.restoreCheckpoint(game.checkpoint)) game.go(() => new FloorScene(game, true));
            else this.notice = 'Checkpoint could not be loaded.';
        } else if (game.button('quit', 101, 134, 182, 21, disabled ? 'Saving...' : 'Save and quit', { disabled: disabled || !game.checkpoint })) {
            void this.quit(game);
        }
        g.text(this.notice || 'Checkpoints begin each night.', W / 2, 167, this.notice ? P.red4 : P.fog, { align: 'center' });
    }

    async quit(game) {
        const backdrop = this.#backdrop;
        this.busy = true;
        this.notice = '';
        const { local, cloud } = await game.saves.save(game.checkpoint);
        if (this.#backdrop !== backdrop) return;
        this.busy = false;
        if (!local && !cloud) {
            this.notice = 'Could not save. Try again.';
            return;
        }
        game.go(() => new TitleScene(game));
        game.say(!local ? 'Saved for this tab only.' : cloud ? 'Checkpoint saved.' : 'Saved on this browser.');
    }
}
