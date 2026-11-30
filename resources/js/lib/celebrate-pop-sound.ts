/**
 * Soft colored-paper burst when the celebrate icon fires confetti.
 * Synthesized in Web Audio so the click is instant and stays gentle.
 */

type WebAudioWindow = Window & {
    webkitAudioContext?: typeof AudioContext;
};

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') {
        return null;
    }
    if (ctx) {
        return ctx;
    }
    const Ctor = window.AudioContext || (window as WebAudioWindow).webkitAudioContext;
    if (!Ctor) {
        return null;
    }
    ctx = new Ctor();
    return ctx;
}

function ensureNoise(audio: AudioContext): AudioBuffer {
    if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) {
        return noiseBuffer;
    }
    const length = Math.floor(audio.sampleRate * 0.42);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
}

function resume(audio: AudioContext): void {
    if (audio.state === 'suspended') {
        void audio.resume().catch(() => undefined);
    }
}

/** Unlock audio on the first pointer so the burst is not blocked. */
export function warmCelebratePopSound(): void {
    const audio = getAudioContext();
    if (!audio) {
        return;
    }
    ensureNoise(audio);
    resume(audio);
}

/**
 * Short, soft paper-cracker: filtered noise with a fast decay,
 * plus a quiet low puff. Safe to overlap on repeated taps.
 */
export function playCelebratePopSound(): void {
    const audio = getAudioContext();
    if (!audio) {
        return;
    }
    resume(audio);

    const now = audio.currentTime;
    const noise = audio.createBufferSource();
    noise.buffer = ensureNoise(audio);

    const band = audio.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    band.Q.value = 0.7;

    const high = audio.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 900;

    const noiseGain = audio.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    noise.connect(high);
    high.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(audio.destination);
    noise.start(now);
    noise.stop(now + 0.4);

    const puff = audio.createOscillator();
    puff.type = 'sine';
    puff.frequency.setValueAtTime(180, now);
    puff.frequency.exponentialRampToValueAtTime(70, now + 0.12);
    const puffGain = audio.createGain();
    puffGain.gain.setValueAtTime(0.0001, now);
    puffGain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    puffGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    puff.connect(puffGain);
    puffGain.connect(audio.destination);
    puff.start(now);
    puff.stop(now + 0.18);
}
