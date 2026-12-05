import { TABLE_TRACKS } from './table-music.js';

const TRACKS = {
    street: {
        bpm: 72,
        swing: 0.6,
        chords: [
            'A3 C4 E4 G4 B4',
            'F3 A3 C4 E4',
            'D3 F3 A3 C4 E4',
            'E3 G#3 B3 D4 F4'
        ],
        melody: [
            'E5 - - - C5 - B4 -',
            'A4 - - - - - . .',
            'F5 - E5 - D5 - C5 -',
            'B4 - - - G#4 - - -'
        ],
        bass: 'half',
        drums: 'brush',
        comp: 'pad',
        lead: 'pulse',
        improvise: true,
        leadVol: 0.05
    },
    parlor: {
        bpm: 116,
        swing: 0.64,
        chords: [
            'E3 G3 A#3 D4',
            'A3 C#4 E4 G4',
            'D3 F3 A3 C4',
            'D3 F3 A3 C4',
            'G3 A#3 D4 F4',
            'C3 E3 G3 A#3',
            'F3 A3 C4 E4',
            'A3 C#4 E4 G4'
        ],
        melody: [
            '. . E5 G5 A#5 - A5 G5',
            'C#5 - E5 - . G5 F5 E5',
            'D5 - - - . . A4 C5',
            'D5 F5 A5 - G5 F5 D5 .',
            '. . A#4 D5 F5 - E5 D5',
            'E5 - G5 - A#5 A5 G5 E5',
            'F5 - - - E5 - C5 A4',
            'C#5 - E5 G5 A5 - . .'
        ],
        bass: 'walk',
        drums: 'jazz',
        comp: 'charleston',
        lead: 'pulse',
        improvise: true,
        leadVol: 0.045
    },
    office: {
        bpm: 84,
        swing: 0.5,
        chords: [
            'C3 D#3 G3 C4',
            'G#2 C3 D#3 G3',
            'F3 G#3 C4 D#4',
            'G3 B3 D4 F4'
        ],
        melody: [
            'G5 - - - . . . .',
            'G#5 - - - G5 - - -',
            'F5 - - - G#5 - - -',
            'G5 - - - B4 - - -'
        ],
        bass: 'root',
        drums: 'tick',
        comp: 'arp',
        lead: 'bell',
        improvise: false,
        leadVol: 0.06
    },
    dawn: {
        bpm: 96,
        swing: 0.56,
        chords: [
            'C3 E3 G3 B3',
            'A2 C3 E3 G3',
            'D3 F3 A3 C4',
            'G3 B3 D4 F4'
        ],
        melody: [
            'E5 - G5 - B5 - A5 G5',
            'E5 - - - C5 D5 E5 -',
            'F5 - A5 - C6 - B5 A5',
            'G5 - - - . . D5 -'
        ],
        bass: 'walk',
        drums: 'brush',
        comp: 'charleston',
        lead: 'pulse',
        improvise: true,
        leadVol: 0.05
    },
    ruin: {
        bpm: 58,
        swing: 0.5,
        chords: [
            'C3 D#3 G3',
            'C3 D#3 G3',
            'G#2 C3 D#3 G3',
            'G2 B2 D3 F3'
        ],
        melody: [
            'C5 - - - . . . .',
            'D#5 - - - D5 - - -',
            'C5 - - - . . G4 -',
            'B4 - - - - - - -'
        ],
        bass: 'root',
        drums: 'none',
        comp: 'pad',
        lead: 'bell',
        improvise: false,
        leadVol: 0.05
    },
    ...TABLE_TRACKS
};
const NOTE_BASE = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
};
function midi(n) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
    if (!m) return 60;
    return 12 * (Number(m[3]) + 1) + NOTE_BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (m)=>440 * Math.pow(2, (m - 69) / 12);
