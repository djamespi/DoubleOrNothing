const STORAGE_KEY = 'double-or-nothing.checkpoint.v1';
const ENDPOINT = 'https://hdhsnsgmuyhgjpcwjuba.supabase.co/functions/v1/checkpoint';
const PUBLISHABLE_KEY = 'sb_publishable_4H95zNtjRB_mJ-MYlowEZQ_UIBQRKaJ';

function isCheckpoint(value) {
    const snapshot = value?.snapshot;
    return Number.isSafeInteger(value?.revision) && value.revision > 0 &&
        snapshot?.version === 1 && Number.isInteger(snapshot.night) && snapshot.night >= 1 && snapshot.night <= 5;
}

function readLocal() {
    try {
        const record = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (/^[a-f0-9]{64}$/.test(record?.token) && isCheckpoint(record.checkpoint)) return record;
    } catch {
        // Browser storage may be unavailable or contain an older save format.
    }
    return null;
}

function createToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export class Checkpoints {
    #token;
    #checkpoint;

    constructor() {
        const saved = readLocal();
        this.#token = saved?.token;
        this.#checkpoint = saved?.checkpoint;
    }

    get saved() {
        return this.#checkpoint?.snapshot;
    }

    async refresh() {
        if (!this.#token) return;
        try {
            const remote = await (await this.#request('GET')).json();
            const local = readLocal()?.checkpoint;
            this.#accept(local);
            if (this.#accept(remote)) {
                this.#writeLocal();
            } else if (this.#checkpoint && (!isCheckpoint(remote) || this.#checkpoint.revision > remote.revision)) {
                await this.#request('PUT', this.#checkpoint);
            }
        } catch {
            // The last locally stored checkpoint remains available offline.
        }
    }

    async save(snapshot) {
        const stored = readLocal();
        this.#token ??= stored?.token ?? createToken();
        const last = Math.max(this.#checkpoint?.revision ?? 0, stored?.checkpoint?.revision ?? 0);
        const jitter = crypto.getRandomValues(new Uint16Array(1))[0] % 1000;
        const revision = Math.max(last + 1, Date.now() * 1000 + jitter);
        const checkpoint = { revision, snapshot };
        this.#checkpoint = checkpoint;
        const local = this.#writeLocal();
        try {
            await this.#request('PUT', checkpoint);
            return { local, cloud: true };
        } catch {
            return { local, cloud: false };
        }
    }

    #accept(checkpoint) {
        if (!isCheckpoint(checkpoint) || checkpoint.revision <= (this.#checkpoint?.revision ?? 0)) return false;
        this.#checkpoint = checkpoint;
        return true;
    }

    #writeLocal() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: this.#token, checkpoint: this.#checkpoint }));
            return true;
        } catch {
            return false;
        }
    }

    async #request(method, checkpoint) {
        const response = await fetch(ENDPOINT, {
            method,
            headers: {
                apikey: PUBLISHABLE_KEY,
                'Content-Type': 'application/json',
                'X-Checkpoint-Token': this.#token
            },
            body: checkpoint ? JSON.stringify(checkpoint) : undefined,
            signal: AbortSignal.timeout(4500)
        });
        if (!response.ok) throw new Error(`Checkpoint request failed (${response.status})`);
        return response;
    }
}
