// PASTURE & HORNS — Cozy PS1 Ambient Lo-Fi Synth & Tactile Barnyard SFX
export class CozyAudio {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.bgmTimer = null;
        this.step = 0;
    }

    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        if (this.ctx && !this.bgmTimer) this.startAmbient();
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    playTone(freq, dur = 0.25, type = 'sine', vol = 0.14, delay = 0) {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    playBleat(pitch = 1.0) {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        const base = 240 * pitch;
        osc.frequency.setValueAtTime(base * 1.08, now);
        osc.frequency.linearRampToValueAtTime(base * 0.92, now + 0.22);

        // Classic goat vibrato bleat!
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(24, now);
        lfoGain.gain.setValueAtTime(18 * pitch, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(820 * pitch, now);
        filter.Q.setValueAtTime(2.5, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.26);
        lfo.stop(now + 0.26);
    }

    playClick() {
        this.playTone(520, 0.07, 'triangle', 0.10);
    }

    playHay() {
        // Gentle hay rustle & happy munch arpeggio
        [330, 440, 523.25].forEach((f, i) => this.playTone(f, 0.14, 'triangle', 0.09, i * 0.05));
    }

    playBreed(gen = 1) {
        // Warm magical barnyard chime + tiny kid bleat; gets weirder/dreamier at higher gens!
        const notes = gen >= 6
            ? [392, 493.88, 622.25, 783.99, 987.77]
            : [329.63, 440, 554.37, 659.25, 880];
        notes.forEach((f, i) => this.playTone(f, 0.45, 'triangle', 0.10, i * 0.075));
        setTimeout(() => this.playBleat(1.35), 260);
    }

    playGoatSelect() {
        this.playBleat(0.9 + Math.random() * 0.35);
    }

    playCoin() {
        this.playTone(987.77, 0.09, 'square', 0.07);
        this.playTone(1318.51, 0.22, 'square', 0.07, 0.06);
    }

    playTonic() {
        [523, 659, 880, 1174].forEach((f, i) => this.playTone(f, 0.22, 'triangle', 0.09, i * 0.05));
    }

    playSkinPeel() {
        // Crisp hide-peeling rip
        this.playTone(420, 0.08, 'sawtooth', 0.06);
        this.playTone(310, 0.11, 'triangle', 0.07, 0.04);
        this.playTone(240, 0.12, 'sawtooth', 0.05, 0.08);
    }

    playButcher() {
        // Heavy cleaver thud into wooden block + sharp bone crack
        this.playTone(115, 0.14, 'sawtooth', 0.16);
        this.playTone(68, 0.20, 'triangle', 0.18, 0.02);
        this.playTone(620, 0.04, 'square', 0.09, 0.03);
        this.playTone(390, 0.06, 'sawtooth', 0.08, 0.05);
    }

    playPaint() {
        this.playTone(680 + Math.random() * 140, 0.04, 'sine', 0.04);
    }

    playShotgun() {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        // White-noise shotgun blast burst
        const len = Math.floor(this.ctx.sampleRate * 0.34);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + 0.32);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);

        // Deep sub-bass boom + pump rack clack
        this.playTone(62, 0.26, 'triangle', 0.22, 0);
        this.playTone(95, 0.16, 'sawtooth', 0.16, 0.01);
        this.playTone(480, 0.05, 'square', 0.06, 0.36);
        this.playTone(620, 0.05, 'square', 0.06, 0.43);
    }

    startAmbient() {
        // Soft, slow PS1-style cozy Rhodes/kalimba pasture chord progressions (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
        const chords = [
            [174.61, 220.00, 261.63, 329.63],
            [164.81, 196.00, 246.94, 293.66],
            [146.83, 174.61, 220.00, 261.63],
            [130.81, 164.81, 196.00, 246.94]
        ];
        this.bgmTimer = setInterval(() => {
            if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
            const ch = chords[Math.floor(this.step / 4) % chords.length];
            const note = ch[this.step % ch.length];
            this.playTone(note * 2, 1.35, 'sine', 0.028);
            if (this.step % 4 === 0) {
                this.playTone(ch[0], 2.2, 'triangle', 0.025);
            }
            this.step++;
        }, 720);
    }
}