class AudioEngine {
    ctx = null;
    master;
    musicBus;
    sfxBus;
    verb;
    verbSend;
    musicReverb;
    delaySend;
    noiseBuf;
    pulse;
    pulseThin;
    rainGain = null;
    rainFilter = null;
    musicOn = true;
    sfxOn = true;
    want = null;
    track = null;
    seqStep = 0;
    loop = 0;
    nextTime = 0;
    timer = null;
    musicTimer = null;
    lastLead = 74;
    rainLevel = 0;
    rainMuffled = false;
    dispose() {
        if (this.timer !== null) window.clearInterval(this.timer);
        if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
        this.timer = null;
        this.musicTimer = null;
        const context = this.ctx;
        this.ctx = null;
        this.track = null;
        this.want = null;
        if (context) void context.close().catch(console.error);
    }
    init() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0.85;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 3;
        this.master.connect(comp);
        comp.connect(ctx.destination);
        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = this.musicOn ? 0.9 : 0;
        this.musicBus.connect(this.master);
        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = this.sfxOn ? 0.8 : 0;
        this.sfxBus.connect(this.master);
        this.verb = ctx.createConvolver();
        const len = Math.floor(ctx.sampleRate * 2.6);
        const ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for(let ch = 0; ch < 2; ch++){
            const d = ir.getChannelData(ch);
            for(let i = 0; i < len; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
        }
        this.verb.buffer = ir;
        const verbOut = ctx.createGain();
        verbOut.gain.value = 0.55;
        this.verb.connect(verbOut);
        verbOut.connect(this.master);
        this.verbSend = ctx.createGain();
        this.verbSend.gain.value = 1;
        this.verbSend.connect(this.verb);
        this.musicReverb = ctx.createConvolver();
        this.musicReverb.buffer = ir;
        const musicReverbOut = ctx.createGain();
        musicReverbOut.gain.value = 0.55;
        this.musicReverb.connect(musicReverbOut);
        musicReverbOut.connect(this.musicBus);
        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.31;
        const fb = ctx.createGain();
        fb.gain.value = 0.32;
        const dlp = ctx.createBiquadFilter();
        dlp.type = 'lowpass';
        dlp.frequency.value = 1800;
        this.delaySend = ctx.createGain();
        this.delaySend.gain.value = 1;
        this.delaySend.connect(delay);
        delay.connect(dlp);
        dlp.connect(fb);
        fb.connect(delay);
        dlp.connect(this.musicBus);
        this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const nd = this.noiseBuf.getChannelData(0);
        for(let i = 0; i < nd.length; i++)nd[i] = Math.random() * 2 - 1;
        this.pulse = this.makePulse(0.25);
        this.pulseThin = this.makePulse(0.125);
        this.setupRain();
        this.timer = window.setInterval(()=>this.schedule(), 25);
        if (this.want) this.startTrack(this.want);
    }
    makePulse(duty) {
        const n = 40;
        const real = new Float32Array(n);
        const imag = new Float32Array(n);
        for(let i = 1; i < n; i++)real[i] = 4 / (i * Math.PI) * Math.sin(i * Math.PI * duty);
        return this.ctx.createPeriodicWave(real, imag);
    }
    setupRain() {
        const ctx = this.ctx;
        const len = ctx.sampleRate * 4;
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for(let ch = 0; ch < 2; ch++){
            const d = buf.getChannelData(ch);
            let b = 0;
            for(let i = 0; i < len; i++){
                const w = Math.random() * 2 - 1;
                b = 0.97 * b + 0.03 * w;
                d[i] = b * 3 + w * 0.15 + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 1.6 : 0);
            }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        this.rainFilter = ctx.createBiquadFilter();
        this.rainFilter.type = 'lowpass';
        this.rainFilter.frequency.value = 2400;
        this.rainGain = ctx.createGain();
        this.rainGain.gain.value = 0;
        src.connect(this.rainFilter);
        this.rainFilter.connect(this.rainGain);
        this.rainGain.connect(this.sfxBus);
        src.start();
        this.applyRain();
    }
    rain(level, muffled) {
        this.rainLevel = level;
        this.rainMuffled = muffled;
        this.applyRain();
    }
    applyRain() {
        if (!this.ctx || !this.rainGain || !this.rainFilter) return;
        const t = this.ctx.currentTime;
        this.rainGain.gain.setTargetAtTime(this.rainLevel * 0.22, t, 0.6);
        this.rainFilter.frequency.setTargetAtTime(this.rainMuffled ? 420 : 2600, t, 0.4);
    }
    music(id) {
        if (this.want === id) return;
        this.want = id;
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const gain = this.musicBus.gain;
        gain.cancelScheduledValues(t);
        gain.setValueAtTime(this.musicOn ? gain.value : 0, t);
        gain.linearRampToValueAtTime(0, t + 0.35);
        if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
        this.musicTimer = window.setTimeout(()=>{
            this.musicTimer = null;
            this.startTrack(id);
        }, 380);
    }
    startTrack(id) {
        if (!this.ctx) return;
        this.track = TRACKS[id];
        this.seqStep = 0;
        this.loop = 0;
        this.nextTime = this.ctx.currentTime + 0.08;
        const t = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(t);
        this.musicBus.gain.setValueAtTime(0, t);
        this.musicBus.gain.linearRampToValueAtTime(this.musicOn ? 0.9 : 0, t + 0.6);
    }
    toggleMusic() {
        this.musicOn = !this.musicOn;
        if (this.ctx && (!this.musicOn || this.musicTimer === null)) {
            const t = this.ctx.currentTime;
            this.musicBus.gain.cancelScheduledValues(t);
            this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.9 : 0, t, 0.1);
        }
        return this.musicOn;
    }
    toggleSfx() {
        this.sfxOn = !this.sfxOn;
        if (this.ctx) this.sfxBus.gain.setTargetAtTime(this.sfxOn ? 0.8 : 0, this.ctx.currentTime, 0.05);
        return this.sfxOn;
    }
    schedule() {
        const ctx = this.ctx;
        const tr = this.track;
        if (!ctx || !tr) return;
        const beat = 60 / tr.bpm;
        const stepsPerBar = tr.stepsPerBar ?? 8;
        while(this.nextTime < ctx.currentTime + 0.14){
            const s = this.seqStep % stepsPerBar;
            const bar = Math.floor(this.seqStep / stepsPerBar) % tr.chords.length;
            const off = s % 2 === 1;
            const beatStart = this.nextTime - (off ? beat * tr.swing : 0);
            this.playStep(tr, bar, s, this.nextTime, beat);
            if (off) this.nextTime = beatStart + beat;
            else this.nextTime = this.nextTime + beat * tr.swing;
            this.seqStep++;
            if (this.seqStep % (stepsPerBar * tr.chords.length) === 0) this.loop++;
        }
    }
    playStep(tr, bar, s, t, beat) {
        const chord = tr.chords[bar].split(' ').map(midi);
        const next = tr.chords[(bar + 1) % tr.chords.length].split(' ').map(midi);
        const root = chord[0] - 12;
        if (tr.drums === 'jazz') {
            if ([
                0,
                2,
                3,
                4,
                6,
                7
            ].includes(s)) this.hat(t, s % 2 ? 0.025 : 0.04, 0.22, 7500);
            if (s === 2 || s === 6) this.hat(t, 0.05, 0.04, 4200);
            if (s === 0) this.kick(t, 0.12);
            if (s === 5 && Math.random() < 0.35) this.snare(t, 0.035);
        } else if (tr.drums === 'brush') {
            if (s === 2 || s === 6) this.snare(t, 0.045);
            if (s % 2 === 0) this.hat(t, 0.018, 0.14, 6500);
            if (s === 0) this.kick(t, 0.09);
        } else if (tr.drums === 'tick') {
            this.hat(t, s % 2 ? 0.012 : 0.022, 0.03, 9000);
            if (s === 0) this.kick(t, 0.14);
        }
        if (tr.bass === 'walk' && s % 2 === 0) {
            const q = s / 2;
            const notes = [
                root,
                chord[1] - 12,
                chord[2] - 12,
                next[0] - 12 + (Math.random() < 0.5 ? -1 : 1)
            ];
            this.bassNote(t, notes[q], beat * 0.9);
        } else if (tr.bass === 'half' && (s === 0 || s === 4)) {
            this.bassNote(t, s === 0 ? root : chord[2] - 12, beat * 1.9, tr.bassVol);
        } else if (tr.bass === 'root' && s === 0) {
            this.bassNote(t, root, beat * (tr.stepsPerBar ?? 8) / 2 * 0.9, tr.bassVol);
        }
        if (tr.chordSteps?.includes(s)) {
            this.keys(t, [chord[1], chord[3]], beat * 0.6, 0.026, 0.1);
        } else if (tr.comp === 'charleston' && (s === 0 || s === 3)) {
            this.keys(t, chord.slice(1), s === 0 ? beat * 0.6 : beat * 0.9, s === 0 ? 0.035 : 0.045);
        } else if (tr.comp === 'pad' && s === 0) {
            this.keys(t, chord, beat * 3.8, 0.03);
        } else if (tr.comp === 'arp') {
            const n = chord[s % chord.length] + (s >= 4 ? 12 : 0);
            this.pluck(t, n, beat * 0.45, 0.028);
        }
        const improvLoop = tr.improvise && this.loop % 2 === 1;
        if (!improvLoop) {
            const toks = tr.melody[bar].split(' ');
            const tok = toks[s];
            if (tok && tok !== '-' && tok !== '.') {
                let len = 1;
                while(toks[s + len] === '-')len++;
                const m = midi(tok);
                this.lastLead = m;
                this.leadNote(tr, t, m, len * beat * 0.5 * 0.95);
            }
        } else if (Math.random() < (s % 2 === 0 ? 0.55 : 0.35)) {
            const pool = [];
            for (const c of chord)for (const o of [
                12,
                24
            ])pool.push(c + o);
            const cands = pool.filter((p)=>p >= 64 && p <= 84);
            cands.sort((a, b)=>Math.abs(a - this.lastLead) - Math.abs(b - this.lastLead));
            const pick = cands[Math.min(cands.length - 1, Math.floor(Math.random() * 3))] ?? 72;
            this.lastLead = pick;
            this.leadNote(tr, t, pick, beat * (Math.random() < 0.3 ? 0.9 : 0.42));
        }
    }
    env(g, t, a, peak, dur, rel = 0.08) {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + a);
        g.gain.setTargetAtTime(peak * 0.55, t + a, dur * 0.4);
        g.gain.setTargetAtTime(0.0001, t + dur, rel);
    }
    bassNote(t, m, dur, vol = 0.2) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = hz(m);
        const g = ctx.createGain();
        this.env(g, t, 0.006, vol, dur, 0.05);
        o.connect(g);
        g.connect(this.musicBus);
        o.start(t);
        o.stop(t + dur + 0.4);
    }
    keys(t, notes, dur, vol, reverb = 0.5) {
        const ctx = this.ctx;
        for (const m of notes){
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol, t + 0.008);
            g.gain.setTargetAtTime(0.0001, t + 0.01, dur * 0.55);
            for (const [mult, lvl] of [
                [
                    1,
                    1
                ],
                [
                    2,
                    0.22
                ],
                [
                    3.01,
                    0.06
                ]
            ]){
                const o = ctx.createOscillator();
                o.type = 'sine';
                o.frequency.value = hz(m) * mult;
                const og = ctx.createGain();
                og.gain.value = lvl;
                o.connect(og);
                og.connect(g);
                o.start(t);
                o.stop(t + dur * 3 + 0.3);
            }
            g.connect(this.musicBus);
            const send = ctx.createGain();
            send.gain.value = reverb;
            g.connect(send);
            send.connect(this.musicReverb);
        }
    }
    pluck(t, m, dur, vol) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        o.setPeriodicWave(this.pulseThin);
        o.frequency.value = hz(m);
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(2400, t);
        f.frequency.exponentialRampToValueAtTime(500, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(f);
        f.connect(g);
        g.connect(this.musicBus);
        const send = ctx.createGain();
        send.gain.value = 0.6;
        g.connect(send);
        send.connect(this.delaySend);
        o.start(t);
        o.stop(t + dur + 0.05);
    }
    leadNote(tr, t, m, dur) {
        const ctx = this.ctx;
        if (tr.lead === 'piano') {
            this.keys(t, [m], dur, tr.leadVol, 0.12);
            return;
        }
        if (tr.lead === 'reed' || tr.lead === 'mallet') {
            const mallet = tr.lead === 'mallet';
            const voice = ctx.createOscillator();
            const gain = ctx.createGain();
            voice.type = mallet ? 'sine' : 'triangle';
            voice.frequency.value = hz(m);
            if (mallet) {
                dur = Math.min(dur, 0.55);
                gain.gain.setValueAtTime(0.0001, t);
                gain.gain.linearRampToValueAtTime(tr.leadVol, t + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
            } else {
                this.env(gain, t, 0.045, tr.leadVol, dur, 0.04);
            }
            voice.connect(gain);
            gain.connect(this.musicBus);
            voice.start(t);
            voice.stop(t + dur + 0.25);
            return;
        }
        const g = ctx.createGain();
        if (tr.lead === 'bell') {
            g.gain.setValueAtTime(tr.leadVol, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.2);
            for (const [mult, lvl] of [
                [
                    1,
                    1
                ],
                [
                    2.76,
                    0.35
                ],
                [
                    5.4,
                    0.12
                ]
            ]){
                const o = ctx.createOscillator();
                o.type = 'sine';
                o.frequency.value = hz(m) * mult;
                const og = ctx.createGain();
                og.gain.value = lvl;
                o.connect(og);
                og.connect(g);
                o.start(t);
                o.stop(t + dur + 1.3);
            }
        } else {
            const o = ctx.createOscillator();
            o.setPeriodicWave(this.pulse);
            o.frequency.value = hz(m);
            const lfo = ctx.createOscillator();
            lfo.frequency.value = 5.2;
            const lg = ctx.createGain();
            lg.gain.setValueAtTime(0, t);
            lg.gain.linearRampToValueAtTime(hz(m) * 0.012, t + Math.min(0.35, dur));
            lfo.connect(lg);
            lg.connect(o.frequency);
            const f = ctx.createBiquadFilter();
            f.type = 'lowpass';
            f.frequency.value = 2200;
            f.Q.value = 2;
            o.connect(f);
            f.connect(g);
            this.env(g, t, 0.03, tr.leadVol, dur, 0.09);
            o.start(t);
            lfo.start(t);
            o.stop(t + dur + 0.6);
            lfo.stop(t + dur + 0.6);
        }
        g.connect(this.musicBus);
        const s1 = ctx.createGain();
        s1.gain.value = 0.7;
        g.connect(s1);
        s1.connect(this.musicReverb);
        const s2 = ctx.createGain();
        s2.gain.value = 0.5;
        g.connect(s2);
        s2.connect(this.delaySend);
    }
    noise(t, dur, vol, type, freq, bus, q = 0.8) {
        const ctx = this.ctx;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f);
        f.connect(g);
        g.connect(bus ?? this.musicBus);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.02);
        return g;
    }
    hat(t, vol, dur, freq) {
        this.noise(t, dur, vol, 'highpass', freq);
    }
    snare(t, vol) {
        this.noise(t, 0.16, vol, 'bandpass', 2200, undefined, 0.6);
    }
    kick(t, vol) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(110, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g);
        g.connect(this.musicBus);
        o.start(t);
        o.stop(t + 0.22);
    }
    tone(freq, dur, o = {}) {
        const ctx = this.ctx;
        if (!ctx || !this.sfxOn) return;
        const t = ctx.currentTime + (o.at ?? 0);
        const osc = ctx.createOscillator();
        if (o.type === 'pulse') osc.setPeriodicWave(this.pulse);
        else osc.type = o.type ?? 'square';
        osc.frequency.setValueAtTime(freq, t);
        if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
        const g = ctx.createGain();
        const v = o.vol ?? 0.06;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(this.sfxBus);
        if (o.verb) {
            const s = ctx.createGain();
            s.gain.value = o.verb;
            g.connect(s);
            s.connect(this.verbSend);
        }
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }
    nz(dur, vol, type, freq, at = 0, q = 0.8) {
        if (!this.ctx || !this.sfxOn) return;
        this.noise(this.ctx.currentTime + at, dur, vol, type, freq, this.sfxBus, q);
    }
    hover() {
        this.tone(1320, 0.03, {
            type: 'pulse',
            vol: 0.02
        });
    }
    select() {
        this.tone(880, 0.05, {
            type: 'pulse',
            vol: 0.04
        });
        this.tone(1320, 0.07, {
            type: 'pulse',
            vol: 0.035,
            at: 0.045
        });
    }
    back() {
        this.tone(660, 0.06, {
            type: 'pulse',
            vol: 0.035,
            to: 440
        });
    }
    deny() {
        this.tone(180, 0.12, {
            type: 'square',
            vol: 0.04
        });
        this.tone(150, 0.14, {
            type: 'square',
            vol: 0.04,
            at: 0.09
        });
    }
    chip(p = 1) {
        this.tone(2600 * p, 0.05, {
            type: 'triangle',
            vol: 0.07
        });
        this.tone(3900 * p, 0.04, {
            type: 'sine',
            vol: 0.035,
            at: 0.01
        });
        this.nz(0.03, 0.05, 'highpass', 6000);
    }
    coins(n = 6) {
        for(let i = 0; i < n; i++)this.tone(2000 + Math.random() * 1600, 0.05, {
            type: 'triangle',
            vol: 0.045,
            at: i * 0.045
        });
    }
    card() {
        this.nz(0.07, 0.12, 'highpass', 2600);
        this.nz(0.03, 0.06, 'bandpass', 5200, 0.04);
    }
    flip() {
        this.nz(0.05, 0.1, 'bandpass', 3200);
        this.tone(520, 0.05, {
            type: 'triangle',
            vol: 0.04,
            to: 260
        });
    }
    diceHit(v = 1) {
        this.tone(700 + Math.random() * 500, 0.03, {
            type: 'triangle',
            vol: 0.07 * v,
            to: 220
        });
        this.nz(0.025, 0.06 * v, 'bandpass', 2400);
    }
    shake() {
        for(let i = 0; i < 7; i++)this.nz(0.03, 0.05, 'bandpass', 1800 + Math.random() * 1200, i * 0.04);
    }
    lever() {
        this.tone(240, 0.18, {
            type: 'sawtooth',
            vol: 0.05,
            to: 90
        });
        this.nz(0.12, 0.08, 'lowpass', 900);
        this.tone(90, 0.1, {
            type: 'square',
            vol: 0.05,
            at: 0.16
        });
    }
    tick() {
        this.tone(900 + Math.random() * 120, 0.018, {
            type: 'square',
            vol: 0.018
        });
    }
    reelStop(i) {
        this.tone(220 + i * 70, 0.1, {
            type: 'triangle',
            vol: 0.1,
            to: 80
        });
        this.nz(0.05, 0.06, 'lowpass', 1200);
    }
    step() {
        this.nz(0.04, 0.025, 'lowpass', 500);
    }
    door() {
        this.tone(140, 0.3, {
            type: 'sawtooth',
            vol: 0.03,
            to: 70
        });
        this.nz(0.25, 0.08, 'lowpass', 600);
    }
    stamp() {
        this.tone(130, 0.22, {
            type: 'sine',
            vol: 0.3,
            to: 40
        });
        this.nz(0.1, 0.15, 'lowpass', 700);
    }
    thunder() {
        this.nz(2.2, 0.25, 'lowpass', 220, 0.2);
        this.nz(0.6, 0.2, 'lowpass', 500, 0.15);
    }
    voice(pitch) {
        this.tone(pitch * (0.92 + Math.random() * 0.16), 0.045, {
            type: 'pulse',
            vol: 0.022
        });
    }
    win(big = false) {
        const notes = big ? [
            72,
            76,
            79,
            84,
            88,
            91,
            96
        ] : [
            72,
            76,
            79,
            84
        ];
        notes.forEach((m, i)=>this.tone(hz(m), big ? 0.32 : 0.2, {
                type: 'pulse',
                vol: 0.05,
                at: i * 0.07,
                verb: 0.4
            }));
        if (big) this.coins(12);
        else this.coins(5);
    }
    jackpot() {
        this.win(true);
        [
            84,
            88,
            91,
            96,
            100
        ].forEach((m, i)=>this.tone(hz(m), 0.5, {
                type: 'triangle',
                vol: 0.05,
                at: 0.6 + i * 0.09,
                verb: 0.6
            }));
    }
    lose() {
        ;
        [
            67,
            63,
            58,
            55
        ].forEach((m, i)=>this.tone(hz(m), 0.26, {
                type: 'pulse',
                vol: 0.045,
                at: i * 0.12,
                verb: 0.3
            }));
        this.tone(70, 0.5, {
            type: 'sine',
            vol: 0.12,
            at: 0.36,
            to: 40
        });
    }
    push() {
        this.tone(hz(67), 0.14, {
            type: 'pulse',
            vol: 0.04
        });
        this.tone(hz(67), 0.14, {
            type: 'pulse',
            vol: 0.04,
            at: 0.12
        });
    }
    rungUp(i) {
        this.tone(hz(64 + i * 2), 0.12, {
            type: 'pulse',
            vol: 0.05,
            verb: 0.3
        });
        this.tone(hz(71 + i * 2), 0.14, {
            type: 'pulse',
            vol: 0.04,
            at: 0.06,
            verb: 0.3
        });
    }
    sparkle() {
        ;
        [
            88,
            93,
            96,
            100
        ].forEach((m, i)=>this.tone(hz(m), 0.14, {
                type: 'sine',
                vol: 0.04,
                at: i * 0.05,
                verb: 0.5
            }));
    }
    whoosh() {
        this.nz(0.25, 0.06, 'bandpass', 900, 0, 0.5);
    }
    unlock() {
        ;
        [
            67,
            71,
            74,
            79,
            83
        ].forEach((m, i)=>this.tone(hz(m), 0.3, {
                type: 'pulse',
                vol: 0.05,
                at: i * 0.08,
                verb: 0.6
            }));
        [
            86,
            91
        ].forEach((m, i)=>this.tone(hz(m), 0.6, {
                type: 'triangle',
                vol: 0.05,
                at: 0.45 + i * 0.12,
                verb: 0.7
            }));
    }
    phone() {
        for(let r = 0; r < 2; r++)for(let i = 0; i < 10; i++){
            this.tone(1300, 0.03, {
                type: 'square',
                vol: 0.025,
                at: r * 0.5 + i * 0.035
            });
            this.tone(1650, 0.03, {
                type: 'square',
                vol: 0.02,
                at: r * 0.5 + i * 0.035 + 0.017
            });
        }
    }
    slam() {
        this.tone(80, 0.4, {
            type: 'sine',
            vol: 0.32,
            to: 30
        });
        this.nz(0.3, 0.22, 'lowpass', 400);
        this.nz(0.08, 0.1, 'bandpass', 1500, 0.02);
    }
    chain() {
        for(let i = 0; i < 9; i++)this.tone(2200 + Math.random() * 1800, 0.06, {
            type: 'triangle',
            vol: 0.035,
            at: i * 0.06 + Math.random() * 0.02
        });
    }
    lock() {
        this.tone(1400, 0.04, {
            type: 'square',
            vol: 0.05
        });
        this.tone(700, 0.08, {
            type: 'square',
            vol: 0.05,
            at: 0.07
        });
    }
    paper() {
        this.nz(0.12, 0.05, 'highpass', 3500);
    }
    ball() {
        this.tone(2800 + Math.random() * 600, 0.025, {
            type: 'triangle',
            vol: 0.05
        });
    }
    squeak() {
        this.tone(2400 + Math.random() * 800, 0.06, {
            type: 'square',
            vol: 0.018,
            to: 3200
        });
    }
}
export const audio = new AudioEngine();
