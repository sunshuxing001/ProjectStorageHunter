/**
 * Audio Dynamics Manager for Storage Hunter.
 * Solves 难点三: ASMR Procedural Sound Dynamics tied directly to cursor velocity.
 * Pure Web Audio API synthesis - no external audio files required, zero latency, guaranteed WebGL compatibility.
 */
export class AudioManager {
    private static _instance: AudioManager | null = null;
    private _ctx: AudioContext | null = null;
    private _unlocked = false;

    // Scrubbing ASMR Nodes
    private _scrubSource: AudioBufferSourceNode | null = null;
    private _scrubGain: GainNode | null = null;
    private _scrubFilter: BiquadFilterNode | null = null;
    private _isScrubbing = false;
    private _lastVelocityTime = 0;

    public static get instance(): AudioManager {
        if (!AudioManager._instance) {
            AudioManager._instance = new AudioManager();
        }
        return AudioManager._instance;
    }

    constructor() {
        this._initAudioContext();
    }

    private _initAudioContext(): void {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtxClass) return;

        try {
            this._ctx = new AudioCtxClass();
        } catch (e) {
            console.warn('[AudioManager] Web Audio not available', e);
        }

        // Auto unlock on first user gesture
        const unlock = () => {
            if (this._ctx && this._ctx.state === 'suspended') {
                this._ctx.resume().then(() => {
                    this._unlocked = true;
                    this._setupScrubLoop();
                });
            } else if (this._ctx) {
                this._unlocked = true;
                this._setupScrubLoop();
            }
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('pointerdown', unlock);
        window.addEventListener('keydown', unlock);
    }

    /**
     * Continuous looping pink/white noise generator for ASMR scrubbing dynamics.
     */
    private _setupScrubLoop(): void {
        if (!this._ctx || this._scrubSource) return;

        // Generate 2 seconds of pink/friction noise
        const bufferSize = this._ctx.sampleRate * 2;
        const noiseBuffer = this._ctx.createBuffer(1, bufferSize, this._ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);

        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
            b6 = white * 0.115926;
        }

        this._scrubGain = this._ctx.createGain();
        this._scrubGain.gain.setValueAtTime(0.0001, this._ctx.currentTime);

        this._scrubFilter = this._ctx.createBiquadFilter();
        this._scrubFilter.type = 'bandpass';
        this._scrubFilter.frequency.setValueAtTime(1400, this._ctx.currentTime);
        this._scrubFilter.Q.setValueAtTime(1.5, this._ctx.currentTime);

        this._scrubSource = this._ctx.createBufferSource();
        this._scrubSource.buffer = noiseBuffer;
        this._scrubSource.loop = true;

        this._scrubSource.connect(this._scrubFilter);
        this._scrubFilter.connect(this._scrubGain);
        this._scrubGain.connect(this._ctx.destination);

