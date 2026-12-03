import { audio } from "./engine/audio.js";
import { Gfx } from "./engine/gfx.js";
import { GameRules } from "./dotnet-game-rules.js";
import { Checkpoints } from "./persistence/checkpoints.js";
import { configure } from "./presentation/game-catalog.js";

const sessions = new WeakMap();

export async function start(canvas, session) {
    stop(canvas);
    const context = canvas.getContext("2d");
    if (!context) {
        throw new Error("Canvas 2D is unavailable.");
    }

    const rules = new GameRules(session);
    configure(rules.config);
    const [{ Game }, { TitleScene }] = await Promise.all([
        import("./presentation/game-loop.js"),
        import("./presentation/scenes/title.js")
    ]);
    const saves = new Checkpoints();
    void saves.refresh();
    const game = new Game(new Gfx(context), rules, current => new TitleScene(current), saves);
    game.frame(0);
    game.input.onFirstGesture = () => audio.init();
    const detach = game.input.attach(canvas);
    let frame;
    let lastTime = performance.now();

    function tick(now) {
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        try {
            game.frame(delta);
        } catch (error) {
            console.error(error);
        }
        frame = requestAnimationFrame(tick);
    }

    sessions.set(canvas, () => {
        cancelAnimationFrame(frame);
        detach();
        game.dispose();
        audio.dispose();
    });
    frame = requestAnimationFrame(tick);
    const loadingScreen = canvas.closest("main")?.querySelector("[data-game-loading]");
    loadingScreen?.setAttribute("aria-hidden", "true");
}

export function stop(canvas) {
    sessions.get(canvas)?.();
    sessions.delete(canvas);
}
