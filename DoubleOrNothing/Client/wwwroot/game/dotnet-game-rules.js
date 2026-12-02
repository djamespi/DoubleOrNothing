export class GameRules {
    #session;
    #run;
    #hands = new Map();
    #vig;
    #slots;

    constructor(session) {
        this.#session = session;
        const { run, ...config } = this.json("Bootstrap");
        this.#run = run;
        this.config = config;
    }

    get run() {
        return this.#run;
    }

    call(method, ...args) {
        return this.#session.invokeMethod(method, ...args);
    }

    json(method, ...args) {
        return JSON.parse(this.call(method, ...args));
    }

    change(action, id, amount, note) {
        const { run, value } = this.json("Change", action, id, amount, note);
        this.#run = run;
        return value;
    }

    captureCheckpoint() {
        return this.json("CaptureCheckpoint");
    }

    restoreCheckpoint(snapshot) {
        const restored = this.json("RestoreCheckpoint", JSON.stringify(snapshot));
        if (!restored) return false;
        this.#run = restored;
        return true;
    }

    hand(cards) {
        const ranks = cards.map(card => card.rank);
        const key = ranks.join(",");
        if (!this.#hands.has(key)) {
            if (this.#hands.size >= 256) {
                this.#hands.clear();
            }
            this.#hands.set(key, this.json("BlackjackTotal", ranks));
        }
        return this.#hands.get(key);
    }

    vigFor(night, debt) {
        const key = `${night}:${debt}`;
        if (this.#vig?.key !== key) {
            this.#vig = { key, value: this.call("VigFor", night, debt) };
        }
        return this.#vig.value;
    }

    slots(positions, wager, jackpot) {
        const key = `${positions.join(",")}:${wager}:${jackpot}`;
        if (this.#slots?.key !== key) {
            this.#slots = { key, value: this.json("EvaluateSlots", positions, wager, jackpot) };
        }
        return this.#slots.value;
    }
}