        try {
            this._scrubSource.start(0);
        } catch (e) {
            // Already started
        }
    }

    /**
     * Dynamically map scrubbing cursor velocity to volume & pitch cutoff!
     * @param velocity Pixel distance moved per second
     * @param toolType 'sponge' | 'brush' | 'polish'
     */
    public updateScrubVelocity(velocity: number, toolType: 'sponge' | 'brush' | 'polish' = 'sponge'): void {
        if (!this._ctx || !this._scrubGain || !this._scrubFilter) return;

        const now = this._ctx.currentTime;
        this._lastVelocityTime = now;

        if (velocity <= 5) {
            // Smoothly ramp down volume to prevent clicks
            this._scrubGain.gain.setTargetAtTime(0.0001, now, 0.04);
            return;
        }

        // Clamp velocity to reasonable max (e.g. 1500 px/s)
        const normV = Math.min(1.0, velocity / 1200);

        // Volume curve: dynamic gain up to 0.45
        let targetGain = 0.05 + normV * 0.4;
        let baseFreq = 1200;
        let qValue = 1.2;

        if (toolType === 'brush') {
            baseFreq = 2200; // Harsher metallic rust scrape
            qValue = 2.2;
            targetGain *= 1.1;
        } else if (toolType === 'polish') {
            baseFreq = 3200; // High glossy squeak
            qValue = 3.0;
            targetGain *= 0.7;
        }

        const targetFreq = baseFreq + normV * 1800;

        this._scrubGain.gain.setTargetAtTime(targetGain, now, 0.03);
        this._scrubFilter.frequency.setTargetAtTime(targetFreq, now, 0.03);
        this._scrubFilter.Q.setTargetAtTime(qValue, now, 0.03);
    }

    /**
     * Stops the scrubbing sound immediately with a 50ms fade out.
     */
    public stopScrub(): void {
        if (!this._ctx || !this._scrubGain) return;
        const now = this._ctx.currentTime;
        this._scrubGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }

    /**
     * Auction gavel strike sound (rich acoustic wooden hit + low resonance).
     */
    public playGavel(): void {
        if (!this._ctx) return;
        const now = this._ctx.currentTime;

        const osc = this._ctx.createOscillator();
        const gain = this._ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);

        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gain);
        gain.connect(this._ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);

        // Sub click
        const clickOsc = this._ctx.createOscillator();
        const clickGain = this._ctx.createGain();
        clickOsc.type = 'square';
        clickOsc.frequency.setValueAtTime(800, now);
        clickOsc.frequency.exponentialRampToValueAtTime(100, now + 0.04);

        clickGain.gain.setValueAtTime(0.4, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

        clickOsc.connect(clickGain);
        clickGain.connect(this._ctx.destination);
        clickOsc.start(now);
        clickOsc.stop(now + 0.05);
    }

    /**
     * Debris flick / flying whoosh sound.
     */
    public playWhoosh(): void {
        if (!this._ctx) return;
        const now = this._ctx.currentTime;

        const osc = this._ctx.createOscillator();
        const gain = this._ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.18);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this._ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
    }

    /**
     * Golden Polish Sparkle Chime (celebration of reaching >=92% cleanliness).
     */
    public playSparkleChime(): void {
        if (!this._ctx) return;
        const now = this._ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6

        notes.forEach((freq, idx) => {
            if (!this._ctx) return;
            const t = now + idx * 0.08;
            const osc = this._ctx.createOscillator();
            const gain = this._ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

            osc.connect(gain);
            gain.connect(this._ctx.destination);
            osc.start(t);
            osc.stop(t + 0.85);
        });
    }

    /**
     * Cash register & coins payout sound.
     */
    public playCashPayout(): void {
        if (!this._ctx) return;
        const now = this._ctx.currentTime;

        // Cha-ching bell
        const bell = this._ctx.createOscillator();
        const bellGain = this._ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(1864.66, now); // Bb6
        bellGain.gain.setValueAtTime(0.4, now);
        bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

        bell.connect(bellGain);
        bellGain.connect(this._ctx.destination);
        bell.start(now);
        bell.stop(now + 0.6);

        // Cascading coin rattles
        for (let i = 0; i < 6; i++) {
            const coinTime = now + 0.08 + i * 0.07;
            const cOsc = this._ctx.createOscillator();
            const cGain = this._ctx.createGain();
            cOsc.type = 'triangle';
            cOsc.frequency.setValueAtTime(2400 + Math.random() * 800, coinTime);

            cGain.gain.setValueAtTime(0.2, coinTime);
            cGain.gain.exponentialRampToValueAtTime(0.001, coinTime + 0.12);

            cOsc.connect(cGain);
            cGain.connect(this._ctx.destination);
            cOsc.start(coinTime);
            cOsc.stop(coinTime + 0.12);
        }
    }

    /**
     * Standard UI click button sound.
     */
    public playClick(): void {
        if (!this._ctx) return;
        const now = this._ctx.currentTime;
        const osc = this._ctx.createOscillator();
        const gain = this._ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.06);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

        osc.connect(gain);
        gain.connect(this._ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    private _isMuted: boolean = false;

    /**
     * Mute or unmute game audio (CrazyGames ad playback compliance)
     */
    public setMuted(muted: boolean): void {
        this._isMuted = muted;
        if (this._ctx && this._scrubGain) {
            this._scrubGain.gain.setValueAtTime(muted ? 0 : 0.2, this._ctx.currentTime);
        }
    }

    public get isMuted(): boolean {
        return this._isMuted;
    }
}

