/* ==========================================================================
   Paciência — Klondike Clássico
   Complete Klondike Solitaire Engine (Vanilla JavaScript)
   ========================================================================== */

(() => {
  'use strict';

  // --------------------------------------------------------------------------
  // Constants & Card Metadata
  // --------------------------------------------------------------------------

  const GAME_VERSION = '1.9.1';

  const SUITS = [
    { id: 'spades', symbol: '♠', color: 'black', name: 'Espadas' },
    { id: 'hearts', symbol: '♥', color: 'red', name: 'Copas' },
    { id: 'clubs', symbol: '♣', color: 'black', name: 'Paus' },
    { id: 'diamonds', symbol: '♦', color: 'red', name: 'Ouros' },
  ];

  const SUIT_MAP = Object.fromEntries(SUITS.map((s) => [s.id, s]));

  const RANK_LABELS = {
    1: 'A',
    2: '2',
    3: '3',
    4: '4',
    5: '5',
    6: '6',
    7: '7',
    8: '8',
    9: '9',
    10: '10',
    11: 'J',
    12: 'Q',
    13: 'K',
  };

  // Normalized pip coordinates [x%, y%, inverted] inside .pip-grid
  const PIP_LAYOUTS = {
    2: [
      [50, 16, false],
      [50, 84, true],
    ],
    3: [
      [50, 15, false],
      [50, 50, false],
      [50, 85, true],
    ],
    4: [
      [27, 16, false],
      [73, 16, false],
      [27, 84, true],
      [73, 84, true],
    ],
    5: [
      [27, 16, false],
      [73, 16, false],
      [50, 50, false],
      [27, 84, true],
      [73, 84, true],
    ],
    6: [
      [27, 16, false],
      [73, 16, false],
      [27, 50, false],
      [73, 50, false],
      [27, 84, true],
      [73, 84, true],
    ],
    7: [
      [27, 15, false],
      [73, 15, false],
      [50, 32, false],
      [27, 50, false],
      [73, 50, false],
      [27, 85, true],
      [73, 85, true],
    ],
    8: [
      [27, 15, false],
      [73, 15, false],
      [50, 32, false],
      [27, 50, false],
      [73, 50, false],
      [50, 68, true],
      [27, 85, true],
      [73, 85, true],
    ],
    9: [
      [27, 14, false],
      [73, 14, false],
      [27, 38, false],
      [73, 38, false],
      [50, 50, false],
      [27, 62, true],
      [73, 62, true],
      [27, 86, true],
      [73, 86, true],
    ],
    10: [
      [27, 13, false],
      [73, 13, false],
      [50, 26, false],
      [27, 38, false],
      [73, 38, false],
      [27, 62, true],
      [73, 62, true],
      [50, 74, true],
      [27, 87, true],
      [73, 87, true],
    ],
  };

  const THEMES = ['emerald', 'navy', 'burgundy'];
  const THEME_NAMES = {
    emerald: 'Mesa Esmeralda',
    navy: 'Mesa Azul Real',
    burgundy: 'Mesa Bordô',
  };

  const STORAGE_KEYS = {
    BEST_SCORE: 'paciencia_best_score_v1',
    SOUND: 'paciencia_sound_v1',
    MUSIC: 'paciencia_music_v1',
    MUSIC_TRACK: 'paciencia_music_track_v1',
    THEME: 'paciencia_theme_v1',
    DRAW_COUNT: 'paciencia_draw_count_v1',
    HANDEDNESS: 'paciencia_handedness_v1',
    STATS: 'paciencia_stats_v1',
    DAILY: 'paciencia_daily_v1',
    SAVED_GAME: 'paciencia_saved_game_v1',
  };

  const MONTH_NAMES_PT = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  const MEDAL_RANK = { bronze: 1, silver: 2, gold: 3 };
  const MEDAL_LABELS = {
    gold: 'Ouro',
    silver: 'Prata',
    bronze: 'Bronze',
  };

  const WIN_TIME_BUCKETS = [
    { id: 'lt2', label: '< 2m', fullLabel: 'Menos de 2 min', min: 0, max: 119 },
    { id: '2to3', label: '2–3m', fullLabel: '2 a 3 min', min: 120, max: 179 },
    { id: '3to5', label: '3–5m', fullLabel: '3 a 5 min', min: 180, max: 299 },
    { id: '5to8', label: '5–8m', fullLabel: '5 a 8 min', min: 300, max: 479 },
    { id: '8to12', label: '8–12m', fullLabel: '8 a 12 min', min: 480, max: 719 },
    { id: '12p', label: '12m+', fullLabel: '12 min ou mais', min: 720, max: Infinity },
  ];

  function formatDateKey(year, monthIndex, day) {
    const y = year < 0 ? `-${String(Math.abs(year)).padStart(4, '0')}` : String(year).padStart(4, '0');
    const m = String(monthIndex + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(dateKey) {
    const match = /^(-?\d+)-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
    if (!match) return null;
    return {
      year: Number(match[1]),
      monthIndex: Number(match[2]) - 1,
      day: Number(match[3]),
    };
  }

  function getLocalTodayKey() {
    const now = new Date();
    return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function formatDateBR(dateKey) {
    const p = parseDateKey(dateKey);
    if (!p) return dateKey;
    return `${String(p.day).padStart(2, '0')}/${String(p.monthIndex + 1).padStart(2, '0')}/${p.year}`;
  }

  function compareDateKeys(a, b) {
    const pa = parseDateKey(a);
    const pb = parseDateKey(b);
    if (!pa || !pb) return String(a).localeCompare(String(b));
    if (pa.year !== pb.year) return pa.year - pb.year;
    if (pa.monthIndex !== pb.monthIndex) return pa.monthIndex - pb.monthIndex;
    return pa.day - pb.day;
  }

  // Gold: won on its exact date; Silver: completed after its date (current month); Bronze: past months/years
  function computeDailyMedal(challengeKey, todayKey = getLocalTodayKey()) {
    const cmp = compareDateKeys(challengeKey, todayKey);
    if (cmp > 0) return null;
    if (cmp === 0) return 'gold';
    const pa = parseDateKey(challengeKey);
    const pb = parseDateKey(todayKey);
    if (pa && pb && pa.year === pb.year && pa.monthIndex === pb.monthIndex) {
      return 'silver';
    }
    return 'bronze';
  }

  // --------------------------------------------------------------------------
  // Synthesized Audio Engine (Web Audio API — zero external asset failures)
  // --------------------------------------------------------------------------

  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playFlip() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.055);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.pow(1 - i / bufferSize, 2.2);
        data[i] = (Math.random() * 2 - 1) * env * 0.28;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
    }

    playPlace() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.055);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playFoundation(rank = 1) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const baseFreq = 392 * Math.pow(1.059463, Math.min(rank, 13) - 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.09);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    playInvalid() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.09);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    playWin() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const now = ctx.currentTime + i * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    }
  }

  // --------------------------------------------------------------------------
  // Multi-Track Background Music Synthesizer (Web Audio API — 100% Offline)
  // Precise lookahead scheduler + warm filtered delay send + master glue
  // --------------------------------------------------------------------------

  const MUSIC_TRACK_LABELS = {
    off: 'Desligada',
    lounge: 'Bossa Lounge',
    upbeat: 'Electro Groove (Acelerada)',
    retro: 'Ritmo Retrô',
    piano: 'Piano Clássico',
  };

  class BackgroundMusic {
    constructor() {
      this.enabled = false;
      this.trackId = 'off';
      this.ctx = null;
      this.masterGain = null;
      this.dryBus = null;
      this.delaySend = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayFilter = null;
      this.compressor = null;
      this.hatBuffer = null;
      this.clapBuffer = null;
      this.timer = null;
      this.nextNoteTime = 0;
      this.stepIndex = 0;
      this.pausedByVisibility = false;

      // 4 distinct musical styles with dedicated tempos, warm registers, and studio-style phrasing
      this.tracks = {
        lounge: {
          name: 'Bossa Lounge',
          stepSec: 0.428, // ~70 BPM relaxing lounge
          delayTime: 0.32,
          delayWet: 0.24,
          gain: 0.14,
          style: 'lounge',
          bars: [
            { bass: 48, pad: [55, 59, 64], notes: [64, null, 67, 71, 74, null, 71, 67] },
            { bass: 48, pad: [55, 59, 62], notes: [67, null, 71, 74, 76, null, 74, 71] },
            { bass: 45, pad: [52, 55, 59], notes: [64, null, 67, 71, 72, null, 69, 64] },
            { bass: 45, pad: [52, 55, 60], notes: [67, null, 69, 72, 71, null, 67, 64] },
            { bass: 41, pad: [48, 52, 57], notes: [60, null, 64, 69, 72, null, 69, 64] },
            { bass: 41, pad: [48, 52, 55], notes: [64, null, 67, 69, 71, null, 69, 67] },
            { bass: 50, pad: [57, 60, 64], notes: [62, null, 65, 69, 72, null, 69, 65] },
            { bass: 43, pad: [50, 53, 59], notes: [64, null, 62, 59, 62, null, 65, 62] },
          ],
        },
        upbeat: {
          name: 'Electro Groove',
          // 124 BPM on a 16th-note grid (0.121s per 16th) -> smooth Nu-Disco / Deep House groove!
          stepSec: 60 / 124 / 4,
          delayTime: (60 / 124) * 0.75, // dotted-eighth groove echo!
          delayWet: 0.28,
          gain: 0.145,
          style: 'upbeat',
          // 8-bar progression in Fmaj7 -> G6 -> Am9 -> Em7 (warm mid-register, groovy syncopation, breathing space)
          bars: [
            {
              // Bar 1: Fmaj7
              pad: [53, 57, 60, 64],
              bass: [41, null, null, 41, null, null, 45, null, 48, null, null, 45, null, null, 43, null],
              lead: [64, null, null, 67, null, null, 64, null, null, null, 60, null, 64, null, null, null],
            },
            {
              // Bar 2: G6
              pad: [55, 59, 62, 64],
              bass: [43, null, null, 43, null, null, 47, null, 50, null, null, 47, null, null, 45, null],
              lead: [67, null, null, 64, null, null, 62, null, null, null, null, null, 64, null, 67, null],
            },
            {
              // Bar 3: Am9
              pad: [52, 55, 59, 64],
              bass: [45, null, null, 45, null, null, 48, null, 52, null, null, 48, null, null, 47, null],
              lead: [69, null, null, 67, null, null, 64, null, null, null, 62, null, 64, null, null, null],
            },
            {
              // Bar 4: Em7 -> turnaround
              pad: [52, 55, 59, 62],
              bass: [40, null, null, 40, null, null, 43, null, 47, null, null, 43, null, 45, 43, null],
              lead: [67, null, null, null, 64, null, null, 62, null, null, 60, null, null, null, 62, null],
            },
            {
              // Bar 5: Fmaj7 (variation)
              pad: [53, 57, 60, 64],
              bass: [41, null, null, 41, null, 48, 45, null, 48, null, null, 45, null, null, 43, null],
              lead: [69, null, null, 67, null, null, 69, null, 72, null, null, 69, null, null, 67, null],
            },
            {
              // Bar 6: G6 (variation)
              pad: [55, 59, 62, 64],
              bass: [43, null, null, 43, null, 50, 47, null, 50, null, null, 47, null, null, 45, null],
              lead: [67, null, null, 64, null, null, 67, null, null, null, 64, null, 62, null, null, null],
            },
            {
              // Bar 7: Dm9
              pad: [53, 57, 60, 64],
              bass: [38, null, null, 38, null, null, 45, null, 41, null, null, 45, null, null, 43, null],
              lead: [64, null, null, 62, null, null, 60, null, 62, null, null, 64, null, null, 67, null],
            },
            {
              // Bar 8: G13 (smooth lift back to bar 1)
              pad: [53, 57, 59, 62],
              bass: [43, null, null, 43, null, null, 47, null, 50, null, 47, null, 45, null, 43, null],
              lead: [64, null, null, 62, null, null, 59, null, null, null, 62, null, null, null, null, null],
            },
          ],
        },
        retro: {
          name: 'Ritmo Retrô',
          stepSec: 60 / 110 / 2, // 110 BPM 8th-note warm synthwave
          delayTime: (60 / 110) * 0.75,
          delayWet: 0.3,
          gain: 0.13,
          style: 'retro',
          bars: [
            {
              bassSeq: [45, 45, 52, 45, 48, 45, 52, 50],
              pad: [57, 60, 64],
              notes: [69, null, 72, 71, null, 69, 67, null],
            },
            {
              bassSeq: [41, 41, 48, 41, 45, 41, 48, 45],
              pad: [53, 57, 60],
              notes: [69, null, 72, 74, null, 72, 69, null],
            },
            {
              bassSeq: [48, 48, 55, 48, 52, 48, 55, 52],
              pad: [55, 60, 64],
              notes: [72, null, 74, 72, null, 71, 67, null],
            },
            {
              bassSeq: [43, 43, 50, 43, 47, 43, 50, 47],
              pad: [55, 59, 62],
              notes: [71, null, 74, 72, null, 71, 67, null],
            },
          ],
        },
        piano: {
          name: 'Piano Clássico',
          stepSec: 60 / 94 / 2, // 94 BPM flowing classical etude in G major
          delayTime: 0.28,
          delayWet: 0.22,
          gain: 0.135,
          style: 'piano',
          bars: [
            { arp: [43, 50, 55, 59, 62, 59, 55, 50], notes: [71, null, null, 74, 76, null, 74, null] },
            { arp: [40, 47, 52, 55, 59, 55, 52, 47], notes: [71, null, 74, 76, null, 74, 71, null] },
            { arp: [48, 55, 60, 64, 67, 64, 60, 55], notes: [72, null, 76, 74, null, 72, 71, null] },
            { arp: [50, 57, 62, 66, 69, 66, 62, 57], notes: [74, null, 76, 74, null, 72, 69, null] },
            { arp: [43, 50, 55, 59, 62, 59, 55, 50], notes: [71, null, 74, 79, null, 78, 74, null] },
            { arp: [45, 52, 57, 60, 64, 60, 57, 52], notes: [76, null, 74, 72, null, 71, 69, null] },
            { arp: [48, 55, 60, 64, 67, 64, 60, 55], notes: [72, null, 71, 69, null, 72, 74, null] },
            { arp: [50, 57, 62, 66, 69, 66, 62, 57], notes: [74, null, 72, 69, null, 71, null, null] },
          ],
        },
      };
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    getTrackConfig() {
      return this.tracks[this.trackId] || null;
    }

    ensureGraph() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        const now = this.ctx.currentTime;

        this.dryBus = this.ctx.createGain();
        this.dryBus.gain.setValueAtTime(1.0, now);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, now);

        // Gentle master glue compressor if supported
        let outputTarget = this.ctx.destination;
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.setValueAtTime(-16, now);
          this.compressor.knee.setValueAtTime(18, now);
          this.compressor.ratio.setValueAtTime(3.2, now);
          this.compressor.attack.setValueAtTime(0.01, now);
          this.compressor.release.setValueAtTime(0.18, now);
          this.compressor.connect(this.ctx.destination);
          outputTarget = this.compressor;
        }

        this.dryBus.connect(this.masterGain);
        this.masterGain.connect(outputTarget);

        // Warm filtered feedback delay send (gives studio depth & warmth instead of dry beeps)
        if (typeof this.ctx.createDelay === 'function') {
          this.delaySend = this.ctx.createGain();
          this.delaySend.gain.setValueAtTime(0.24, now);
          this.delayNode = this.ctx.createDelay(1.0);
          this.delayNode.delayTime.setValueAtTime(0.32, now);
          this.delayFilter = this.ctx.createBiquadFilter();
          this.delayFilter.type = 'lowpass';
          this.delayFilter.frequency.setValueAtTime(1150, now);
          this.delayFeedback = this.ctx.createGain();
          this.delayFeedback.gain.setValueAtTime(0.28, now);

          this.delaySend.connect(this.delayNode);
          this.delayNode.connect(this.delayFilter);
          this.delayFilter.connect(this.delayFeedback);
          this.delayFeedback.connect(this.delayNode);
          this.delayFilter.connect(this.masterGain);
        }

        // Pre-build soft percussive noise buffers (brushed shaker hat + warm muted clap)
        if (typeof this.ctx.createBuffer === 'function') {
          const sr = this.ctx.sampleRate || 44100;
          const hatLen = Math.max(1, Math.floor(sr * 0.045));
          const hatBuf = this.ctx.createBuffer(1, hatLen, sr);
          const hatCh = hatBuf.getChannelData(0);
          for (let i = 0; i < hatLen; i++) {
            hatCh[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / hatLen, 2.8);
          }
          this.hatBuffer = hatBuf;

          const clapLen = Math.max(1, Math.floor(sr * 0.095));
          const clapBuf = this.ctx.createBuffer(1, clapLen, sr);
          const clapCh = clapBuf.getChannelData(0);
          for (let i = 0; i < clapLen; i++) {
            const t = i / sr;
            // Subtle multi-burst envelope for warm soft clap
            const burst = t < 0.012 ? 0.7 : t < 0.024 ? 0.9 : 1.0;
            clapCh[i] = (Math.random() * 2 - 1) * burst * Math.pow(1 - i / clapLen, 2.1);
          }
          this.clapBuffer = clapBuf;
        }
      }
      return this.ctx;
    }

    // Warm subby deep-house kick (smooth pitch drop, zero click)
    playKick(ctx, time, level = 0.36) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.085);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      osc.connect(gain).connect(this.dryBus);
      osc.start(time);
      osc.stop(time + 0.24);
    }

    // Soft brushed shaker hi-hat
    playShaker(ctx, time, level = 0.055, open = false) {
      if (!this.hatBuffer || typeof ctx.createBufferSource !== 'function') return;
      const src = ctx.createBufferSource();
      src.buffer = this.hatBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(open ? 6800 : 8200, time);
      bp.Q.setValueAtTime(1.2, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + (open ? 0.044 : 0.026));
      src.connect(bp).connect(gain).connect(this.dryBus);
      src.start(time);
    }

    // Soft warm studio clap on beats 2 & 4
    playClap(ctx, time, level = 0.085) {
      if (!this.clapBuffer || typeof ctx.createBufferSource !== 'function') return;
      const src = ctx.createBufferSource();
      src.buffer = this.clapBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, time);
      bp.Q.setValueAtTime(0.9, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      src.connect(bp).connect(gain);
      gain.connect(this.dryBus);
      if (this.delaySend) gain.connect(this.delaySend);
      src.start(time);
    }

    // Warm analog-style filtered synth bass (sawtooth + sub sine through plucked lowpass sweep)
    playFunkBass(ctx, time, midi, durSec = 0.22, level = 0.24) {
      const freq = this.midiToFreq(midi);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(2.2, time);
      filter.frequency.setValueAtTime(920, time);
      filter.frequency.exponentialRampToValueAtTime(240, time + Math.min(0.18, durSec));

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);

      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, time);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq, time);

      const sawMix = ctx.createGain();
      sawMix.gain.setValueAtTime(0.45, time);
      const subMix = ctx.createGain();
      subMix.gain.setValueAtTime(0.65, time);

      saw.connect(sawMix).connect(filter);
      sub.connect(subMix).connect(filter);
      filter.connect(gain).connect(this.dryBus);

      saw.start(time);
      sub.start(time);
      saw.stop(time + durSec + 0.03);
      sub.stop(time + durSec + 0.03);
    }

    // Lush warm electric-piano / synth pad chord with gentle filter sweep
    playWarmChord(ctx, time, chordNotes, durSec = 1.6, level = 0.072, sendDelay = true) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, time);
      filter.frequency.exponentialRampToValueAtTime(620, time + durSec);
      filter.connect(this.dryBus);
      if (sendDelay && this.delaySend) filter.connect(this.delaySend);

      chordNotes.forEach((midi, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        osc.detune.setValueAtTime((idx - 1.5) * 4, time);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(level, time + Math.min(0.18, durSec * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec);
        osc.connect(gain).connect(filter);
        osc.start(time);
        osc.stop(time + durSec + 0.04);
      });
    }

    // Warm filtered Rhodes / deep-house pluck lead (never piercing)
    playPluckLead(ctx, time, midi, opts = {}) {
      const freq = this.midiToFreq(midi);
      const dur = opts.dur || 0.42;
      const level = opts.level || 0.14;
      const startCut = opts.startCut || 1750;
      const endCut = opts.endCut || 580;
      const wave = opts.wave || 'triangle';
      const sendDelay = opts.sendDelay !== false;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(0.9, time);
      filter.frequency.setValueAtTime(startCut, time);
      filter.frequency.exponentialRampToValueAtTime(endCut, time + Math.min(0.28, dur));

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + (opts.attack || 0.014));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      const osc1 = ctx.createOscillator();
      osc1.type = wave;
      osc1.frequency.setValueAtTime(freq, time);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(5, time);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.dryBus);
      if (sendDelay && this.delaySend) gain.connect(this.delaySend);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.04);
      osc2.stop(time + dur + 0.04);
    }

    scheduleStep(track, stepIdx, time) {
      const ctx = this.ctx;
      if (!ctx) return;

      if (track.style === 'upbeat') {
        // 16-step per bar (124 BPM Nu-Disco / Deep House groove)
        const totalSteps = track.bars.length * 16;
        const idx = stepIdx % totalSteps;
        const bar = track.bars[Math.floor(idx / 16)];
        const s = idx % 16;
        const beatDur = track.stepSec * 4;

        // Steady warm 4-on-the-floor kick
        if (s % 4 === 0) this.playKick(ctx, time, 0.34);
        // Soft clap on beats 2 and 4
        if (s === 4 || s === 12) this.playClap(ctx, time, 0.075);
        // Crisp off-beat open shaker + subtle 16th ghost groove
        if (s % 4 === 2) {
          this.playShaker(ctx, time, 0.062, true);
        } else if (s % 2 === 1) {
          this.playShaker(ctx, time, 0.024, false);
        }

        // Lush electric-piano chord swells that breathe between kicks (steps 2 & 10)
        if (s === 2 || s === 10) {
          this.playWarmChord(ctx, time, bar.pad, beatDur * 1.45, 0.052, true);
        }

        // Groovy analog-filtered syncopated bassline
        const bassMidi = bar.bass[s];
        if (bassMidi !== null && bassMidi !== undefined) {
          this.playFunkBass(ctx, time, bassMidi, track.stepSec * 2.1, 0.25);
        }

        // Smooth warm mid-register pluck melody with delay echo
        const leadMidi = bar.lead[s];
        if (leadMidi !== null && leadMidi !== undefined) {
          this.playPluckLead(ctx, time, leadMidi, {
            wave: 'triangle',
            dur: 0.42,
            level: 0.135,
            startCut: 1800,
            endCut: 620,
            attack: 0.012,
            sendDelay: true,
          });
        }
        return;
      }

      // 8-step per bar tracks (lounge, retro, piano)
      const totalSteps = track.bars.length * 8;
      const idx = stepIdx % totalSteps;
      const bar = track.bars[Math.floor(idx / 8)];
      const s = idx % 8;
      const barDur = track.stepSec * 8;

      if (track.style === 'lounge') {
        if (s === 0) {
          this.playFunkBass(ctx, time, bar.bass, Math.min(2.0, barDur * 0.72), 0.2);
          this.playWarmChord(ctx, time, bar.pad, barDur * 0.96, 0.068, true);
        }
        const note = bar.notes[s];
        if (note !== null && note !== undefined) {
          const accent = s === 0 || s === 4 ? 1.0 : 0.8;
          this.playPluckLead(ctx, time, note, {
            wave: 'sine',
            dur: 1.05,
            level: 0.135 * accent,
            startCut: 1350,
            endCut: 540,
            attack: 0.022,
            sendDelay: true,
          });
        }
      } else if (track.style === 'retro') {
        if (s === 0) this.playWarmChord(ctx, time, bar.pad, barDur * 0.95, 0.06, true);
        if (s === 0 || s === 4) this.playKick(ctx, time, 0.28);
        if (s === 4) this.playClap(ctx, time, 0.065);
        if (s % 2 === 1) this.playShaker(ctx, time, 0.04, false);
        const bassMidi = bar.bassSeq[s];
        if (bassMidi !== null && bassMidi !== undefined) {
          this.playFunkBass(ctx, time, bassMidi, track.stepSec * 0.88, 0.18);
        }
        const melMidi = bar.notes[s];
        if (melMidi !== null && melMidi !== undefined) {
          this.playPluckLead(ctx, time, melMidi, {
            wave: 'triangle',
            dur: 0.56,
            level: 0.13,
            startCut: 1900,
            endCut: 680,
            attack: 0.014,
            sendDelay: true,
          });
        }
      } else if (track.style === 'piano') {
        const arpMidi = bar.arp[s];
        if (arpMidi !== null && arpMidi !== undefined) {
          this.playPluckLead(ctx, time, arpMidi, {
            wave: 'triangle',
            dur: 0.78,
            level: s === 0 ? 0.115 : 0.075,
            startCut: 1600,
            endCut: 520,
            attack: 0.012,
            sendDelay: false,
          });
        }
        const melMidi = bar.notes[s];
        if (melMidi !== null && melMidi !== undefined) {
          this.playPluckLead(ctx, time, melMidi, {
            wave: 'sine',
            dur: 1.1,
            level: 0.145,
            startCut: 2100,
            endCut: 750,
            attack: 0.012,
            sendDelay: true,
          });
        }
      }
    }

    tick() {
      if (!this.enabled || this.pausedByVisibility || !this.ctx) return;
      if (this.ctx.state !== 'running') return;
      const track = this.getTrackConfig();
      if (!track) return;

      const lookaheadSec = 0.14;
      const now = this.ctx.currentTime;
      if (this.nextNoteTime < now - 0.1) {
        this.nextNoteTime = now + 0.03;
      }

      let safety = 0;
      while (this.nextNoteTime < now + lookaheadSec && safety < 8) {
        this.scheduleStep(track, this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += track.stepSec;
        this.stepIndex += 1;
        safety += 1;
      }
    }

    start() {
      const track = this.getTrackConfig();
      if (!this.enabled || !track || this.pausedByVisibility) return;
      const ctx = this.ensureGraph();
      if (!ctx) return;

      const beginLoop = () => {
        const activeTrack = this.getTrackConfig();
        if (!this.enabled || !activeTrack || this.pausedByVisibility || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (this.delayNode && activeTrack.delayTime) {
          this.delayNode.delayTime.setValueAtTime(activeTrack.delayTime, now);
        }
        if (this.delaySend && activeTrack.delayWet !== undefined) {
          this.delaySend.gain.setValueAtTime(activeTrack.delayWet, now);
        }
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(activeTrack.gain, now + 0.45);

        if (!this.timer) {
          this.nextNoteTime = now + 0.04;
          this.tick();
          this.timer = setInterval(() => this.tick(), 50);
        }
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(beginLoop).catch(() => {});
      } else {
        beginLoop();
      }
    }

    stop(fadeSec = 0.25) {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      }
    }

    setTrack(trackId) {
      const normalized = this.tracks[trackId] ? trackId : 'off';
      this.trackId = normalized;
      this.stepIndex = 0;

      if (normalized === 'off') {
        this.enabled = false;
        this.stop();
        return;
      }

      this.enabled = true;
      this.pausedByVisibility = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      this.start();
    }

    pause() {
      this.pausedByVisibility = true;
      this.stop(0.18);
    }

    resume() {
      this.pausedByVisibility = false;
      if (this.enabled && this.trackId !== 'off') {
        this.start();
      }
    }
  }

  // --------------------------------------------------------------------------
  // Crisp Custom SVG Suit Glyphs & Court Artwork
  // (Deeply-notched 3-lobe Clubs vs sharp spearhead Spades for instant clarity)
  // --------------------------------------------------------------------------

  const SUIT_SVG_PATHS = {
    spades:
      '<path d="M12 1.2 C10.4 4.8 3.2 9.4 3.2 14.3 C3.2 17.6 5.8 19.6 8.5 19.6 C10.1 19.6 11.1 18.8 11.6 17.7 C11.4 19.9 10.2 21.6 8.2 22.8 H15.8 C13.8 21.6 12.6 19.9 12.4 17.7 C12.9 18.8 13.9 19.6 15.5 19.6 C18.2 19.6 20.8 17.6 20.8 14.3 C20.8 9.4 13.6 4.8 12 1.2 Z"/>',
    clubs:
      '<circle cx="12" cy="5.8" r="4.5"/><circle cx="5.9" cy="13.2" r="4.5"/><circle cx="18.1" cy="13.2" r="4.5"/><circle cx="12" cy="12.2" r="2.2"/><path d="M10.9 13.8 H13.1 C13.3 18.2 14.5 21 16.4 22.8 H7.6 C9.5 21 10.7 18.2 10.9 13.8 Z"/>',
    hearts:
      '<path d="M12 22.2 C12 22.2 2.4 15.6 2.4 8.6 C2.4 4.8 5.2 2.2 8.4 2.2 C10.4 2.2 11.5 3.3 12 4.8 C12.5 3.3 13.6 2.2 15.6 2.2 C18.8 2.2 21.6 4.8 21.6 8.6 C21.6 15.6 12 22.2 12 22.2 Z"/>',
    diamonds:
      '<path d="M12 1.4 C14.5 6.4 17.6 9.5 21.6 12 C17.6 14.5 14.5 17.6 12 22.6 C9.5 17.6 6.4 14.5 2.4 12 C6.4 9.5 9.5 6.4 12 1.4 Z"/>',
  };

  function buildSuitSVG(suitId) {
    return `<svg class="suit-svg suit-${suitId}" viewBox="0 0 24 24" aria-hidden="true">${SUIT_SVG_PATHS[suitId]}</svg>`;
  }

  function buildCourtSVG(rank, suitId) {
    const suitVector = SUIT_SVG_PATHS[suitId];
    if (rank === 13) {
      // King Crown Emblem
      return `
        <svg viewBox="0 0 64 76" aria-hidden="true">
          <path d="M12 36 L18 18 L27 28 L32 14 L37 28 L46 18 L52 36 Z" fill="currentColor" opacity="0.88"/>
          <rect x="13" y="38" width="38" height="6" rx="2" fill="currentColor" opacity="0.72"/>
          <circle cx="18" cy="15" r="2.6" fill="#c59c42"/>
          <circle cx="32" cy="11" r="3" fill="#c59c42"/>
          <circle cx="46" cy="15" r="2.6" fill="#c59c42"/>
          <g transform="translate(20, 47)" fill="currentColor">${suitVector}</g>
        </svg>`;
    }
    if (rank === 12) {
      // Queen Tiara Emblem
      return `
        <svg viewBox="0 0 64 76" aria-hidden="true">
          <path d="M14 37 C17 24 23 19 32 14 C41 19 47 24 50 37 Z" fill="none" stroke="currentColor" stroke-width="2.8" opacity="0.85"/>
          <path d="M21 37 L26 22 L32 30 L38 22 L43 37 Z" fill="currentColor" opacity="0.78"/>
          <circle cx="32" cy="14" r="3.2" fill="#c59c42"/>
          <circle cx="22" cy="21" r="2.2" fill="#c59c42"/>
          <circle cx="42" cy="21" r="2.2" fill="#c59c42"/>
          <rect x="15" y="38" width="34" height="5" rx="2.5" fill="currentColor" opacity="0.7"/>
          <g transform="translate(20, 47)" fill="currentColor">${suitVector}</g>
        </svg>`;
    }
    // Jack Heraldic Shield Emblem
    return `
      <svg viewBox="0 0 64 76" aria-hidden="true">
        <path d="M17 16 H47 V34 C47 45 39 52 32 56 C25 52 17 45 17 34 Z" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.85"/>
        <path d="M32 16 V55 M18 32 H46" stroke="#c59c42" stroke-width="1.8" opacity="0.75"/>
        <g transform="translate(21, 23) scale(0.92)" fill="currentColor">${suitVector}</g>
        <text x="32" y="70" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="2" fill="currentColor" opacity="0.62">VALETE</text>
      </svg>`;
  }

  function buildCardFaceInnerHTML(card) {
    const suitIcon = buildSuitSVG(card.suit);
    const rankLabel = RANK_LABELS[card.rank];

    let centerHTML = '';
    if (card.rank === 1) {
      if (card.suit === 'spades') {
        centerHTML = `<div class="card-center-suit ace-spades-suit">${suitIcon}</div>`;
      } else {
        centerHTML = `<div class="card-center-suit">${suitIcon}</div>`;
      }
    } else if (card.rank >= 11) {
      centerHTML = `<div class="card-court-frame">${buildCourtSVG(card.rank, card.suit)}</div>`;
    } else {
      const pips = PIP_LAYOUTS[card.rank]
        .map(
          ([x, y, flip]) =>
            `<span class="pip${flip ? ' flip' : ''}" style="left:${x}%;top:${y}%;">${suitIcon}</span>`
        )
        .join('');
      centerHTML = `
        <div class="pip-grid">${pips}</div>
        <div class="card-center-suit card-mobile-suit">${suitIcon}</div>
      `;
    }

    return `
      <div class="card-corner top-left">
        <span class="card-rank">${rankLabel}</span>
        <span class="card-suit-sm">${suitIcon}</span>
      </div>
      <div class="card-top-strip">${suitIcon}</div>
      <div class="card-center">${centerHTML}</div>
      <div class="card-corner bottom-right">
        <span class="card-rank">${rankLabel}</span>
        <span class="card-suit-sm">${suitIcon}</span>
      </div>
    `;
  }

  function createCardElement(card, opts = {}) {
    const el = document.createElement('div');
    const suit = SUIT_MAP[card.suit];
    el.className = `card ${card.faceUp ? 'face-up' : 'face-down'} ${suit.color}`;
    if (opts.playable) el.classList.add('playable');
    if (opts.selected) el.classList.add('selected');
    if (opts.justFlipped) el.classList.add('just-flipped');
    el.dataset.cardId = card.id;
    el.dataset.suit = card.suit;
    el.dataset.rank = String(card.rank);
    if (opts.pileType) el.dataset.pileType = opts.pileType;
    if (opts.pileIndex !== undefined) el.dataset.pileIndex = String(opts.pileIndex);
    if (opts.cardIndex !== undefined) el.dataset.cardIndex = String(opts.cardIndex);

    if (card.faceUp) {
      el.innerHTML = buildCardFaceInnerHTML(card);
    } else {
      el.innerHTML = `<div class="card-back-pattern"><div class="card-back-emblem"></div></div>`;
    }

    return el;
  }

  // --------------------------------------------------------------------------
  // Classic Bouncing Cards Victory Canvas Animation
  // --------------------------------------------------------------------------

  class VictoryCascade {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.rafId = null;
      this.running = false;
      this.activeCard = null;
      this.queue = [];
      this.handleResize = this.resize.bind(this);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    start(foundationRects) {
      this.stop();
      this.running = true;
      this.canvas.classList.remove('hidden');
      this.resize();
      window.addEventListener('resize', this.handleResize);

      this.queue = [];
      for (let rank = 13; rank >= 1; rank--) {
        for (let f = 0; f < 4; f++) {
          const rect = foundationRects[f] || {
            left: this.width * 0.55 + f * 90,
            top: 90,
            width: 90,
            height: 126,
          };
          this.queue.push({
            suit: SUITS[f],
            rank,
            x: rect.left,
            y: rect.top,
            w: rect.width,
            h: rect.height,
          });
        }
      }
      this.spawnNext();
      this.loop();
    }

    spawnNext() {
      if (this.queue.length === 0) {
        this.activeCard = null;
        return;
      }
      const next = this.queue.shift();
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.activeCard = {
        ...next,
        vx: dir * (3.2 + Math.random() * 4.2),
        vy: -(2.5 + Math.random() * 4.8),
        gravity: 0.44,
        bounce: 0.78 + Math.random() * 0.08,
      };
    }

    drawCard(c) {
      const { ctx } = this;
      const r = 8;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c.x + r, c.y);
      ctx.lineTo(c.x + c.w - r, c.y);
      ctx.quadraticCurveTo(c.x + c.w, c.y, c.x + c.w, c.y + r);
      ctx.lineTo(c.x + c.w, c.y + c.h - r);
      ctx.quadraticCurveTo(c.x + c.w, c.y + c.h, c.x + c.w - r, c.y + c.h);
      ctx.lineTo(c.x + r, c.y + c.h);
      ctx.quadraticCurveTo(c.x, c.y + c.h, c.x, c.y + c.h - r);
      ctx.lineTo(c.x, c.y + r);
      ctx.quadraticCurveTo(c.x, c.y, c.x + r, c.y);
      ctx.closePath();

      ctx.fillStyle = '#fcfbf7';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#c9c1b0';
      ctx.stroke();

      ctx.fillStyle = c.suit.color === 'red' ? '#c51d34' : '#181c24';
      const label = RANK_LABELS[c.rank];
      ctx.font = `700 ${Math.round(c.w * 0.19)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(label, c.x + c.w * 0.09, c.y + c.h * 0.06);
      ctx.fillText(c.suit.symbol, c.x + c.w * 0.09, c.y + c.h * 0.21);

      ctx.font = `${Math.round(c.w * 0.44)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.suit.symbol, c.x + c.w * 0.5, c.y + c.h * 0.54);
      ctx.restore();
    }

    loop() {
      if (!this.running) return;
      if (!this.activeCard) return;

      const c = this.activeCard;
      c.x += c.vx;
      c.y += c.vy;
      c.vy += c.gravity;

      if (c.y + c.h >= this.height) {
        c.y = this.height - c.h;
        c.vy = -Math.abs(c.vy) * c.bounce;
        if (Math.abs(c.vy) < 2) c.vy = -3.2;
      }

      this.drawCard(c);

      if (c.x + c.w < -10 || c.x > this.width + 10) {
        this.spawnNext();
      }

      this.rafId = requestAnimationFrame(() => this.loop());
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener('resize', this.handleResize);
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
      this.canvas.classList.add('hidden');
    }
  }

  // --------------------------------------------------------------------------
  // Guaranteed-Solvable Klondike Deck Generator (Forward Solver Verification)
  // --------------------------------------------------------------------------

  class SolvableDeckGenerator {
    constructor() {
      // Pre-verified solvable fallback seeds (tested with exact forward solver)
      this.fallbackSeeds = {
        1: [1001, 1075, 1223, 1297, 1445, 1593, 1630, 1704, 1741, 1815, 1852, 2037, 2074, 2111, 2148, 2185],
        3: [1001, 1075, 1186, 1223, 1260, 1297, 1445, 1593, 1741, 1815, 1852, 2000, 2037, 2074, 2111, 2148],
      };
      this.fallbackCursor = {
        1: Math.floor(Math.random() * 16),
        3: Math.floor(Math.random() * 16),
      };
      this.prefetched = { 1: null, 3: null };
      this.dailyCache = {};
      this.prefetchTimer = null;
    }

    now() {
      return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    }

    mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    suitColor(suitIdx) {
      return suitIdx === 1 || suitIdx === 3 ? 1 : 0; // 0=black (♠♣), 1=red (♥♦)
    }

    createRawDeck(rng = Math.random) {
      const deck = [];
      for (let s = 0; s < 4; s++) {
        for (let r = 1; r <= 13; r++) {
          deck.push((s << 4) | r);
        }
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck;
    }

    decodeDeck(rawDeck) {
      return rawDeck.map((code) => {
        const suit = SUITS[code >> 4];
        const rank = code & 15;
        return {
          id: `${suit.id}-${rank}`,
          suit: suit.id,
          color: suit.color,
          rank,
          faceUp: false,
        };
      });
    }

    dealState(rawDeck) {
      const tableaus = [[], [], [], [], [], [], []];
      const faceUpIdx = [0, 1, 2, 3, 4, 5, 6];
      let idx = 0;
      for (let c = 0; c < 7; c++) {
        for (let r = 0; r <= c; r++) {
          tableaus[c].push(rawDeck[idx++]);
        }
      }
      return {
        tableaus,
        faceUpIdx,
        foundations: [0, 0, 0, 0],
        stock: rawDeck.slice(idx),
        waste: [],
      };
    }

    cloneState(st) {
      return {
        tableaus: st.tableaus.map((col) => col.slice()),
        faceUpIdx: st.faceUpIdx.slice(),
        foundations: st.foundations.slice(),
        stock: st.stock.slice(),
        waste: st.waste.slice(),
      };
    }

    canSafeFoundation(card, f) {
      const s = card >> 4;
      const r = card & 15;
      if (f[s] !== r - 1) return false;
      if (r <= 2) return true;
      const oppMin = this.suitColor(s) === 1 ? Math.min(f[0], f[2]) : Math.min(f[1], f[3]);
      return oppMin >= r - 1;
    }

    autoAdvanceSafe(st) {
      let moved = true;
      while (moved) {
        moved = false;
        for (let c = 0; c < 7; c++) {
          const col = st.tableaus[c];
          if (col.length === 0) continue;
          const top = col[col.length - 1];
          if (this.canSafeFoundation(top, st.foundations)) {
            col.pop();
            st.foundations[top >> 4]++;
            st.faceUpIdx[c] = col.length ? Math.min(st.faceUpIdx[c], col.length - 1) : 0;
            moved = true;
          }
        }
        if (st.waste.length > 0) {
          const top = st.waste[st.waste.length - 1];
          if (this.canSafeFoundation(top, st.foundations)) {
            st.waste.pop();
            st.foundations[top >> 4]++;
            moved = true;
          }
        }
      }
    }

    stateKey(st) {
      let k =
        st.foundations.join(',') +
        '|' +
        st.stock.length +
        ':' +
        st.waste.length +
        ':' +
        (st.waste.length ? st.waste[st.waste.length - 1] : '');
      for (let c = 0; c < 7; c++) {
        const col = st.tableaus[c];
        k += '|' + st.faceUpIdx[c] + ':';
        for (let i = st.faceUpIdx[c]; i < col.length; i++) {
          k += col[i] + '.';
        }
      }
      return k;
    }

    isSolved(st) {
      if (
        st.foundations[0] === 13 &&
        st.foundations[1] === 13 &&
        st.foundations[2] === 13 &&
        st.foundations[3] === 13
      ) {
        return true;
      }
      if (st.stock.length === 0 && st.waste.length === 0) {
        for (let c = 0; c < 7; c++) {
          if (st.tableaus[c].length > 0 && st.faceUpIdx[c] > 0) return false;
        }
        return true;
      }
      return false;
    }

    scoreState(st) {
      let score =
        (st.foundations[0] + st.foundations[1] + st.foundations[2] + st.foundations[3]) * 25;
      let faceDown = 0;
      let emptyCols = 0;
      for (let c = 0; c < 7; c++) {
        if (st.tableaus[c].length === 0) emptyCols++;
        else faceDown += st.faceUpIdx[c];
      }
      return score - faceDown * 18 + emptyCols * 6 - (st.stock.length + st.waste.length) * 2;
    }

    generateMoves(st) {
      const moves = [];
      const f = st.foundations;

      for (let c = 0; c < 7; c++) {
        const col = st.tableaus[c];
        if (col.length === 0) continue;
        const top = col[col.length - 1];
        if (f[top >> 4] === (top & 15) - 1) {
          moves.push({ type: 't2f', src: c, prio: 80 });
        }
      }

      if (st.waste.length > 0) {
        const top = st.waste[st.waste.length - 1];
        if (f[top >> 4] === (top & 15) - 1) {
          moves.push({ type: 'w2f', prio: 78 });
        }
      }

      for (let src = 0; src < 7; src++) {
        const sCol = st.tableaus[src];
        if (sCol.length === 0) continue;
        const fIdx = st.faceUpIdx[src];

        for (let idx = fIdx; idx < sCol.length; idx++) {
          if (idx > fIdx) {
            const under = sCol[idx - 1];
            if (f[under >> 4] !== (under & 15) - 1) continue;
          }
          const lead = sCol[idx];
          const lr = lead & 15;
          const lc = this.suitColor(lead >> 4);

          for (let dst = 0; dst < 7; dst++) {
            if (dst === src) continue;
            const dCol = st.tableaus[dst];
            if (dCol.length === 0) {
              if (lr === 13 && idx > 0) {
                moves.push({ type: 't2t', src, idx, dst, prio: idx === fIdx ? 95 : 55 });
                break;
              }
            } else {
              const dTop = dCol[dCol.length - 1];
              if ((dTop & 15) === lr + 1 && this.suitColor(dTop >> 4) !== lc) {
                const revealsDown = idx === fIdx && fIdx > 0;
                moves.push({
                  type: 't2t',
                  src,
                  idx,
                  dst,
                  prio: revealsDown ? 100 + fIdx * 4 : idx === 0 ? 70 : 60,
                });
              }
            }
          }
        }
      }

      if (st.waste.length > 0) {
        const top = st.waste[st.waste.length - 1];
        const r = top & 15;
        const colr = this.suitColor(top >> 4);
        for (let dst = 0; dst < 7; dst++) {
          const dCol = st.tableaus[dst];
          if (dCol.length === 0) {
            if (r === 13) {
              moves.push({ type: 'w2t', dst, prio: 72 });
              break;
            }
          } else {
            const dTop = dCol[dCol.length - 1];
            if ((dTop & 15) === r + 1 && this.suitColor(dTop >> 4) !== colr) {
              moves.push({ type: 'w2t', dst, prio: 75 });
            }
          }
        }
      }

      if (st.stock.length > 0) {
        moves.push({ type: 'draw', prio: 40 });
      } else if (st.waste.length > 0) {
        moves.push({ type: 'recycle', prio: 20 });
      }

      return moves;
    }

    applyMove(st, mv, drawCount) {
      const ns = this.cloneState(st);
      if (mv.type === 't2f') {
        const col = ns.tableaus[mv.src];
        ns.foundations[col.pop() >> 4]++;
        ns.faceUpIdx[mv.src] = col.length ? Math.min(ns.faceUpIdx[mv.src], col.length - 1) : 0;
      } else if (mv.type === 'w2f') {
        ns.foundations[ns.waste.pop() >> 4]++;
      } else if (mv.type === 't2t') {
        const sCol = ns.tableaus[mv.src];
        ns.tableaus[mv.dst].push(...sCol.splice(mv.idx));
        ns.faceUpIdx[mv.src] = sCol.length ? Math.min(ns.faceUpIdx[mv.src], sCol.length - 1) : 0;
      } else if (mv.type === 'w2t') {
        ns.tableaus[mv.dst].push(ns.waste.pop());
      } else if (mv.type === 'draw') {
        const n = Math.min(drawCount, ns.stock.length);
        for (let i = 0; i < n; i++) ns.waste.push(ns.stock.pop());
      } else if (mv.type === 'recycle') {
        while (ns.waste.length > 0) ns.stock.push(ns.waste.pop());
      }
      this.autoAdvanceSafe(ns);
      return ns;
    }

    isRawDeckSolvable(rawDeck, drawCount, maxNodes = 1600) {
      const start = this.dealState(rawDeck);
      this.autoAdvanceSafe(start);
      if (this.isSolved(start)) return true;

      const visited = new Set([this.stateKey(start)]);
      const pq = [{ st: start, score: this.scoreState(start) }];
      let nodes = 0;

      while (pq.length > 0 && nodes < maxNodes) {
        let bestIdx = 0;
        for (let i = 1; i < pq.length; i++) {
          if (pq[i].score > pq[bestIdx].score) bestIdx = i;
        }
        const { st } = pq.splice(bestIdx, 1)[0];
        nodes++;

        const moves = this.generateMoves(st);
        for (const mv of moves) {
          const next = this.applyMove(st, mv, drawCount);
          if (this.isSolved(next)) return true;
          const key = this.stateKey(next);
          if (visited.has(key)) continue;
          visited.add(key);
          pq.push({ st: next, score: this.scoreState(next) + mv.prio * 0.2 });
        }

        if (pq.length > 400) {
          pq.sort((a, b) => b.score - a.score);
          pq.length = 200;
        }
      }
      return false;
    }

    findFreshSolvableRawDeck(drawCount, budgetMs = 130) {
      const maxNodes = drawCount === 1 ? 1100 : 1900;
      const deadline = this.now() + budgetMs;

      for (let attempt = 0; attempt < 24; attempt++) {
        const rawDeck = this.createRawDeck(Math.random);
        if (this.isRawDeckSolvable(rawDeck, drawCount, maxNodes)) {
          return rawDeck;
        }
        if (this.now() >= deadline) break;
      }

      // Guaranteed-solvable verified fallback seed if time budget is hit
      const seeds = this.fallbackSeeds[drawCount] || this.fallbackSeeds[1];
      const idx = this.fallbackCursor[drawCount] % seeds.length;
      this.fallbackCursor[drawCount] = (idx + 1) % seeds.length;
      return this.createRawDeck(this.mulberry32(seeds[idx]));
    }

    nextSolvableDeck(drawCount) {
      const mode = drawCount === 3 ? 3 : 1;
      let rawDeck = this.prefetched[mode];
      if (rawDeck) {
        this.prefetched[mode] = null;
      } else {
        rawDeck = this.findFreshSolvableRawDeck(mode);
      }
      this.schedulePrefetch(mode);
      return this.decodeDeck(rawDeck);
    }

    hashStringToSeed(str) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h >>> 0;
    }

    // One unique, fixed, immutable solvable deal per calendar day (verified for both Draw 3 and Draw 1)
    dailySolvableDeck(dateKey) {
      if (this.dailyCache[dateKey]) {
        return this.decodeDeck(this.dailyCache[dateKey]);
      }

      const baseSeed = this.hashStringToSeed(`paciencia-daily-fixed:${dateKey}`);
      for (let attempt = 0; attempt < 40; attempt++) {
        const seed = (baseSeed + Math.imul(attempt, 7919)) >>> 0;
        const rawDeck = this.createRawDeck(this.mulberry32(seed));
        if (this.isRawDeckSolvable(rawDeck, 3, 2000) && this.isRawDeckSolvable(rawDeck, 1, 1200)) {
          this.dailyCache[dateKey] = rawDeck;
          return this.decodeDeck(rawDeck);
        }
      }

      const dualVerifiedFallbacks = [1001, 1075, 1223, 1297, 1445, 1593, 1741, 1815, 1852, 2037, 2074, 2111, 2148];
      const fallbackSeed = dualVerifiedFallbacks[baseSeed % dualVerifiedFallbacks.length];
      const fallbackDeck = this.createRawDeck(this.mulberry32(fallbackSeed));
      this.dailyCache[dateKey] = fallbackDeck;
      return this.decodeDeck(fallbackDeck);
    }

    schedulePrefetch(drawCount) {
      if (this.prefetchTimer) clearTimeout(this.prefetchTimer);
      this.prefetchTimer = setTimeout(() => {
        this.prefetchTimer = null;
        if (!this.prefetched[drawCount]) {
          this.prefetched[drawCount] = this.findFreshSolvableRawDeck(drawCount, 180);
        }
      }, 120);
    }
  }

  // --------------------------------------------------------------------------
  // Klondike Solitaire Game Controller
  // --------------------------------------------------------------------------

  class SolitaireGame {
    constructor() {
      this.sound = new SoundFX();
      this.music = new BackgroundMusic();
      this.deckGenerator = new SolvableDeckGenerator();

      // DOM References
      this.dom = {
        score: document.getElementById('score-value'),
        moves: document.getElementById('moves-value'),
        timer: document.getElementById('timer-value'),
        stock: document.getElementById('stock-pile'),
        waste: document.getElementById('waste-pile'),
        foundations: Array.from({ length: 4 }, (_, i) => document.getElementById(`foundation-${i}`)),
        tableaus: Array.from({ length: 7 }, (_, i) => document.getElementById(`tableau-${i}`)),
        dragLayer: document.getElementById('drag-layer'),
        btnUndo: document.getElementById('btn-undo'),
        btnRedo: document.getElementById('btn-redo'),
        undoSliderPanel: document.getElementById('undo-slider-panel'),
        undoSliderRange: document.getElementById('undo-slider-range'),
        undoSliderLabel: document.getElementById('undo-slider-label'),
        undoSliderMeta: document.getElementById('undo-slider-meta'),
        undoSliderMaxLabel: document.getElementById('undo-slider-max-label'),
        btnCloseUndoSlider: document.getElementById('btn-close-undo-slider'),
        btnHint: document.getElementById('btn-hint'),
        btnRestart: document.getElementById('btn-restart'),
        btnNewGame: document.getElementById('btn-new-game'),
        btnDraw1: document.getElementById('btn-draw-1'),
        btnDraw3: document.getElementById('btn-draw-3'),
        btnHandedness: document.getElementById('btn-handedness'),
        handednessLabel: document.getElementById('handedness-label'),
        btnStats: document.getElementById('btn-stats'),
        dailyActiveBadge: document.getElementById('daily-active-badge'),
        btnInstall: document.getElementById('btn-install'),
        installModal: document.getElementById('install-modal'),
        btnCloseInstall: document.getElementById('btn-close-install'),
        btnTheme: document.getElementById('btn-theme'),
        musicControl: document.getElementById('music-control'),
        btnMusic: document.getElementById('btn-music'),
        musicMenu: document.getElementById('music-menu'),
        btnSound: document.getElementById('btn-sound'),
        btnRules: document.getElementById('btn-rules'),
        btnCloseRules: document.getElementById('btn-close-rules'),
        btnAutoComplete: document.getElementById('btn-autocomplete'),
        btnPlayAgain: document.getElementById('btn-play-again'),
        btnWinAgenda: document.getElementById('btn-win-agenda'),
        victoryModal: document.getElementById('victory-modal'),
        victorySubtitle: document.getElementById('victory-subtitle'),
        winMedalBanner: document.getElementById('win-medal-banner'),
        rulesModal: document.getElementById('rules-modal'),
        statsModal: document.getElementById('stats-modal'),
        btnCloseStats: document.getElementById('btn-close-stats'),
        tabStats: document.getElementById('tab-stats'),
        tabCalendar: document.getElementById('tab-calendar'),
        panelStats: document.getElementById('panel-stats'),
        panelCalendar: document.getElementById('panel-calendar'),
        statBestScore: document.getElementById('stat-best-score'),
        statBestScoreMode: document.getElementById('stat-best-score-mode'),
        statBestTime: document.getElementById('stat-best-time'),
        statBestTimeMode: document.getElementById('stat-best-time-mode'),
        statBestMoves: document.getElementById('stat-best-moves'),
        statBestMovesMode: document.getElementById('stat-best-moves-mode'),
        statWinRate: document.getElementById('stat-win-rate'),
        statWinSplit: document.getElementById('stat-win-split'),
        statGamesPlayed: document.getElementById('stat-games-played'),
        statGamesWon: document.getElementById('stat-games-won'),
        statCurrentStreak: document.getElementById('stat-current-streak'),
        statBestStreak: document.getElementById('stat-best-streak'),
        statAvgScore: document.getElementById('stat-avg-score'),
        statTotalTime: document.getElementById('stat-total-time'),
        statMedalsGold: document.getElementById('stat-medals-gold'),
        statMedalsSilver: document.getElementById('stat-medals-silver'),
        statMedalsBronze: document.getElementById('stat-medals-bronze'),
        timeChartBars: document.getElementById('time-chart-bars'),
        timeChartSummary: document.getElementById('time-chart-summary'),
        timeChartFootnote: document.getElementById('time-chart-footnote'),
        winTimeChartBars: document.getElementById('win-time-chart-bars'),
        winTimeChartSummary: document.getElementById('win-time-chart-summary'),
        winTimeChartFootnote: document.getElementById('win-time-chart-footnote'),
        top10Modal: document.getElementById('top10-modal'),
        top10Title: document.getElementById('top10-title'),
        top10List: document.getElementById('top10-list'),
        top10Empty: document.getElementById('top10-empty'),
        btnCloseTop10: document.getElementById('btn-close-top10'),
        top10TabScore: document.getElementById('top10-tab-score'),
        top10TabTime: document.getElementById('top10-tab-time'),
        top10TabMoves: document.getElementById('top10-tab-moves'),
        btnResetStats: document.getElementById('btn-reset-stats'),
        calPrevYear: document.getElementById('cal-prev-year'),
        calPrevMonth: document.getElementById('cal-prev-month'),
        calNextMonth: document.getElementById('cal-next-month'),
        calNextYear: document.getElementById('cal-next-year'),
        calToday: document.getElementById('cal-today'),
        calMonthLabel: document.getElementById('cal-month-label'),
        calGrid: document.getElementById('cal-grid'),
        calDayTitle: document.getElementById('cal-day-title'),
        calDayStatus: document.getElementById('cal-day-status'),
        btnPlayDaily: document.getElementById('btn-play-daily'),
        calCompletedBadge: document.getElementById('cal-completed-badge'),
        victoryCanvas: document.getElementById('victory-canvas'),
        winRecordsBanner: document.getElementById('win-records-banner'),
        winStatScore: document.getElementById('win-stat-score'),
        winScore: document.getElementById('win-score'),
        winScoreBadge: document.getElementById('win-score-badge'),
        winScoreMeta: document.getElementById('win-score-meta'),
        winStatTime: document.getElementById('win-stat-time'),
        winTime: document.getElementById('win-time'),
        winTimeBadge: document.getElementById('win-time-badge'),
        winTimeMeta: document.getElementById('win-time-meta'),
        winStatMoves: document.getElementById('win-stat-moves'),
        winMoves: document.getElementById('win-moves'),
        winMovesBadge: document.getElementById('win-moves-badge'),
        winMovesMeta: document.getElementById('win-moves-meta'),
        winStatStreak: document.getElementById('win-stat-streak'),
        winStreak: document.getElementById('win-streak'),
        winStreakBadge: document.getElementById('win-streak-badge'),
        winStreakMeta: document.getElementById('win-streak-meta'),
        toast: document.getElementById('toast'),
        board: document.getElementById('game-board'),
      };

      this.cascade = new VictoryCascade(this.dom.victoryCanvas);

      // Persistent Preferences & Local Stats
      this.drawCount = Number(localStorage.getItem(STORAGE_KEYS.DRAW_COUNT)) === 3 ? 3 : 1;
      const savedSound = localStorage.getItem(STORAGE_KEYS.SOUND);
      this.sound.enabled = savedSound === null ? true : savedSound === 'true';
      const savedMusicTrack = localStorage.getItem(STORAGE_KEYS.MUSIC_TRACK);
      const savedMusicLegacy = localStorage.getItem(STORAGE_KEYS.MUSIC);
      const initialTrack =
        savedMusicTrack && (savedMusicTrack === 'off' || this.music.tracks[savedMusicTrack])
          ? savedMusicTrack
          : savedMusicLegacy === 'true'
          ? 'lounge'
          : 'off';
      this.music.trackId = initialTrack;
      this.music.enabled = initialTrack !== 'off';
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      this.themeIndex = Math.max(0, THEMES.indexOf(savedTheme || 'emerald'));
      this.handedness = localStorage.getItem(STORAGE_KEYS.HANDEDNESS) === 'left' ? 'left' : 'right';
      this.stats = this.loadStats();
      this.dailyRecords = this.loadDailyRecords();
      this.backfillWinTimesIfNeeded();
      this.backfillWinRecordsIfNeeded();

      // Calendar UI State (infinite navigation, defaulting to nearest unsolved day)
      const now = new Date();
      this.calViewYear = now.getFullYear();
      this.calViewMonth = now.getMonth();
      this.calSelectedKey = getLocalTodayKey();
      this.focusCalendarDate(this.getNearestUnsolvedDailyKey());
      this.activeStatsTab = 'stats';
      this.activeTop10Metric = 'score';
      this.lastWinRecordId = null;
      this.resetArmed = false;
      this.resetArmTimer = null;

      // Game State
      this.stock = [];
      this.waste = [];
      this.foundations = [[], [], [], []];
      this.tableaus = [[], [], [], [], [], [], []];
      this.history = [];
      this.redoHistory = [];
      this.undoSliderOpen = false;
      this.lastSliderSoundAt = 0;
      this.score = 0;
      this.moves = 0;
      this.elapsedSeconds = 0;
      this.timerStarted = false;
      this.timerInterval = null;
      this.hasWon = false;
      this.autoCompleting = false;
      this.gameStartedCounted = false;
      this.gameTimeFlushed = false;
      this.activeDailyKey = null;
      this.recentlyFlippedIds = new Set();
      this.scoredFoundationCards = new Set();
      this.scoredWasteCards = new Set();
      this.scoredFlippedCards = new Set();

      // Interaction & PWA State
      this.selected = null; // { pileType, pileIndex, cardIndex }
      this.drag = null;
      this.lastTap = { cardId: null, time: 0 };
      this.toastTimer = null;
      this.hintTimer = null;
      this.autoCompleteTimer = null;
      this.deferredInstallPrompt = null;

      this.applyPreferencesToUI();
      this.bindEvents();
      this.setupPWAInstall();
      if (!this.restoreSavedGame()) {
        this.newGame();
      }
    }

    // ------------------------------------------------------------------------
    // Local Statistics, Daily Records & Active Game Persistence
    // ------------------------------------------------------------------------

    defaultStats() {
      const legacyBest = Number(localStorage.getItem(STORAGE_KEYS.BEST_SCORE) || 0);
      return {
        gamesPlayed: 0,
        gamesWon: 0,
        dailyWins: 0,
        freeWins: 0,
        abandonedDailyDates: [],
        winRateMigrationV157: true,
        currentStreak: 0,
        bestStreak: 0,
        bestScore: Number.isFinite(legacyBest) ? legacyBest : 0,
        bestScoreMode: null,
        bestScoreDate: null,
        bestTimeSec: null,
        bestTimeMode: null,
        bestTimeDate: null,
        bestMoves: null,
        bestMovesMode: null,
        bestMovesDate: null,
        totalWinScore: 0,
        totalPlayTimeSec: 0,
        winTimes: [],
        winTimesBackfilledV180: false,
        winRecords: [],
        winRecordsBackfilledV190: false,
      };
    }

    normalizeWinRecord(raw, fallbackIdx = 0) {
      if (!raw || typeof raw !== 'object') return null;
      const score = Number(raw.score);
      const timeSec = Number(raw.timeSec);
      const moves = Number(raw.moves);
      const hasScore = Number.isFinite(score) && score >= 0;
      const hasTime = Number.isFinite(timeSec) && timeSec >= 0;
      const hasMoves = Number.isFinite(moves) && moves >= 0;
      if (!hasScore && !hasTime && !hasMoves) return null;
      const mode = raw.mode === 'daily' ? 'daily' : 'free';
      const dateKey = typeof raw.dateKey === 'string' && raw.dateKey ? raw.dateKey : null;
      const playedAt = typeof raw.playedAt === 'string' && raw.playedAt ? raw.playedAt : dateKey || getLocalTodayKey();
      const id = typeof raw.id === 'string' && raw.id ? raw.id : `w-${playedAt}-${fallbackIdx}`;
      return {
        id,
        score: hasScore ? Math.round(score) : null,
        timeSec: hasTime ? Math.round(timeSec) : null,
        moves: hasMoves ? Math.round(moves) : null,
        mode,
        dateKey,
        playedAt,
      };
    }

    pruneWinRecords(records) {
      if (!Array.isArray(records) || records.length <= 500) return records;
      const keepIds = new Set();
      const addTop = (list, cmp, limit = 25) => {
        list
          .slice()
          .sort(cmp)
          .slice(0, limit)
          .forEach((r) => keepIds.add(r.id));
      };
      addTop(
        records.filter((r) => r.score !== null),
        (a, b) => b.score - a.score || (a.timeSec ?? 999999) - (b.timeSec ?? 999999)
      );
      addTop(
        records.filter((r) => r.timeSec !== null),
        (a, b) => a.timeSec - b.timeSec || (b.score ?? 0) - (a.score ?? 0)
      );
      addTop(
        records.filter((r) => r.moves !== null),
        (a, b) => a.moves - b.moves || (a.timeSec ?? 999999) - (b.timeSec ?? 999999)
      );
      records.slice(-200).forEach((r) => keepIds.add(r.id));
      return records.filter((r) => keepIds.has(r.id));
    }

    loadStats() {
      const base = this.defaultStats();
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.STATS);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;
        const needsWinRateMigration = !parsed.winRateMigrationV157;
        const gamesWon = Math.max(0, Number(parsed.gamesWon) || 0);
        const gamesPlayed = needsWinRateMigration
          ? gamesWon
          : Math.max(gamesWon, Number(parsed.gamesPlayed) || 0);
        const abandonedDailyDates = needsWinRateMigration
          ? []
          : Array.isArray(parsed.abandonedDailyDates)
          ? Array.from(new Set(parsed.abandonedDailyDates.filter((k) => typeof k === 'string')))
          : [];
        const winTimes = Array.isArray(parsed.winTimes)
          ? parsed.winTimes
              .map((t) => Number(t))
              .filter((t) => Number.isFinite(t) && t >= 0)
              .map((t) => Math.round(t))
          : [];
        const winRecords = Array.isArray(parsed.winRecords)
          ? parsed.winRecords.map((r, i) => this.normalizeWinRecord(r, i)).filter(Boolean)
          : [];
        const loaded = {
          ...base,
          ...parsed,
          gamesWon,
          gamesPlayed,
          abandonedDailyDates,
          winTimes,
          winTimesBackfilledV180: Boolean(parsed.winTimesBackfilledV180),
          winRecords,
          winRecordsBackfilledV190: Boolean(parsed.winRecordsBackfilledV190),
          winRateMigrationV157: true,
          bestScore: Math.max(base.bestScore, Number(parsed.bestScore) || 0),
        };
        if (needsWinRateMigration) {
          try {
            localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(loaded));
          } catch (_) {
            // Ignore quota errors
          }
        }
        return loaded;
      } catch (_) {
        return base;
      }
    }

    backfillWinTimesIfNeeded() {
      if (!Array.isArray(this.stats.winTimes)) {
        this.stats.winTimes = [];
      }
      if (this.stats.winTimesBackfilledV180) return;

      const recovered = [];
      Object.values(this.dailyRecords || {}).forEach((rec) => {
        if (rec && Number.isFinite(Number(rec.bestTimeSec)) && Number(rec.bestTimeSec) >= 0) {
          recovered.push(Math.round(Number(rec.bestTimeSec)));
        }
      });
      if (
        this.stats.bestTimeSec !== null &&
        Number.isFinite(Number(this.stats.bestTimeSec)) &&
        this.stats.bestTimeMode === 'free'
      ) {
        recovered.push(Math.round(Number(this.stats.bestTimeSec)));
      }

      if (this.stats.winTimes.length === 0 && recovered.length > 0) {
        this.stats.winTimes = recovered;
      }
      this.stats.winTimesBackfilledV180 = true;
      this.saveStats();
    }

    backfillWinRecordsIfNeeded() {
      if (!Array.isArray(this.stats.winRecords)) {
        this.stats.winRecords = [];
      }
      if (this.stats.winRecordsBackfilledV190) return;

      if (this.stats.winRecords.length === 0) {
        const recovered = [];
        Object.entries(this.dailyRecords || {}).forEach(([dateKey, rec]) => {
          if (!rec || typeof rec !== 'object') return;
          const normalized = this.normalizeWinRecord({
            id: `daily-${dateKey}`,
            score: rec.bestScore,
            timeSec: rec.bestTimeSec,
            moves: rec.bestMoves,
            mode: 'daily',
            dateKey,
            playedAt: rec.completedAt || dateKey,
          });
          if (normalized) recovered.push(normalized);
        });

        // Recover existing free-mode personal bests if they aren't already represented
        const hasFreeScore = this.stats.bestScore > 0 && this.stats.bestScoreMode === 'free';
        const hasFreeTime = this.stats.bestTimeSec !== null && this.stats.bestTimeMode === 'free';
        const hasFreeMoves = this.stats.bestMoves !== null && this.stats.bestMovesMode === 'free';
        if (hasFreeScore || hasFreeTime || hasFreeMoves) {
          const freeRec = this.normalizeWinRecord({
            id: 'free-legacy-best',
            score: hasFreeScore ? this.stats.bestScore : null,
            timeSec: hasFreeTime ? this.stats.bestTimeSec : null,
            moves: hasFreeMoves ? this.stats.bestMoves : null,
            mode: 'free',
            dateKey: null,
            playedAt: getLocalTodayKey(),
          });
          if (freeRec) recovered.push(freeRec);
        }

        if (recovered.length > 0) {
          this.stats.winRecords = recovered;
        }
      }

      this.stats.winRecordsBackfilledV190 = true;
      this.saveStats();
    }

    saveStats() {
      try {
        localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(this.stats));
        localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(this.stats.bestScore || 0));
      } catch (_) {
        // Ignore quota errors
      }
    }

    loadDailyRecords() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.DAILY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (_) {
        return {};
      }
    }

    saveDailyRecords() {
      try {
        localStorage.setItem(STORAGE_KEYS.DAILY, JSON.stringify(this.dailyRecords));
      } catch (_) {
        // Ignore quota errors
      }
    }

    getMedalCounts() {
      const counts = { gold: 0, silver: 0, bronze: 0 };
      Object.values(this.dailyRecords).forEach((rec) => {
        if (rec && counts[rec.tier] !== undefined) counts[rec.tier] += 1;
      });
      return counts;
    }

    formatDurationLong(totalSec) {
      const sec = Math.max(0, Math.floor(totalSec || 0));
      const hrs = Math.floor(sec / 3600);
      const mins = Math.floor((sec % 3600) / 60);
      const rem = sec % 60;
      if (hrs > 0) {
        return `${hrs}h ${String(mins).padStart(2, '0')}m`;
      }
      return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }

    updateDailyBadge() {
      if (!this.dom.dailyActiveBadge) return;
      if (this.activeDailyKey) {
        this.dom.dailyActiveBadge.textContent = `📅 ${formatDateBR(this.activeDailyKey)}`;
        this.dom.dailyActiveBadge.classList.remove('hidden');
      } else {
        this.dom.dailyActiveBadge.classList.add('hidden');
      }
    }

    clearSavedGame() {
      try {
        localStorage.removeItem(STORAGE_KEYS.SAVED_GAME);
      } catch (_) {
        // Ignore storage errors
      }
    }

    encodeCardCompact(card) {
      const suitIdx = SUITS.findIndex((s) => s.id === card.suit);
      return ((suitIdx >= 0 ? suitIdx : 0) << 5) | ((card.rank & 15) << 1) | (card.faceUp ? 1 : 0);
    }

    decodeCardCompact(code) {
      const n = Number(code) || 0;
      const suit = SUITS[(n >> 5) & 3] || SUITS[0];
      const rank = (n >> 1) & 15;
      return {
        id: `${suit.id}-${rank}`,
        suit: suit.id,
        color: suit.color,
        rank,
        faceUp: Boolean(n & 1),
      };
    }

    encodeCardIdCompact(cardId) {
      if (typeof cardId !== 'string') return -1;
      const dash = cardId.indexOf('-');
      if (dash <= 0) return -1;
      const suitId = cardId.slice(0, dash);
      const rank = Number(cardId.slice(dash + 1));
      const suitIdx = SUITS.findIndex((s) => s.id === suitId);
      if (suitIdx < 0 || !(rank >= 1 && rank <= 13)) return -1;
      return (suitIdx << 4) | rank;
    }

    decodeCardIdCompact(code) {
      const n = Number(code);
      if (!Number.isInteger(n) || n < 0) return null;
      const suit = SUITS[(n >> 4) & 3];
      const rank = n & 15;
      if (!suit || !(rank >= 1 && rank <= 13)) return null;
      return `${suit.id}-${rank}`;
    }

    serializeSnapshotCompact(snap) {
      return {
        st: snap.stock.map((c) => this.encodeCardCompact(c)),
        wa: snap.waste.map((c) => this.encodeCardCompact(c)),
        fo: snap.foundations.map((f) => f.map((c) => this.encodeCardCompact(c))),
        ta: snap.tableaus.map((t) => t.map((c) => this.encodeCardCompact(c))),
        sc: snap.score,
        mv: snap.moves,
        sf: Array.from(snap.scoredFoundationCards, (id) => this.encodeCardIdCompact(id)).filter((v) => v >= 0),
        sw: Array.from(snap.scoredWasteCards, (id) => this.encodeCardIdCompact(id)).filter((v) => v >= 0),
        sl: Array.from(snap.scoredFlippedCards, (id) => this.encodeCardIdCompact(id)).filter((v) => v >= 0),
      };
    }

    deserializeSnapshotCompact(raw) {
      if (
        !raw ||
        !Array.isArray(raw.st) ||
        !Array.isArray(raw.wa) ||
        !Array.isArray(raw.fo) ||
        raw.fo.length !== 4 ||
        !Array.isArray(raw.ta) ||
        raw.ta.length !== 7
      ) {
        return null;
      }
      const stock = raw.st.map((c) => this.decodeCardCompact(c));
      const waste = raw.wa.map((c) => this.decodeCardCompact(c));
      const foundations = raw.fo.map((f) => (Array.isArray(f) ? f.map((c) => this.decodeCardCompact(c)) : []));
      const tableaus = raw.ta.map((t) => (Array.isArray(t) ? t.map((c) => this.decodeCardCompact(c)) : []));
      const totalCards =
        stock.length +
        waste.length +
        foundations.reduce((sum, f) => sum + f.length, 0) +
        tableaus.reduce((sum, t) => sum + t.length, 0);
      if (totalCards !== 52) return null;

      const decodeIdSet = (arr) => {
        const out = new Set();
        if (Array.isArray(arr)) {
          for (const item of arr) {
            const id = typeof item === 'string' ? item : this.decodeCardIdCompact(item);
            if (id) out.add(id);
          }
        }
        return out;
      };

      return {
        stock,
        waste,
        foundations,
        tableaus,
        score: Math.max(0, Number(raw.sc) || 0),
        moves: Math.max(0, Number(raw.mv) || 0),
        scoredFoundationCards: decodeIdSet(raw.sf),
        scoredWasteCards: decodeIdSet(raw.sw),
        scoredFlippedCards: decodeIdSet(raw.sl),
      };
    }

    saveActiveGame() {
      if (
        this.hasWon ||
        (this.moves === 0 && this.elapsedSeconds === 0 && this.getHistoryTotal() === 0) ||
        !this.initialDeck ||
        this.initialDeck.length !== 52
      ) {
        this.clearSavedGame();
        return;
      }
      const basePayload = {
        version: 2,
        activeDailyKey: this.activeDailyKey,
        drawCount: this.drawCount,
        initialDeck: this.initialDeck,
        stock: this.stock,
        waste: this.waste,
        foundations: this.foundations,
        tableaus: this.tableaus,
        score: this.score,
        moves: this.moves,
        elapsedSeconds: this.elapsedSeconds,
        scoredFoundationCards: Array.from(this.scoredFoundationCards),
        scoredWasteCards: Array.from(this.scoredWasteCards),
        scoredFlippedCards: Array.from(this.scoredFlippedCards),
      };
      const serializedHistory = this.history.map((s) => this.serializeSnapshotCompact(s));
      const serializedRedo = this.redoHistory.map((s) => this.serializeSnapshotCompact(s));
      try {
        localStorage.setItem(
          STORAGE_KEYS.SAVED_GAME,
          JSON.stringify({
            ...basePayload,
            history: serializedHistory,
            redoHistory: serializedRedo,
          })
        );
      } catch (_) {
        // Fallback if storage quota is tight: preserve initial state + recent undo/redo states
        try {
          const trimmedHistory =
            serializedHistory.length > 200
              ? [serializedHistory[0], ...serializedHistory.slice(-199)]
              : serializedHistory;
          const trimmedRedo = serializedRedo.slice(-100);
          localStorage.setItem(
            STORAGE_KEYS.SAVED_GAME,
            JSON.stringify({
              ...basePayload,
              history: trimmedHistory,
              redoHistory: trimmedRedo,
            })
          );
        } catch (__) {
          // Last-resort fallback: preserve current board state without history
          try {
            localStorage.setItem(STORAGE_KEYS.SAVED_GAME, JSON.stringify(basePayload));
          } catch (___) {
            // Ignore quota errors
          }
        }
      }
    }

    restoreSavedGame() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.SAVED_GAME);
        if (!raw) return false;
        const saved = JSON.parse(raw);
        const restoredHistory = Array.isArray(saved && saved.history)
          ? saved.history.map((s) => this.deserializeSnapshotCompact(s)).filter(Boolean)
          : [];
        const restoredRedo = Array.isArray(saved && saved.redoHistory)
          ? saved.redoHistory.map((s) => this.deserializeSnapshotCompact(s)).filter(Boolean)
          : [];
        if (
          !saved ||
          !Array.isArray(saved.initialDeck) ||
          saved.initialDeck.length !== 52 ||
          !Array.isArray(saved.stock) ||
          !Array.isArray(saved.waste) ||
          !Array.isArray(saved.foundations) ||
          saved.foundations.length !== 4 ||
          !Array.isArray(saved.tableaus) ||
          saved.tableaus.length !== 7 ||
          !(
            Number(saved.moves) > 0 ||
            Number(saved.elapsedSeconds) > 0 ||
            restoredHistory.length > 0 ||
            restoredRedo.length > 0
          )
        ) {
          this.clearSavedGame();
          return false;
        }

        const totalCards =
          saved.stock.length +
          saved.waste.length +
          saved.foundations.reduce((sum, f) => sum + (Array.isArray(f) ? f.length : 0), 0) +
          saved.tableaus.reduce((sum, t) => sum + (Array.isArray(t) ? t.length : 0), 0);
        if (totalCards !== 52) {
          this.clearSavedGame();
          return false;
        }

        if (saved.activeDailyKey) {
          if (
            compareDateKeys(saved.activeDailyKey, getLocalTodayKey()) > 0 ||
            this.isDailyCompleted(saved.activeDailyKey)
          ) {
            this.clearSavedGame();
            return false;
          }
        }

        this.activeDailyKey = saved.activeDailyKey || null;
        this.drawCount = Number(saved.drawCount) === 3 ? 3 : 1;
        this.initialDeck = this.cloneCards(saved.initialDeck);
        this.stock = this.cloneCards(saved.stock);
        this.waste = this.cloneCards(saved.waste);
        this.foundations = saved.foundations.map((f) => this.cloneCards(f));
        this.tableaus = saved.tableaus.map((t) => this.cloneCards(t));
        this.history = restoredHistory;
        this.redoHistory = restoredRedo;
        this.score = Math.max(0, Number(saved.score) || 0);
        this.moves = Math.max(0, Number(saved.moves) || 0);
        this.elapsedSeconds = Math.max(0, Number(saved.elapsedSeconds) || 0);
        this.timerStarted = false;
        this.hasWon = false;
        this.autoCompleting = false;
        this.gameStartedCounted = true;
        this.gameTimeFlushed = false;
        this.selected = null;
        this.recentlyFlippedIds.clear();
        this.scoredFoundationCards = new Set(Array.isArray(saved.scoredFoundationCards) ? saved.scoredFoundationCards : []);
        this.scoredWasteCards = new Set(Array.isArray(saved.scoredWasteCards) ? saved.scoredWasteCards : []);
        this.scoredFlippedCards = new Set(Array.isArray(saved.scoredFlippedCards) ? saved.scoredFlippedCards : []);

        this.applyPreferencesToUI();
        this.updateDailyBadge();
        this.render();
        this.checkPostMoveState();
        this.showToast('Partida anterior retomada');
        return true;
      } catch (_) {
        this.clearSavedGame();
        return false;
      }
    }

    flushAbandonedGameStats() {
      if (!this.gameStartedCounted || this.hasWon || this.gameTimeFlushed) return;
      this.gameTimeFlushed = true;
      this.stats.totalPlayTimeSec += this.elapsedSeconds;

      if (this.activeDailyKey) {
        // Record unfinished daily challenge at most once; if completed later, it converts into a win without double-counting
        if (!Array.isArray(this.stats.abandonedDailyDates)) {
          this.stats.abandonedDailyDates = [];
        }
        if (!this.stats.abandonedDailyDates.includes(this.activeDailyKey)) {
          this.stats.abandonedDailyDates.push(this.activeDailyKey);
          this.stats.gamesPlayed += 1;
        }
      } else {
        this.stats.gamesPlayed += 1;
      }

      this.stats.currentStreak = 0;
      this.saveStats();
    }

    // ------------------------------------------------------------------------
    // Initialization & Preferences
    // ------------------------------------------------------------------------

    applyPreferencesToUI() {
      document.body.dataset.theme = THEMES[this.themeIndex];
      document.body.dataset.handedness = this.handedness;
      this.dom.btnSound.setAttribute('aria-pressed', String(this.sound.enabled));
      if (this.dom.btnMusic) {
        const trackLabel = MUSIC_TRACK_LABELS[this.music.trackId] || 'Desligada';
        this.dom.btnMusic.setAttribute('aria-pressed', String(this.music.enabled));
        this.dom.btnMusic.title = `Música de fundo: ${trackLabel}`;
      }
      if (this.dom.musicMenu) {
        this.dom.musicMenu.querySelectorAll('.music-option').forEach((opt) => {
          const isSelected = opt.dataset.track === this.music.trackId;
          opt.classList.toggle('active', isSelected);
          opt.setAttribute('aria-checked', String(isSelected));
        });
      }
      this.dom.btnDraw1.classList.toggle('active', this.drawCount === 1);
      this.dom.btnDraw3.classList.toggle('active', this.drawCount === 3);
      if (this.dom.btnHandedness) {
        this.dom.btnHandedness.setAttribute('aria-pressed', String(this.handedness === 'left'));
      }
      if (this.dom.handednessLabel) {
        this.dom.handednessLabel.textContent = this.handedness === 'left' ? 'Canhoto' : 'Destro';
      }
      const versionEl = document.getElementById('app-version');
      if (versionEl) versionEl.textContent = `Paciência v${GAME_VERSION}`;
    }

    positionMusicMenu() {
      if (!this.dom.btnMusic || !this.dom.musicMenu) return;
      const rect = typeof this.dom.btnMusic.getBoundingClientRect === 'function'
        ? this.dom.btnMusic.getBoundingClientRect()
        : { left: 12, bottom: 56, width: 32 };
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 640;
      const margin = 12;
      const measuredW = this.dom.musicMenu.offsetWidth;
      const menuW = measuredW > 0 ? measuredW : Math.min(244, Math.max(180, vw - margin * 2));
      const measuredH = this.dom.musicMenu.offsetHeight;
      const menuH = measuredH > 0 ? measuredH : 290;
      const idealLeft = rect.left + (rect.width || 0) / 2 - menuW / 2;
      const left = Math.max(margin, Math.min(idealLeft, vw - menuW - margin));
      const top = Math.max(margin, Math.min((rect.bottom || 56) + 8, vh - menuH - margin));
      this.dom.musicMenu.style.left = `${Math.round(left)}px`;
      this.dom.musicMenu.style.top = `${Math.round(top)}px`;
    }

    createShuffledDeck(dailyDateKey = null) {
      if (dailyDateKey) {
        return this.deckGenerator.dailySolvableDeck(dailyDateKey);
      }
      return this.deckGenerator.nextSolvableDeck(this.drawCount);
    }

    isDailyCompleted(dateKey) {
      if (!dateKey) return false;
      if (this.dailyRecords && this.dailyRecords[dateKey]) return true;
      const latest = this.loadDailyRecords();
      if (latest && latest[dateKey]) {
        this.dailyRecords = { ...latest, ...this.dailyRecords };
        return true;
      }
      return false;
    }

    startDailyChallenge(dateKey) {
      const todayKey = getLocalTodayKey();
      if (!dateKey || compareDateKeys(dateKey, todayKey) > 0) {
        this.showToast('Não é possível jogar datas futuras.');
        return;
      }
      if (this.isDailyCompleted(dateKey)) {
        this.showToast('Este desafio diário já foi concluído e não pode ser jogado novamente.');
        return;
      }
      // If clicking the exact same daily challenge already active in progress, resume instead of losing progress
      if (this.activeDailyKey === dateKey && !this.hasWon) {
        if (this.dom.statsModal) this.dom.statsModal.classList.add('hidden');
        this.showToast(`Continuando desafio de ${formatDateBR(dateKey)}`);
        return;
      }
      this.newGame(dateKey);
      if (this.dom.statsModal) this.dom.statsModal.classList.add('hidden');
      this.showToast(`Desafio diário: ${formatDateBR(dateKey)}`);
    }

    restartGame() {
      if (!this.initialDeck || this.initialDeck.length !== 52) return;
      if (this.activeDailyKey && (this.hasWon || this.isDailyCompleted(this.activeDailyKey))) {
        this.showToast('Desafio diário já concluído não pode ser reiniciado.');
        return;
      }
      if (this.autoCompleting || (this.moves === 0 && !this.hasWon)) return;
      const keepClock = !this.hasWon;
      this.newGame(this.activeDailyKey, this.initialDeck, { isRestart: true, preserveTimer: keepClock });
      this.showToast('Partida reiniciada');
    }

    newGame(dailyDateKey = null, overrideDeck = null, opts = {}) {
      if (dailyDateKey && compareDateKeys(dailyDateKey, getLocalTodayKey()) > 0) {
        this.showToast('Não é possível jogar datas futuras.');
        return;
      }
      if (dailyDateKey && this.isDailyCompleted(dailyDateKey)) {
        this.showToast('Este desafio diário já foi concluído e não pode ser jogado novamente.');
        return;
      }

      const preserveTimer = Boolean(opts && opts.preserveTimer && !this.hasWon);
      const preservedElapsed = preserveTimer ? this.elapsedSeconds : 0;
      const preservedStarted = preserveTimer ? this.gameStartedCounted : false;

      if (opts && opts.isRestart) {
        // Only flush elapsed time into totalPlayTimeSec when resetting the clock;
        // when preserveTimer is true, elapsedSeconds keeps running and will be recorded on win/abandon.
        if (!preserveTimer && this.gameStartedCounted && !this.hasWon && !this.gameTimeFlushed) {
          this.stats.totalPlayTimeSec += this.elapsedSeconds;
          this.saveStats();
        }
      } else {
        this.flushAbandonedGameStats();
      }
      this.clearSavedGame();
      if (!preserveTimer) {
        this.stopTimer();
      }
      if (this.autoCompleteTimer) {
        clearTimeout(this.autoCompleteTimer);
        this.autoCompleteTimer = null;
      }
      this.cascade.stop();
      this.closeUndoSlider();
      this.closeTop10Modal();
      this.lastWinRecordId = null;
      this.dom.victoryModal.classList.add('hidden');
      this.dom.btnAutoComplete.classList.add('hidden');

      this.activeDailyKey = dailyDateKey || null;
      this.updateDailyBadge();

      const deck = overrideDeck
        ? this.cloneCards(overrideDeck)
        : this.createShuffledDeck(this.activeDailyKey);
      this.initialDeck = this.cloneCards(deck);
      this.stock = [];
      this.waste = [];
      this.foundations = [[], [], [], []];
      this.tableaus = [[], [], [], [], [], [], []];
      this.history = [];
      this.redoHistory = [];
      this.score = 0;
      this.moves = 0;
      this.elapsedSeconds = preservedElapsed;
      this.timerStarted = preserveTimer ? Boolean(this.timerInterval) : false;
      this.hasWon = false;
      this.autoCompleting = false;
      this.gameStartedCounted = preservedStarted;
      this.gameTimeFlushed = false;
      this.selected = null;
      this.recentlyFlippedIds.clear();
      this.scoredFoundationCards.clear();
      this.scoredWasteCards.clear();
      this.scoredFlippedCards.clear();

      // Deal 7 tableau columns (1..7 cards, top card face-up)
      let cursor = 0;
      for (let col = 0; col < 7; col++) {
        for (let row = 0; row <= col; row++) {
          const card = deck[cursor++];
          card.faceUp = row === col;
          this.tableaus[col].push(card);
        }
      }

      // Remaining 24 cards go to stock
      while (cursor < deck.length) {
        const card = deck[cursor++];
        card.faceUp = false;
        this.stock.push(card);
      }

      if (preserveTimer) {
        if (!this.timerInterval) {
          this.timerStarted = false;
          this.ensureTimerStarted();
        } else {
          this.markGameStarted();
        }
        this.saveActiveGame();
      }

      this.render();
      this.sound.playFlip();
    }

    // ------------------------------------------------------------------------
    // Timer & HUD
    // ------------------------------------------------------------------------

    markGameStarted() {
      // Only flag match as started; gamesPlayed is committed on win or explicit abandonment so
      // in-progress/paused games are never prematurely counted as non-victories.
      this.gameStartedCounted = true;
    }

    ensureTimerStarted() {
      this.markGameStarted();
      if (this.timerStarted || this.hasWon) return;
      this.timerStarted = true;
      this.timerInterval = setInterval(() => {
        this.elapsedSeconds += 1;
        this.updateHUD();
      }, 1000);
    }

    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    }

    formatTime(totalSec) {
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    updateHUD() {
      this.dom.score.textContent = String(this.score);
      this.dom.moves.textContent = String(this.moves);
      this.dom.timer.textContent = this.formatTime(this.elapsedSeconds);
      this.dom.btnUndo.disabled = this.history.length === 0 || this.autoCompleting || this.hasWon;
      if (this.dom.btnRedo) {
        this.dom.btnRedo.disabled = this.redoHistory.length === 0 || this.autoCompleting || this.hasWon;
      }
      if (this.dom.btnRestart) {
        const completedDailyLocked = Boolean(
          this.activeDailyKey && (this.hasWon || this.isDailyCompleted(this.activeDailyKey))
        );
        this.dom.btnRestart.disabled =
          this.autoCompleting ||
          completedDailyLocked ||
          (this.moves === 0 && !this.hasWon);
      }
      this.syncUndoSliderUI();
    }

    showToast(message, duration = 2200) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.dom.toast.textContent = message;
      this.dom.toast.classList.remove('hidden');
      this.toastTimer = setTimeout(() => {
        this.dom.toast.classList.add('hidden');
      }, duration);
    }

    // ------------------------------------------------------------------------
    // History / Undo Timeline Slider & Redo
    // ------------------------------------------------------------------------

    cloneCards(list) {
      return list.map((c) => ({ ...c }));
    }

    captureSnapshot() {
      return {
        stock: this.cloneCards(this.stock),
        waste: this.cloneCards(this.waste),
        foundations: this.foundations.map((f) => this.cloneCards(f)),
        tableaus: this.tableaus.map((t) => this.cloneCards(t)),
        score: this.score,
        moves: this.moves,
        scoredFoundationCards: new Set(this.scoredFoundationCards),
        scoredWasteCards: new Set(this.scoredWasteCards),
        scoredFlippedCards: new Set(this.scoredFlippedCards),
      };
    }

    restoreSnapshot(snap) {
      this.stock = this.cloneCards(snap.stock);
      this.waste = this.cloneCards(snap.waste);
      this.foundations = snap.foundations.map((f) => this.cloneCards(f));
      this.tableaus = snap.tableaus.map((t) => this.cloneCards(t));
      this.score = snap.score;
      this.moves = snap.moves;
      this.scoredFoundationCards = new Set(snap.scoredFoundationCards);
      this.scoredWasteCards = new Set(snap.scoredWasteCards);
      this.scoredFlippedCards = new Set(snap.scoredFlippedCards);
      this.selected = null;
      this.recentlyFlippedIds.clear();
    }

    saveSnapshot() {
      this.history.push(this.captureSnapshot());
      this.redoHistory = [];
      if (this.undoSliderOpen) {
        this.closeUndoSlider();
      }
    }

    getHistoryTotal() {
      return this.history.length + this.redoHistory.length;
    }

    jumpToHistoryIndex(targetIndex, options = {}) {
      if (this.autoCompleting || this.hasWon) return false;
      const { playSound = true, persist = true } = options;
      const total = this.getHistoryTotal();
      if (total === 0) return false;

      const clamped = Math.max(0, Math.min(total, Math.round(Number(targetIndex) || 0)));
      const current = this.history.length;
      if (clamped === current) {
        this.syncUndoSliderUI();
        return false;
      }

      const timeline = [
        ...this.history,
        this.captureSnapshot(),
        ...this.redoHistory.slice().reverse(),
      ];
      const targetSnap = timeline[clamped];
      if (!targetSnap) return false;

      this.history = timeline.slice(0, clamped);
      this.redoHistory = timeline.slice(clamped + 1).reverse();
      this.restoreSnapshot(targetSnap);

      if (playSound) {
        const now = Date.now();
        if (now - this.lastSliderSoundAt >= 70) {
          this.lastSliderSoundAt = now;
          this.sound.playFlip();
        }
      }

      this.render();
      this.checkPostMoveState();
      if (persist) {
        this.saveActiveGame();
      }
      return true;
    }

    syncUndoSliderUI() {
      const panel = this.dom.undoSliderPanel;
      const range = this.dom.undoSliderRange;
      if (!panel || !range) return;

      const total = this.getHistoryTotal();
      const current = this.history.length;

      if (total === 0 || this.autoCompleting || this.hasWon) {
        if (this.undoSliderOpen) {
          this.closeUndoSlider();
        }
        range.min = '0';
        range.max = '0';
        range.value = '0';
        if (range.style && typeof range.style.setProperty === 'function') {
          range.style.setProperty('--slider-pct', '0%');
        }
        return;
      }

      range.min = '0';
      range.max = String(total);
      range.value = String(current);
      const pct = total > 0 ? `${(current / total) * 100}%` : '0%';
      if (range.style && typeof range.style.setProperty === 'function') {
        range.style.setProperty('--slider-pct', pct);
      }

      if (this.dom.undoSliderLabel) {
        if (current === 0) {
          this.dom.undoSliderLabel.textContent = `Início do jogo (0 / ${total})`;
        } else if (current === total) {
          this.dom.undoSliderLabel.textContent = `Momento atual (${current} / ${total})`;
        } else {
          this.dom.undoSliderLabel.textContent = `Jogada ${current} de ${total}`;
        }
      }

      if (this.dom.undoSliderMeta) {
        this.dom.undoSliderMeta.textContent = `${this.score} pts`;
      }

      if (this.dom.undoSliderMaxLabel) {
        this.dom.undoSliderMaxLabel.textContent = `Atual (${total})`;
      }
    }

    openUndoSlider() {
      if (this.autoCompleting || this.hasWon || this.getHistoryTotal() === 0) return;
      if (!this.dom.undoSliderPanel) {
        this.undo();
        return;
      }
      this.undoSliderOpen = true;
      this.dom.undoSliderPanel.classList.remove('hidden');
      if (this.dom.btnUndo) {
        this.dom.btnUndo.classList.add('is-open');
        this.dom.btnUndo.setAttribute('aria-expanded', 'true');
      }
      this.syncUndoSliderUI();
    }

    closeUndoSlider(options = {}) {
      const wasOpen = this.undoSliderOpen;
      this.undoSliderOpen = false;
      if (this.dom.undoSliderPanel) {
        this.dom.undoSliderPanel.classList.add('hidden');
      }
      if (this.dom.btnUndo) {
        this.dom.btnUndo.classList.remove('is-open');
        this.dom.btnUndo.setAttribute('aria-expanded', 'false');
      }
      if (wasOpen && options.persist) {
        this.saveActiveGame();
      }
    }

    toggleUndoSlider() {
      if (this.undoSliderOpen) {
        this.closeUndoSlider({ persist: true });
      } else {
        this.openUndoSlider();
      }
    }

    undo() {
      if (this.history.length === 0 || this.autoCompleting || this.hasWon) return;
      this.redoHistory.push(this.captureSnapshot());
      const snap = this.history.pop();
      this.restoreSnapshot(snap);
      this.sound.playFlip();
      this.render();
      this.checkPostMoveState();
      this.saveActiveGame();
    }

    redo() {
      if (this.redoHistory.length === 0 || this.autoCompleting || this.hasWon) return;
      this.history.push(this.captureSnapshot());
      const snap = this.redoHistory.pop();
      this.restoreSnapshot(snap);
      this.sound.playFlip();
      this.render();
      this.checkPostMoveState();
      this.saveActiveGame();
    }

    // ------------------------------------------------------------------------
    // Klondike Rules & Move Validation
    // ------------------------------------------------------------------------

    getPileArray(pileType, pileIndex = 0) {
      if (pileType === 'stock') return this.stock;
      if (pileType === 'waste') return this.waste;
      if (pileType === 'foundation') return this.foundations[pileIndex];
      if (pileType === 'tableau') return this.tableaus[pileIndex];
      return null;
    }

    canMoveToFoundation(cards, foundationIndex) {
      if (!cards || cards.length !== 1) return false;
      const card = cards[0];
      const pile = this.foundations[foundationIndex];
      if (pile.length === 0) {
        return card.rank === 1;
      }
      const top = pile[pile.length - 1];
      return top.suit === card.suit && card.rank === top.rank + 1;
    }

    canMoveToTableau(cards, tableauIndex) {
      if (!cards || cards.length === 0) return false;
      const lead = cards[0];
      const pile = this.tableaus[tableauIndex];
      if (pile.length === 0) {
        return lead.rank === 13;
      }
      const top = pile[pile.length - 1];
      if (!top.faceUp) return false;
      return top.color !== lead.color && lead.rank === top.rank - 1;
    }

    canMove(source, targetType, targetIndex) {
      if (source.pileType === targetType && source.pileIndex === targetIndex) return false;
      const srcPile = this.getPileArray(source.pileType, source.pileIndex);
      if (!srcPile || source.cardIndex < 0 || source.cardIndex >= srcPile.length) return false;
      const cards = srcPile.slice(source.cardIndex);
      if (!cards[0].faceUp) return false;

      if (targetType === 'foundation') {
        return this.canMoveToFoundation(cards, targetIndex);
      }
      if (targetType === 'tableau') {
        return this.canMoveToTableau(cards, targetIndex);
      }
      return false;
    }

    executeMove(source, targetType, targetIndex) {
      if (!this.canMove(source, targetType, targetIndex)) return false;

      this.ensureTimerStarted();
      this.saveSnapshot();
      this.recentlyFlippedIds.clear();

      const srcPile = this.getPileArray(source.pileType, source.pileIndex);
      const dstPile = this.getPileArray(targetType, targetIndex);
      const moving = srcPile.splice(source.cardIndex);
      dstPile.push(...moving);

      // Scoring (award each scoring milestone only once per card; repeated moves only increment moves)
      const leadCard = moving[0];
      if (targetType === 'foundation' && source.pileType !== 'foundation') {
        if (!this.scoredFoundationCards.has(leadCard.id)) {
          this.scoredFoundationCards.add(leadCard.id);
          this.score += 10;
        }
      } else if (source.pileType === 'waste' && targetType === 'tableau') {
        if (!this.scoredWasteCards.has(leadCard.id)) {
          this.scoredWasteCards.add(leadCard.id);
          this.score += 5;
        }
      }

      // Auto-flip newly exposed tableau top card
      if (source.pileType === 'tableau' && srcPile.length > 0) {
        const exposed = srcPile[srcPile.length - 1];
        if (!exposed.faceUp) {
          exposed.faceUp = true;
          if (!this.scoredFlippedCards.has(exposed.id)) {
            this.scoredFlippedCards.add(exposed.id);
            this.score += 5;
          }
          this.recentlyFlippedIds.add(exposed.id);
        }
      }

      this.moves += 1;
      this.selected = null;

      if (targetType === 'foundation') {
        this.sound.playFoundation(moving[0].rank);
      } else {
        this.sound.playPlace();
      }

      this.render();
      this.checkPostMoveState();
      this.saveActiveGame();
      return true;
    }

    drawFromStock() {
      if (this.autoCompleting || this.hasWon) return;
      if (this.stock.length === 0 && this.waste.length === 0) return;

      this.ensureTimerStarted();
      this.saveSnapshot();
      this.selected = null;
      this.recentlyFlippedIds.clear();

      if (this.stock.length > 0) {
        const count = Math.min(this.drawCount, this.stock.length);
        for (let i = 0; i < count; i++) {
          const card = this.stock.pop();
          card.faceUp = true;
          this.waste.push(card);
          this.recentlyFlippedIds.add(card.id);
        }
      } else {
        // Recycle waste back to stock preserving draw order
        while (this.waste.length > 0) {
          const card = this.waste.pop();
          card.faceUp = false;
          this.stock.push(card);
        }
        if (this.drawCount === 1) {
          this.score = Math.max(0, this.score - 20);
        }
      }

      this.moves += 1;
      this.sound.playFlip();
      this.render();
      this.checkPostMoveState();
      this.saveActiveGame();
    }

    // Smart auto-move on click:
    // 1. Single card (from waste or tableau) -> Foundation if valid
    // 2. Otherwise -> valid Tableau column with the most cards
    trySmartMove(source) {
      const srcPile = this.getPileArray(source.pileType, source.pileIndex);
      if (!srcPile) return false;
      const cards = srcPile.slice(source.cardIndex);

      // 1. Prefer moving single top card (from waste or tableau) to a Foundation
      if (cards.length === 1 && source.pileType !== 'foundation') {
        for (let f = 0; f < 4; f++) {
          if (this.canMove(source, 'foundation', f)) {
            return this.executeMove(source, 'foundation', f);
          }
        }
      }

      // 2. Evaluate all valid tableau destinations and choose the column with the most cards
      let bestTableau = -1;
      let maxCards = -1;

      for (let t = 0; t < 7; t++) {
        if (!this.canMove(source, 'tableau', t)) continue;
        // Avoid pointlessly shuffling a King already at index 0 to another empty column
        if (
          this.tableaus[t].length === 0 &&
          source.pileType === 'tableau' &&
          source.cardIndex === 0
        ) {
          continue;
        }
        if (this.tableaus[t].length > maxCards) {
          maxCards = this.tableaus[t].length;
          bestTableau = t;
        }
      }

      if (bestTableau !== -1) {
        return this.executeMove(source, 'tableau', bestTableau);
      }

      return false;
    }

    // ------------------------------------------------------------------------
    // Hint Engine
    // ------------------------------------------------------------------------

    findBestHint() {
      // 1. Tableau top card to foundation
      for (let t = 0; t < 7; t++) {
        const pile = this.tableaus[t];
        if (pile.length === 0) continue;
        const src = { pileType: 'tableau', pileIndex: t, cardIndex: pile.length - 1 };
        for (let f = 0; f < 4; f++) {
          if (this.canMove(src, 'foundation', f)) {
            return { source: src, targetType: 'foundation', targetIndex: f };
          }
        }
      }

      // 2. Waste top card to foundation
      if (this.waste.length > 0) {
        const src = { pileType: 'waste', pileIndex: 0, cardIndex: this.waste.length - 1 };
        for (let f = 0; f < 4; f++) {
          if (this.canMove(src, 'foundation', f)) {
            return { source: src, targetType: 'foundation', targetIndex: f };
          }
        }
      }

      // 3. Tableau move that reveals a face-down card or frees an empty column for a King
      for (let t = 0; t < 7; t++) {
        const pile = this.tableaus[t];
        const firstUpIdx = pile.findIndex((c) => c.faceUp);
        if (firstUpIdx === -1) continue;

        const src = { pileType: 'tableau', pileIndex: t, cardIndex: firstUpIdx };
        for (let dst = 0; dst < 7; dst++) {
          if (dst === t) continue;
          if (!this.canMove(src, 'tableau', dst)) continue;
          // Skip moving a King from base of one empty-underneath column to another empty column
          if (firstUpIdx === 0 && this.tableaus[dst].length === 0) continue;
          return { source: src, targetType: 'tableau', targetIndex: dst };
        }
      }

      // 4. Waste top card to tableau
      if (this.waste.length > 0) {
        const src = { pileType: 'waste', pileIndex: 0, cardIndex: this.waste.length - 1 };
        for (let dst = 0; dst < 7; dst++) {
          if (this.canMove(src, 'tableau', dst)) {
            return { source: src, targetType: 'tableau', targetIndex: dst };
          }
        }
      }

      // 5. Partial face-up stack move if it unlocks a foundation play underneath
      for (let t = 0; t < 7; t++) {
        const pile = this.tableaus[t];
        for (let idx = 0; idx < pile.length; idx++) {
          if (!pile[idx].faceUp || idx === 0) continue;
          const under = pile[idx - 1];
          if (!under.faceUp) continue;
          const underCanGoFoundation = this.foundations.some((_, f) =>
            this.canMoveToFoundation([under], f)
          );
          if (!underCanGoFoundation) continue;

          const src = { pileType: 'tableau', pileIndex: t, cardIndex: idx };
          for (let dst = 0; dst < 7; dst++) {
            if (dst !== t && this.canMove(src, 'tableau', dst)) {
              return { source: src, targetType: 'tableau', targetIndex: dst };
            }
          }
        }
      }

      // 6. Draw or recycle stock
      if (this.stock.length > 0 || this.waste.length > 0) {
        return { action: 'stock' };
      }

      return null;
    }

    showHint() {
      if (this.autoCompleting || this.hasWon) return;
      this.clearHintHighlights();

      const hint = this.findBestHint();
      if (!hint) {
        this.sound.playInvalid();
        this.showToast('Nenhuma jogada disponível no momento.');
        return;
      }

      if (hint.action === 'stock') {
        this.dom.stock.classList.add('hint-target');
        const stockSide = this.handedness === 'left' ? 'direito' : 'esquerdo';
        this.showToast(
          this.stock.length > 0
            ? `Dica: compre do monte no canto superior ${stockSide}.`
            : 'Dica: recicle o monte de descarte.'
        );
      } else {
        const srcPile = this.getPileArray(hint.source.pileType, hint.source.pileIndex);
        const card = srcPile[hint.source.cardIndex];
        const cardEl = this.dom.board.querySelector(`[data-card-id="${card.id}"]`);
        if (cardEl) cardEl.classList.add('hint-source');

        const targetEl =
          hint.targetType === 'foundation'
            ? this.dom.foundations[hint.targetIndex]
            : this.dom.tableaus[hint.targetIndex];
        if (targetEl) targetEl.classList.add('hint-target');
      }

      this.hintTimer = setTimeout(() => this.clearHintHighlights(), 1900);
    }

    clearHintHighlights() {
      if (this.hintTimer) {
        clearTimeout(this.hintTimer);
        this.hintTimer = null;
      }
      this.dom.board.querySelectorAll('.hint-source').forEach((el) => el.classList.remove('hint-source'));
      this.dom.board.querySelectorAll('.hint-target').forEach((el) => el.classList.remove('hint-target'));
    }

    // ------------------------------------------------------------------------
    // Auto-Complete & Victory Detection
    // ------------------------------------------------------------------------

    isWon() {
      return this.foundations.every((f) => f.length === 13);
    }

    canCardGoToFoundation(card, foundationPile) {
      if (foundationPile.length === 0) return card.rank === 1;
      const top = foundationPile[foundationPile.length - 1];
      return top.suit === card.suit && card.rank === top.rank + 1;
    }

    canCardGoToTableau(card, tableauPile) {
      if (tableauPile.length === 0) return card.rank === 13;
      const top = tableauPile[tableauPile.length - 1];
      return top.faceUp && top.color !== card.color && card.rank === top.rank - 1;
    }

    findNextAutoCompleteAction(state, allowWasteToTableau = false) {
      // 1. Lowest-rank available card to Foundation (from tableau or waste top)
      let best = null;
      for (let t = 0; t < 7; t++) {
        const pile = state.tableaus[t];
        if (pile.length === 0) continue;
        const top = pile[pile.length - 1];
        for (let f = 0; f < 4; f++) {
          if (this.canCardGoToFoundation(top, state.foundations[f])) {
            if (!best || top.rank < best.rank) {
              best = { type: 't2f', t, f, rank: top.rank };
            }
            break;
          }
        }
      }

      if (state.waste.length > 0) {
        const top = state.waste[state.waste.length - 1];
        for (let f = 0; f < 4; f++) {
          if (this.canCardGoToFoundation(top, state.foundations[f])) {
            if (!best || top.rank < best.rank) {
              best = { type: 'w2f', f, rank: top.rank };
            }
            break;
          }
        }
      }

      if (best) return best;

      // 2. In Draw 3, if a full stock/waste pass found no foundation play, move waste -> tableau to shift 3-card parity
      if (allowWasteToTableau && state.waste.length > 0) {
        const top = state.waste[state.waste.length - 1];
        let targetCol = -1;
        let maxLen = -1;
        for (let t = 0; t < 7; t++) {
          if (this.canCardGoToTableau(top, state.tableaus[t]) && state.tableaus[t].length > maxLen) {
            maxLen = state.tableaus[t].length;
            targetCol = t;
          }
        }
        if (targetCol !== -1) {
          return { type: 'w2t', t: targetCol };
        }
      }

      // 3. Draw from stock or recycle waste back into stock
      if (state.stock.length > 0) return { type: 'draw' };
      if (state.waste.length > 0) return { type: 'recycle' };

      return null;
    }

    canAutoComplete() {
      if (this.hasWon || this.autoCompleting) return false;
      const anyRemaining =
        this.stock.length > 0 ||
        this.waste.length > 0 ||
        this.tableaus.some((col) => col.length > 0);
      if (!anyRemaining) return false;

      // Every tableau card must already be face-up (no hidden cards left to reveal)
      const allTableauFaceUp = this.tableaus.every((col) => col.every((card) => card.faceUp));
      if (!allTableauFaceUp) return false;

      // In Draw 1 (or when stock & waste are empty), completion is mathematically 100% guaranteed
      if (this.drawCount === 1 || (this.stock.length === 0 && this.waste.length === 0)) {
        return true;
      }

      // In Draw 3 with cards remaining in stock/waste, dry-run verify auto-complete reaches all 52 cards
      const sim = {
        stock: this.cloneCards(this.stock),
        waste: this.cloneCards(this.waste),
        foundations: this.foundations.map((f) => this.cloneCards(f)),
        tableaus: this.tableaus.map((t) => this.cloneCards(t)),
      };
      let cyclesWithoutProgress = 0;
      for (let i = 0; i < 600; i++) {
        if (sim.foundations.every((f) => f.length === 13)) return true;
        const action = this.findNextAutoCompleteAction(sim, cyclesWithoutProgress >= 1);
        if (!action) return false;

        if (action.type === 't2f') {
          sim.foundations[action.f].push(sim.tableaus[action.t].pop());
          cyclesWithoutProgress = 0;
        } else if (action.type === 'w2f') {
          sim.foundations[action.f].push(sim.waste.pop());
          cyclesWithoutProgress = 0;
        } else if (action.type === 'w2t') {
          sim.tableaus[action.t].push(sim.waste.pop());
          cyclesWithoutProgress = 0;
        } else if (action.type === 'draw') {
          const count = Math.min(this.drawCount, sim.stock.length);
          for (let k = 0; k < count; k++) {
            const c = sim.stock.pop();
            c.faceUp = true;
            sim.waste.push(c);
          }
        } else if (action.type === 'recycle') {
          while (sim.waste.length > 0) {
            const c = sim.waste.pop();
            c.faceUp = false;
            sim.stock.push(c);
          }
          cyclesWithoutProgress += 1;
          if (cyclesWithoutProgress >= 3) return false;
        }
      }
      return sim.foundations.every((f) => f.length === 13);
    }

    checkPostMoveState() {
      if (this.isWon()) {
        this.handleVictory();
        return;
      }
      if (this.canAutoComplete()) {
        this.dom.btnAutoComplete.classList.remove('hidden');
      } else {
        this.dom.btnAutoComplete.classList.add('hidden');
      }
    }

    runAutoComplete() {
      if (!this.canAutoComplete()) return;
      this.ensureTimerStarted();
      this.autoCompleting = true;
      this.selected = null;
      this.dom.btnAutoComplete.classList.add('hidden');
      this.updateHUD();

      let cyclesWithoutProgress = 0;
      let safetySteps = 0;

      const step = () => {
        if (!this.autoCompleting) return;
        if (this.isWon()) {
          this.autoCompleting = false;
          this.autoCompleteTimer = null;
          this.handleVictory();
          return;
        }

        if (++safetySteps > 600) {
          this.autoCompleting = false;
          this.autoCompleteTimer = null;
          this.updateHUD();
          return;
        }

        const action = this.findNextAutoCompleteAction(this, cyclesWithoutProgress >= 1);
        if (!action) {
          this.autoCompleting = false;
          this.autoCompleteTimer = null;
          this.updateHUD();
          return;
        }

        this.recentlyFlippedIds.clear();
        let delayMs = 75;

        if (action.type === 't2f') {
          const card = this.tableaus[action.t].pop();
          this.foundations[action.f].push(card);
          if (!this.scoredFoundationCards.has(card.id)) {
            this.scoredFoundationCards.add(card.id);
            this.score += 10;
          }
          this.moves += 1;
          cyclesWithoutProgress = 0;
          this.sound.playFoundation(card.rank);
        } else if (action.type === 'w2f') {
          const card = this.waste.pop();
          this.foundations[action.f].push(card);
          if (!this.scoredFoundationCards.has(card.id)) {
            this.scoredFoundationCards.add(card.id);
            this.score += 10;
          }
          this.moves += 1;
          cyclesWithoutProgress = 0;
          this.sound.playFoundation(card.rank);
        } else if (action.type === 'w2t') {
          const card = this.waste.pop();
          this.tableaus[action.t].push(card);
          if (!this.scoredWasteCards.has(card.id)) {
            this.scoredWasteCards.add(card.id);
            this.score += 5;
          }
          this.moves += 1;
          cyclesWithoutProgress = 0;
          this.sound.playPlace();
        } else if (action.type === 'draw') {
          const count = Math.min(this.drawCount, this.stock.length);
          for (let i = 0; i < count; i++) {
            const card = this.stock.pop();
            card.faceUp = true;
            this.waste.push(card);
            this.recentlyFlippedIds.add(card.id);
          }
          this.moves += 1;
          this.sound.playFlip();
          delayMs = 45;
        } else if (action.type === 'recycle') {
          while (this.waste.length > 0) {
            const card = this.waste.pop();
            card.faceUp = false;
            this.stock.push(card);
          }
          this.moves += 1;
          cyclesWithoutProgress += 1;
          this.sound.playFlip();
          delayMs = 55;
        }

        this.render();
        this.autoCompleteTimer = setTimeout(step, delayMs);
      };

      step();
    }

    recordDailyVictory(dateKey, todayKey = getLocalTodayKey()) {
      const earnedTier = computeDailyMedal(dateKey, todayKey);
      if (!earnedTier) return null;
      const existing = this.dailyRecords[dateKey];
      if (existing) {
        return existing.tier;
      }

      this.dailyRecords[dateKey] = {
        tier: earnedTier,
        bestScore: this.score,
        bestTimeSec: this.elapsedSeconds,
        bestMoves: this.moves,
        completedOn: todayKey,
      };
      this.saveDailyRecords();
      return earnedTier;
    }

    formatPortugueseList(items) {
      if (items.length <= 1) return items[0] || '';
      if (items.length === 2) return `${items[0]} e ${items[1]}`;
      return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
    }

    applyWinStatHighlight(boxEl, badgeEl, metaEl, { isNew, isTied, prevLabel, bestLabel }) {
      if (boxEl) boxEl.classList.toggle('is-new-record', Boolean(isNew));
      if (badgeEl) badgeEl.classList.toggle('hidden', !isNew);
      if (metaEl) {
        if (isNew) {
          metaEl.textContent = prevLabel ? `Anterior: ${prevLabel}` : 'Primeiro recorde!';
        } else if (isTied) {
          metaEl.textContent = 'Igualou o recorde!';
        } else {
          metaEl.textContent = bestLabel ? `Recorde: ${bestLabel}` : '';
        }
      }
    }

    handleVictory() {
      if (this.hasWon) return;
      this.markGameStarted();
      this.hasWon = true;
      this.stopTimer();
      this.dom.btnAutoComplete.classList.add('hidden');

      // Time bonus (classic Klondike style)
      if (this.elapsedSeconds > 10) {
        const bonus = Math.min(7000, Math.round(70000 / Math.max(30, this.elapsedSeconds)));
        this.score += bonus;
      }
      this.updateHUD();

      // Snapshot previous personal records before updating stats
      const prevBestScore = this.stats.bestScore || 0;
      const prevBestTimeSec = this.stats.bestTimeSec;
      const prevBestMoves = this.stats.bestMoves;
      const prevBestStreak = this.stats.bestStreak || 0;

      const isNewBestScore = this.score > prevBestScore;
      const isTiedScore = !isNewBestScore && prevBestScore > 0 && this.score === prevBestScore;

      const isNewBestTime = prevBestTimeSec === null || this.elapsedSeconds < prevBestTimeSec;
      const isTiedTime = !isNewBestTime && prevBestTimeSec !== null && this.elapsedSeconds === prevBestTimeSec;

      const isNewBestMoves = prevBestMoves === null || this.moves < prevBestMoves;
      const isTiedMoves = !isNewBestMoves && prevBestMoves !== null && this.moves === prevBestMoves;

      const nextStreak = this.stats.currentStreak + 1;
      const isNewBestStreak = nextStreak > prevBestStreak;
      const isTiedStreak = !isNewBestStreak && prevBestStreak > 0 && nextStreak === prevBestStreak;

      // Update local player statistics (with Agenda vs Jogo Livre record attribution)
      const mode = this.activeDailyKey ? 'daily' : 'free';
      const modeDate = this.activeDailyKey || null;
      let alreadyCountedAsPendingDaily = false;
      if (this.activeDailyKey && Array.isArray(this.stats.abandonedDailyDates)) {
        const pendingIdx = this.stats.abandonedDailyDates.indexOf(this.activeDailyKey);
        if (pendingIdx !== -1) {
          this.stats.abandonedDailyDates.splice(pendingIdx, 1);
          alreadyCountedAsPendingDaily = true;
        }
      }
      if (!alreadyCountedAsPendingDaily) {
        this.stats.gamesPlayed += 1;
      }
      this.stats.gamesWon += 1;
      this.stats.gamesPlayed = Math.max(this.stats.gamesPlayed, this.stats.gamesWon);
      if (mode === 'daily') {
        this.stats.dailyWins = (this.stats.dailyWins || 0) + 1;
      } else {
        this.stats.freeWins = (this.stats.freeWins || 0) + 1;
      }
      this.stats.currentStreak = nextStreak;
      this.stats.bestStreak = Math.max(prevBestStreak, nextStreak);

      if (
        isNewBestScore ||
        (this.stats.bestScoreMode === null && this.score >= this.stats.bestScore)
      ) {
        this.stats.bestScore = this.score;
        this.stats.bestScoreMode = mode;
        this.stats.bestScoreDate = modeDate;
      }
      if (
        isNewBestTime ||
        (this.stats.bestTimeMode === null && this.elapsedSeconds <= this.stats.bestTimeSec)
      ) {
        this.stats.bestTimeSec = this.elapsedSeconds;
        this.stats.bestTimeMode = mode;
        this.stats.bestTimeDate = modeDate;
      }
      if (
        isNewBestMoves ||
        (this.stats.bestMovesMode === null && this.moves <= this.stats.bestMoves)
      ) {
        this.stats.bestMoves = this.moves;
        this.stats.bestMovesMode = mode;
        this.stats.bestMovesDate = modeDate;
      }

      this.stats.totalWinScore += this.score;
      this.stats.totalPlayTimeSec += this.elapsedSeconds;
      if (!Array.isArray(this.stats.winTimes)) {
        this.stats.winTimes = [];
      }
      const finalTimeSec = Math.max(0, Math.round(this.elapsedSeconds));
      this.stats.winTimes.push(finalTimeSec);

      if (!Array.isArray(this.stats.winRecords)) {
        this.stats.winRecords = [];
      }
      const winRecord = {
        id: `win-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        score: Math.max(0, Math.round(this.score)),
        timeSec: finalTimeSec,
        moves: Math.max(0, Math.round(this.moves)),
        mode,
        dateKey: modeDate,
        playedAt: getLocalTodayKey(),
      };
      this.lastWinRecordId = winRecord.id;
      this.stats.winRecords.push(winRecord);
      this.stats.winRecords = this.pruneWinRecords(this.stats.winRecords);

      this.gameTimeFlushed = true;
      this.clearSavedGame();
      this.saveStats();

      // Update Daily Challenge medal if playing a scheduled date
      if (this.dom.winMedalBanner) {
        this.dom.winMedalBanner.className = 'win-medal-banner hidden';
      }
      if (this.activeDailyKey) {
        const tier = this.recordDailyVictory(this.activeDailyKey);
        if (this.dom.victorySubtitle) {
          this.dom.victorySubtitle.textContent = `Desafio de ${formatDateBR(this.activeDailyKey)} concluído!`;
        }
        if (this.dom.btnPlayAgain) {
          this.dom.btnPlayAgain.textContent = 'Novo Jogo Livre';
        }
        if (tier && this.dom.winMedalBanner) {
          const icon = tier === 'gold' ? '🥇' : tier === 'silver' ? '🥈' : '🥉';
          const reason =
            tier === 'gold'
              ? 'vencido na data'
              : tier === 'silver'
              ? 'concluído após a data no mês atual'
              : 'jogo de mês passado concluído';
          this.dom.winMedalBanner.textContent = `${icon} Medalha de ${MEDAL_LABELS[tier]} (${reason})`;
          this.dom.winMedalBanner.className = `win-medal-banner ${tier}`;
        }
      } else {
        if (this.dom.victorySubtitle) {
          this.dom.victorySubtitle.textContent = 'Todas as 52 cartas foram organizadas nas fundações.';
        }
        if (this.dom.btnPlayAgain) {
          this.dom.btnPlayAgain.textContent = 'Jogar Novamente';
        }
      }

      // Highlight newly broken personal records immediately on the victory screen
      const brokenRecords = [];
      if (isNewBestScore) brokenRecords.push('Pontuação');
      if (isNewBestTime) brokenRecords.push('Melhor Tempo');
      if (isNewBestMoves) brokenRecords.push('Melhor Movimento');
      if (isNewBestStreak) brokenRecords.push('Sequência');

      if (this.dom.winRecordsBanner) {
        if (brokenRecords.length > 0) {
          const prefix = brokenRecords.length === 1 ? '🏆 Novo Recorde' : '🏆 Novos Recordes';
          this.dom.winRecordsBanner.textContent = `${prefix}: ${this.formatPortugueseList(brokenRecords)}!`;
          this.dom.winRecordsBanner.classList.remove('hidden');
        } else {
          this.dom.winRecordsBanner.textContent = '';
          this.dom.winRecordsBanner.classList.add('hidden');
        }
      }

      this.dom.winScore.textContent = String(this.score);
      this.applyWinStatHighlight(
        this.dom.winStatScore,
        this.dom.winScoreBadge,
        this.dom.winScoreMeta,
        {
          isNew: isNewBestScore,
          isTied: isTiedScore,
          prevLabel: prevBestScore > 0 ? String(prevBestScore) : null,
          bestLabel: String(this.stats.bestScore),
        }
      );

      this.dom.winTime.textContent = this.formatTime(this.elapsedSeconds);
      this.applyWinStatHighlight(
        this.dom.winStatTime,
        this.dom.winTimeBadge,
        this.dom.winTimeMeta,
        {
          isNew: isNewBestTime,
          isTied: isTiedTime,
          prevLabel: prevBestTimeSec !== null ? this.formatTime(prevBestTimeSec) : null,
          bestLabel: this.formatTime(this.stats.bestTimeSec),
        }
      );

      this.dom.winMoves.textContent = String(this.moves);
      this.applyWinStatHighlight(
        this.dom.winStatMoves,
        this.dom.winMovesBadge,
        this.dom.winMovesMeta,
        {
          isNew: isNewBestMoves,
          isTied: isTiedMoves,
          prevLabel: prevBestMoves !== null ? String(prevBestMoves) : null,
          bestLabel: String(this.stats.bestMoves),
        }
      );

      if (this.dom.winStreak) {
        this.dom.winStreak.textContent = String(this.stats.currentStreak);
      }
      this.applyWinStatHighlight(
        this.dom.winStatStreak,
        this.dom.winStreakBadge,
        this.dom.winStreakMeta,
        {
          isNew: isNewBestStreak,
          isTied: isTiedStreak,
          prevLabel: prevBestStreak > 0 ? String(prevBestStreak) : null,
          bestLabel: String(this.stats.bestStreak),
        }
      );

      // Render wins-by-time-bracket chart right below victory record boxes
      this.renderWinTimeChart(
        {
          barsEl: this.dom.winTimeChartBars,
          summaryEl: this.dom.winTimeChartSummary,
          footnoteEl: this.dom.winTimeChartFootnote,
        },
        { highlightSec: finalTimeSec }
      );

      this.sound.playWin();

      const rects = this.dom.foundations.map((el) => el.getBoundingClientRect());
      this.cascade.start(rects);

      setTimeout(() => {
        if (this.hasWon) {
          this.dom.victoryModal.classList.remove('hidden');
        }
      }, 650);
    }

    // ------------------------------------------------------------------------
    // Statistics & Infinite Daily Calendar UI
    // ------------------------------------------------------------------------

    getNearestUnsolvedDailyKey() {
      const latest = this.loadDailyRecords();
      if (latest && typeof latest === 'object') {
        this.dailyRecords = { ...latest, ...this.dailyRecords };
      }
      const completed = this.dailyRecords || {};
      const now = new Date();
      // Local noon avoids DST boundary edge cases when stepping backwards day by day
      const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
      const maxLookbackDays = Math.max(36500, Object.keys(completed).length + 365);

      for (let i = 0; i <= maxLookbackDays; i++) {
        const key = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        if (!completed[key]) {
          return key;
        }
        cursor.setDate(cursor.getDate() - 1);
      }
      return getLocalTodayKey();
    }

    focusCalendarDate(dateKey) {
      const parsed = parseDateKey(dateKey);
      if (!parsed) return;
      this.calViewYear = parsed.year;
      this.calViewMonth = parsed.monthIndex;
      this.calSelectedKey = dateKey;
    }

    openStatsModal(tab = 'stats') {
      if (!this.dom.statsModal) return;
      this.resetResetConfirm();
      this.switchStatsTab(tab);
      this.dom.statsModal.classList.remove('hidden');
    }

    switchStatsTab(tab) {
      this.activeStatsTab = tab === 'calendar' ? 'calendar' : 'stats';
      const isStats = this.activeStatsTab === 'stats';
      if (this.dom.tabStats) {
        this.dom.tabStats.classList.toggle('active', isStats);
        this.dom.tabStats.setAttribute('aria-selected', String(isStats));
      }
      if (this.dom.tabCalendar) {
        this.dom.tabCalendar.classList.toggle('active', !isStats);
        this.dom.tabCalendar.setAttribute('aria-selected', String(!isStats));
      }
      if (this.dom.panelStats) this.dom.panelStats.classList.toggle('hidden', !isStats);
      if (this.dom.panelCalendar) this.dom.panelCalendar.classList.toggle('hidden', isStats);

      if (isStats) {
        this.renderStatsPanel();
      } else {
        this.focusCalendarDate(this.getNearestUnsolvedDailyKey());
        this.renderCalendar();
      }
    }

    renderRecordBadge(el, mode, dateKey) {
      if (!el) return;
      if (mode === 'daily') {
        el.textContent = dateKey ? `Agenda • ${formatDateBR(dateKey)}` : 'Agenda';
        el.className = 'record-mode-badge mode-daily';
      } else if (mode === 'free') {
        el.textContent = 'Jogo Livre';
        el.className = 'record-mode-badge mode-free';
      } else {
        el.textContent = '';
        el.className = 'record-mode-badge hidden';
      }
    }

    renderStatsPanel() {
      const s = this.stats;
      const winRate =
        s.gamesPlayed > 0 ? Math.min(100, Math.round((s.gamesWon / s.gamesPlayed) * 100)) : 0;
      const avgScore = s.gamesWon > 0 ? Math.round(s.totalWinScore / s.gamesWon) : 0;
      const medals = this.getMedalCounts();

      if (this.dom.statBestScore) this.dom.statBestScore.textContent = String(s.bestScore || 0);
      this.renderRecordBadge(this.dom.statBestScoreMode, s.bestScoreMode, s.bestScoreDate);

      if (this.dom.statBestTime) {
        this.dom.statBestTime.textContent = s.bestTimeSec === null ? '--:--' : this.formatTime(s.bestTimeSec);
      }
      this.renderRecordBadge(this.dom.statBestTimeMode, s.bestTimeMode, s.bestTimeDate);

      if (this.dom.statBestMoves) {
        this.dom.statBestMoves.textContent = s.bestMoves === null ? '--' : String(s.bestMoves);
      }
      this.renderRecordBadge(this.dom.statBestMovesMode, s.bestMovesMode, s.bestMovesDate);

      if (this.dom.statWinRate) this.dom.statWinRate.textContent = `${winRate}%`;
      if (this.dom.statWinSplit) {
        this.dom.statWinSplit.textContent = `Agenda: ${s.dailyWins || 0} • Livre: ${s.freeWins || 0}`;
      }
      if (this.dom.statGamesPlayed) this.dom.statGamesPlayed.textContent = String(s.gamesPlayed);
      if (this.dom.statGamesWon) this.dom.statGamesWon.textContent = String(s.gamesWon);
      if (this.dom.statCurrentStreak) this.dom.statCurrentStreak.textContent = String(s.currentStreak);
      if (this.dom.statBestStreak) this.dom.statBestStreak.textContent = String(s.bestStreak);
      if (this.dom.statAvgScore) this.dom.statAvgScore.textContent = String(avgScore);
      if (this.dom.statTotalTime) {
        this.dom.statTotalTime.textContent = this.formatDurationLong(s.totalPlayTimeSec);
      }
      if (this.dom.statMedalsGold) this.dom.statMedalsGold.textContent = String(medals.gold);
      if (this.dom.statMedalsSilver) this.dom.statMedalsSilver.textContent = String(medals.silver);
      if (this.dom.statMedalsBronze) this.dom.statMedalsBronze.textContent = String(medals.bronze);
      this.renderWinTimeChart();
    }

    getWinTimeDistribution() {
      const times = Array.isArray(this.stats.winTimes) ? this.stats.winTimes : [];
      const counts = WIN_TIME_BUCKETS.map(() => 0);
      let sumSec = 0;

      for (const raw of times) {
        const sec = Number(raw);
        if (!Number.isFinite(sec) || sec < 0) continue;
        sumSec += sec;
        const idx = WIN_TIME_BUCKETS.findIndex((b) => sec >= b.min && sec <= b.max);
        if (idx >= 0) counts[idx] += 1;
      }

      const total = counts.reduce((acc, n) => acc + n, 0);
      const maxCount = counts.reduce((acc, n) => Math.max(acc, n), 0);
      const avgSec = total > 0 ? Math.round(sumSec / total) : null;
      return { counts, total, maxCount, avgSec };
    }

    renderWinTimeChart(target = null, options = {}) {
      const container = (target && target.barsEl) || this.dom.timeChartBars;
      const summaryEl = (target && target.summaryEl) || this.dom.timeChartSummary;
      const footnoteEl = (target && target.footnoteEl) || this.dom.timeChartFootnote;
      if (!container) return;

      const { counts, total, maxCount, avgSec } = this.getWinTimeDistribution();
      container.innerHTML = '';

      let peakIndex = -1;
      if (maxCount > 0) {
        peakIndex = counts.findIndex((c) => c === maxCount);
      }

      const highlightSec =
        options && Number.isFinite(Number(options.highlightSec)) && Number(options.highlightSec) >= 0
          ? Math.round(Number(options.highlightSec))
          : null;
      const highlightIdx =
        highlightSec !== null
          ? WIN_TIME_BUCKETS.findIndex((b) => highlightSec >= b.min && highlightSec <= b.max)
          : -1;

      WIN_TIME_BUCKETS.forEach((bucket, idx) => {
        const count = counts[idx];
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        const isPeak = maxCount > 0 && count === maxCount;
        const isCurrentWin = idx === highlightIdx;

        const col = document.createElement('div');
        col.className = 'time-bar-col';
        if (count > 0) col.classList.add('has-wins');
        if (isPeak) col.classList.add('is-peak');
        if (isCurrentWin) col.classList.add('is-current-win');
        col.title =
          total > 0
            ? `${bucket.fullLabel}: ${count} ${count === 1 ? 'vitória' : 'vitórias'} (${pct}%)`
            : `${bucket.fullLabel}: 0 vitórias`;

        const countEl = document.createElement('span');
        countEl.className = 'time-bar-count';
        countEl.textContent = String(count);

        const trackEl = document.createElement('div');
        trackEl.className = 'time-bar-track';

        const fillEl = document.createElement('div');
        fillEl.className = 'time-bar-fill';
        if (count > 0 && maxCount > 0) {
          const heightPct = Math.max(12, Math.round((count / maxCount) * 100));
          fillEl.style.height = `${heightPct}%`;
        } else {
          fillEl.style.height = '3px';
        }
        trackEl.appendChild(fillEl);

        const labelEl = document.createElement('span');
        labelEl.className = 'time-bar-label';
        labelEl.textContent = bucket.label;

        col.appendChild(countEl);
        col.appendChild(trackEl);
        col.appendChild(labelEl);
        container.appendChild(col);
      });

      if (summaryEl) {
        summaryEl.textContent =
          total > 0 && avgSec !== null ? `Média: ${this.formatTime(avgSec)}` : 'Sem dados';
      }

      if (footnoteEl) {
        if (total === 0) {
          footnoteEl.textContent = 'Vença partidas para preencher o gráfico de tempos.';
        } else if (highlightIdx >= 0) {
          const curBucket = WIN_TIME_BUCKETS[highlightIdx];
          const peakBucket = WIN_TIME_BUCKETS[peakIndex];
          footnoteEl.textContent = `Esta partida: ${this.formatTime(highlightSec)} (${curBucket.label}) • Mais frequente: ${peakBucket.label}`;
        } else {
          const peakBucket = WIN_TIME_BUCKETS[peakIndex];
          const peakPct = Math.round((maxCount / total) * 100);
          const winsLabel = total === 1 ? '1 vitória registrada' : `${total} vitórias registradas`;
          footnoteEl.textContent = `Faixa mais frequente: ${peakBucket.label} (${peakPct}%) • ${winsLabel}`;
        }
      }
    }

    getTop10Records(metric = 'score') {
      const normalized = metric === 'time' || metric === 'moves' ? metric : 'score';
      const records = Array.isArray(this.stats.winRecords) ? this.stats.winRecords : [];

      if (normalized === 'time') {
        return records
          .filter((r) => r && r.timeSec !== null && Number.isFinite(r.timeSec))
          .slice()
          .sort(
            (a, b) =>
              a.timeSec - b.timeSec ||
              (b.score ?? -1) - (a.score ?? -1) ||
              (a.moves ?? 999999) - (b.moves ?? 999999)
          )
          .slice(0, 10);
      }

      if (normalized === 'moves') {
        return records
          .filter((r) => r && r.moves !== null && Number.isFinite(r.moves))
          .slice()
          .sort(
            (a, b) =>
              a.moves - b.moves ||
              (a.timeSec ?? 999999) - (b.timeSec ?? 999999) ||
              (b.score ?? -1) - (a.score ?? -1)
          )
          .slice(0, 10);
      }

      return records
        .filter((r) => r && r.score !== null && Number.isFinite(r.score))
        .slice()
        .sort(
          (a, b) =>
            b.score - a.score ||
            (a.timeSec ?? 999999) - (b.timeSec ?? 999999) ||
            (a.moves ?? 999999) - (b.moves ?? 999999)
        )
        .slice(0, 10);
    }

    openTop10Modal(metric = 'score') {
      if (!this.dom.top10Modal) return;
      this.activeTop10Metric = metric === 'time' || metric === 'moves' ? metric : 'score';
      this.renderTop10Modal(this.activeTop10Metric);
      this.dom.top10Modal.classList.remove('hidden');
    }

    closeTop10Modal() {
      if (this.dom.top10Modal) {
        this.dom.top10Modal.classList.add('hidden');
      }
    }

    renderTop10Modal(metric = this.activeTop10Metric) {
      const normalized = metric === 'time' || metric === 'moves' ? metric : 'score';
      this.activeTop10Metric = normalized;

      const titles = {
        score: 'Top 10 • Pontuação',
        time: 'Top 10 • Melhor Tempo',
        moves: 'Top 10 • Melhor Movimento',
      };
      if (this.dom.top10Title) {
        this.dom.top10Title.textContent = titles[normalized];
      }

      const tabPairs = [
        [this.dom.top10TabScore, 'score'],
        [this.dom.top10TabTime, 'time'],
        [this.dom.top10TabMoves, 'moves'],
      ];
      tabPairs.forEach(([tabEl, id]) => {
        if (!tabEl) return;
        const active = id === normalized;
        tabEl.classList.toggle('active', active);
        tabEl.setAttribute('aria-selected', String(active));
      });

      const listEl = this.dom.top10List;
      const emptyEl = this.dom.top10Empty;
      if (!listEl) return;

      const items = this.getTop10Records(normalized);
      listEl.innerHTML = '';

      if (items.length === 0) {
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
      }
      if (emptyEl) emptyEl.classList.add('hidden');

      items.forEach((rec, idx) => {
        const li = document.createElement('li');
        li.className = 'top10-item';
        if (idx === 0) li.classList.add('rank-1');
        else if (idx === 1) li.classList.add('rank-2');
        else if (idx === 2) li.classList.add('rank-3');
        if (this.lastWinRecordId && rec.id === this.lastWinRecordId) {
          li.classList.add('is-current-win');
        }

        const rankEl = document.createElement('span');
        rankEl.className = 'top10-rank';
        rankEl.textContent = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

        const detailsEl = document.createElement('div');
        detailsEl.className = 'top10-details';

        const metaLine = document.createElement('div');
        metaLine.className = 'top10-meta-line';

        const modeBadge = document.createElement('span');
        modeBadge.className = `record-mode-badge ${rec.mode === 'daily' ? 'mode-daily' : 'mode-free'}`;
        modeBadge.textContent =
          rec.mode === 'daily'
            ? rec.dateKey
              ? `Agenda • ${formatDateBR(rec.dateKey)}`
              : 'Agenda'
            : 'Jogo Livre';
        metaLine.appendChild(modeBadge);

        if (this.lastWinRecordId && rec.id === this.lastWinRecordId) {
          const nowPill = document.createElement('span');
          nowPill.className = 'top10-now-pill';
          nowPill.textContent = 'Esta partida';
          metaLine.appendChild(nowPill);
        }

        const subLine = document.createElement('div');
        subLine.className = 'top10-sub-line';
        const parts = [];
        if (normalized !== 'score' && rec.score !== null) parts.push(`${rec.score} pts`);
        if (normalized !== 'time' && rec.timeSec !== null) parts.push(this.formatTime(rec.timeSec));
        if (normalized !== 'moves' && rec.moves !== null) parts.push(`${rec.moves} jogadas`);
        if (rec.mode === 'free' && rec.playedAt) parts.push(formatDateBR(rec.playedAt));
        subLine.textContent = parts.join(' • ');

        detailsEl.appendChild(metaLine);
        if (subLine.textContent) detailsEl.appendChild(subLine);

        const primaryEl = document.createElement('strong');
        primaryEl.className = 'top10-primary';
        if (normalized === 'time') {
          primaryEl.textContent = this.formatTime(rec.timeSec);
        } else if (normalized === 'moves') {
          primaryEl.textContent = `${rec.moves} mov`;
        } else {
          primaryEl.textContent = `${rec.score} pts`;
        }

        li.appendChild(rankEl);
        li.appendChild(detailsEl);
        li.appendChild(primaryEl);
        listEl.appendChild(li);
      });
    }

    animateCalendarTransition(animClass) {
      const grid = this.dom.calGrid;
      if (!grid || !animClass) return;
      grid.classList.remove('cal-slide-prev', 'cal-slide-next', 'cal-bounce-limit');
      void grid.offsetWidth;
      grid.classList.add(animClass);
    }

    shiftCalendarMonth(deltaMonths) {
      const prevYear = this.calViewYear;
      const prevMonth = this.calViewMonth;
      let month = this.calViewMonth + deltaMonths;
      let year = this.calViewYear;
      while (month < 0) {
        month += 12;
        year -= 1;
      }
      while (month > 11) {
        month -= 12;
        year += 1;
      }

      // Infinite past navigation allowed; never advance beyond the current local month/year
      const now = new Date();
      const maxYear = now.getFullYear();
      const maxMonth = now.getMonth();
      if (year > maxYear || (year === maxYear && month > maxMonth)) {
        year = maxYear;
        month = maxMonth;
      }

      const changed = year !== prevYear || month !== prevMonth;
      this.calViewYear = year;
      this.calViewMonth = month;
      this.renderCalendar();

      if (changed) {
        this.animateCalendarTransition(deltaMonths < 0 ? 'cal-slide-prev' : 'cal-slide-next');
      } else if (deltaMonths > 0) {
        this.animateCalendarTransition('cal-bounce-limit');
      }
      return changed;
    }

    jumpCalendarToToday() {
      const now = new Date();
      this.calViewYear = now.getFullYear();
      this.calViewMonth = now.getMonth();
      this.calSelectedKey = getLocalTodayKey();
      this.renderCalendar();
    }

    renderCalendar() {
      if (!this.dom.calGrid) return;
      const now = new Date();
      const maxYear = now.getFullYear();
      const maxMonth = now.getMonth();
      if (this.calViewYear > maxYear || (this.calViewYear === maxYear && this.calViewMonth > maxMonth)) {
        this.calViewYear = maxYear;
        this.calViewMonth = maxMonth;
      }

      const year = this.calViewYear;
      const month = this.calViewMonth;
      const todayKey = getLocalTodayKey();

      if (!this.calSelectedKey || compareDateKeys(this.calSelectedKey, todayKey) > 0) {
        this.calSelectedKey = todayKey;
      }

      const atMaxMonth = year === maxYear && month === maxMonth;
      if (this.dom.calNextMonth) this.dom.calNextMonth.disabled = atMaxMonth;
      if (this.dom.calNextYear) this.dom.calNextYear.disabled = atMaxMonth;

      if (this.dom.calMonthLabel) {
        this.dom.calMonthLabel.textContent = `${MONTH_NAMES_PT[month]} ${year}`;
      }

      // Compute first weekday & days in month safely for any past year (even year 0..99 via setFullYear)
      const firstDate = new Date(2000, month, 1);
      firstDate.setFullYear(year);
      const firstWeekday = firstDate.getDay();

      const lastDate = new Date(2000, month + 1, 0);
      lastDate.setFullYear(year);
      const daysInMonth = lastDate.getDate();

      this.dom.calGrid.innerHTML = '';

      for (let i = 0; i < firstWeekday; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-empty';
        empty.setAttribute('aria-hidden', 'true');
        this.dom.calGrid.appendChild(empty);
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const key = formatDateKey(year, month, day);
        const isFuture = compareDateKeys(key, todayKey) > 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';
        btn.dataset.dateKey = key;

        if (isFuture) {
          btn.disabled = true;
          btn.classList.add('is-future');
          btn.setAttribute('aria-disabled', 'true');
          btn.title = `${formatDateBR(key)} — Data futura indisponível`;
          btn.innerHTML = `<span>${day}</span>`;
          this.dom.calGrid.appendChild(btn);
          continue;
        }

        const record = this.dailyRecords[key];
        if (key === todayKey) btn.classList.add('is-today');
        if (key === this.calSelectedKey) btn.classList.add('is-selected');

        let medalSymbol = '';
        if (record && record.tier) {
          btn.classList.add(`medal-${record.tier}`);
          medalSymbol = record.tier === 'gold' ? '★' : record.tier === 'silver' ? '◆' : '●';
          btn.title = `${formatDateBR(key)} — ${MEDAL_LABELS[record.tier]} (${record.bestScore} pts)`;
        } else if (key === todayKey) {
          btn.title = `${formatDateBR(key)} — Hoje (vale Ouro)`;
        } else {
          const prospective = computeDailyMedal(key, todayKey);
          btn.title = `${formatDateBR(key)} — vale ${MEDAL_LABELS[prospective]}`;
        }

        btn.innerHTML = `<span>${day}</span>${medalSymbol ? `<span class="cal-medal-tag" aria-hidden="true">${medalSymbol}</span>` : ''}`;

        btn.addEventListener('click', () => {
          if (Date.now() - (this.lastCalSwipeAt || 0) < 320) return;
          this.calSelectedKey = key;
          this.renderCalendar();
        });
        if (!record) {
          btn.addEventListener('dblclick', () => {
            this.startDailyChallenge(key);
          });
        }

        this.dom.calGrid.appendChild(btn);
      }

      this.updateSelectedDayBar(todayKey);
    }

    updateSelectedDayBar(todayKey = getLocalTodayKey()) {
      let key = this.calSelectedKey || todayKey;
      if (compareDateKeys(key, todayKey) > 0) {
        key = todayKey;
        this.calSelectedKey = todayKey;
      }
      const record = this.dailyRecords[key];
      const prospective = computeDailyMedal(key, todayKey);
      const isToday = key === todayKey;

      if (this.dom.calDayTitle) {
        this.dom.calDayTitle.textContent = isToday
          ? `Hoje — ${formatDateBR(key)}`
          : `Desafio de ${formatDateBR(key)}`;
      }
      if (this.dom.calDayStatus) {
        if (record) {
          this.dom.calDayStatus.textContent = `Concluído (${MEDAL_LABELS[record.tier]}) • ${record.bestScore} pts • ${this.formatTime(record.bestTimeSec)} • ${record.bestMoves} jogadas`;
        } else {
          const hint =
            prospective === 'gold'
              ? 'Vencendo hoje vale Ouro'
              : prospective === 'silver'
              ? 'Mês atual (após a data) • vale Prata'
              : 'Mês passado • vale Bronze';
          this.dom.calDayStatus.textContent = `Partida fixa solucionável • ${hint}`;
        }
      }
      if (this.dom.btnPlayDaily) {
        if (record) {
          this.dom.btnPlayDaily.disabled = true;
          this.dom.btnPlayDaily.classList.add('hidden');
        } else {
          this.dom.btnPlayDaily.disabled = false;
          this.dom.btnPlayDaily.classList.remove('hidden');
          this.dom.btnPlayDaily.textContent = 'Jogar Dia';
          this.dom.btnPlayDaily.title = 'Iniciar desafio deste dia';
        }
      }
      if (this.dom.calCompletedBadge) {
        this.dom.calCompletedBadge.classList.toggle('hidden', !record);
      }
    }

    resetResetConfirm() {
      this.resetArmed = false;
      if (this.resetArmTimer) {
        clearTimeout(this.resetArmTimer);
        this.resetArmTimer = null;
      }
      if (this.dom.btnResetStats) {
        this.dom.btnResetStats.textContent = 'Zerar Estatísticas';
      }
    }

    handleResetStatsClick() {
      if (!this.resetArmed) {
        this.resetArmed = true;
        if (this.dom.btnResetStats) {
          this.dom.btnResetStats.textContent = 'Confirmar? Clique novamente';
        }
        this.resetArmTimer = setTimeout(() => this.resetResetConfirm(), 4000);
        return;
      }
      this.resetResetConfirm();
      this.stats = {
        gamesPlayed: 0,
        gamesWon: 0,
        dailyWins: 0,
        freeWins: 0,
        abandonedDailyDates: [],
        winRateMigrationV157: true,
        currentStreak: 0,
        bestStreak: 0,
        bestScore: 0,
        bestScoreMode: null,
        bestScoreDate: null,
        bestTimeSec: null,
        bestTimeMode: null,
        bestTimeDate: null,
        bestMoves: null,
        bestMovesMode: null,
        bestMovesDate: null,
        totalWinScore: 0,
        totalPlayTimeSec: 0,
        winTimes: [],
        winTimesBackfilledV180: true,
        winRecords: [],
        winRecordsBackfilledV190: true,
      };
      this.lastWinRecordId = null;
      this.dailyRecords = {};
      this.saveStats();
      this.saveDailyRecords();
      this.closeTop10Modal();
      this.renderStatsPanel();
      this.renderCalendar();
      this.showToast('Estatísticas e agenda zeradas.');
    }

    // ------------------------------------------------------------------------
    // Rendering
    // ------------------------------------------------------------------------

    clearPileCards(pileEl) {
      pileEl.querySelectorAll('.card').forEach((node) => node.remove());
    }

    getTableauSpacing(colCards) {
      const cardH = this.dom.stock.getBoundingClientRect().height || 150;
      const topRect = this.dom.tableaus[0].getBoundingClientRect();
      const footerEl = document.getElementById('site-footer');
      const footerH = footerEl ? Math.ceil(footerEl.getBoundingClientRect().height || 86) : 86;
      const availableH = Math.max(cardH * 2.1, window.innerHeight - topRect.top - footerH - 12);

      const faceDownCount = colCards.filter((c) => !c.faceUp).length;
      const faceUpCount = Math.max(0, colCards.length - faceDownCount - 1);

      const isMobile = window.innerWidth <= 640;
      let downStep = Math.round(cardH * (isMobile ? 0.08 : 0.11));
      let upStep = Math.round(cardH * (isMobile ? 0.28 : 0.3));
      downStep = isMobile ? Math.max(4, Math.min(9, downStep)) : Math.max(7, Math.min(16, downStep));
      upStep = isMobile ? Math.max(20, Math.min(27, upStep)) : Math.max(26, Math.min(46, upStep));

      const neededH = cardH + faceDownCount * downStep + faceUpCount * upStep;
      if (neededH > availableH && faceUpCount > 0) {
        const excess = neededH - availableH;
        const shrink = excess / (faceUpCount + faceDownCount * 0.45);
        upStep = Math.max(isMobile ? 16 : 20, Math.floor(upStep - shrink));
        downStep = Math.max(isMobile ? 4 : 5, Math.floor(downStep - shrink * 0.45));
      }

      return { downStep, upStep };
    }

    render() {
      this.updateHUD();

      // 1. Stock Pile (render subtle thickness stack up to 3 visual layers)
      this.clearPileCards(this.dom.stock);
      if (this.stock.length > 0) {
        const layers = Math.min(3, Math.ceil(this.stock.length / 8));
        for (let i = 0; i < layers; i++) {
          const card = this.stock[this.stock.length - 1];
          const el = createCardElement(card, { pileType: 'stock', pileIndex: 0, cardIndex: this.stock.length - 1 });
          el.style.top = `${-i * 1.5}px`;
          el.style.left = `${-i * 1.5}px`;
          el.style.zIndex = String(i + 1);
          this.dom.stock.appendChild(el);
        }
      }

      // 2. Waste Pile (stacked with accumulation effect; fanned toward center spacer in Draw 3)
      this.clearPileCards(this.dom.waste);
      if (this.waste.length > 0) {
        if (this.drawCount === 3) {
          const visibleCount = Math.min(3, this.waste.length);
          const startIdx = this.waste.length - visibleCount;
          const cardW = this.dom.waste.getBoundingClientRect().width || 100;
          const fanStep = Math.round(cardW * 0.3);

          // Render the card directly underneath the fan when more than 3 cards have accumulated
          if (startIdx > 0) {
            const baseIdx = startIdx - 1;
            const baseCard = this.waste[baseIdx];
            const baseEl = createCardElement(baseCard, {
              pileType: 'waste',
              pileIndex: 0,
              cardIndex: baseIdx,
              playable: false,
            });
            const baseOffset =
              this.handedness === 'left' ? startIdx - (this.waste.length - 1) : 0;
            baseEl.style.left = `${baseOffset * fanStep}px`;
            baseEl.style.top = '2px';
            baseEl.style.zIndex = '0';
            baseEl.style.cursor = 'default';
            this.dom.waste.appendChild(baseEl);
          }

          for (let i = startIdx; i < this.waste.length; i++) {
            const card = this.waste[i];
            const isTop = i === this.waste.length - 1;
            const isSelected =
              isTop && this.selected && this.selected.pileType === 'waste';
            const el = createCardElement(card, {
              pileType: 'waste',
              pileIndex: 0,
              cardIndex: i,
              playable: isTop,
              selected: isSelected,
              justFlipped: this.recentlyFlippedIds.has(card.id),
            });
            // In left-handed mode, fan left into center spacer while keeping left-edge indices readable
            const offsetIndex =
              this.handedness === 'left' ? i - (this.waste.length - 1) : i - startIdx;
            el.style.left = `${offsetIndex * fanStep}px`;
            el.style.zIndex = String(i - startIdx + 1);
            if (!isTop) el.style.cursor = 'default';
            this.dom.waste.appendChild(el);
          }
        } else {
          // Draw 1: render up to top 3 face-up cards with subtle stack thickness
          // so dragging the top card immediately reveals the card directly beneath it
          const stackCount = Math.min(3, this.waste.length);
          const startIdx = this.waste.length - stackCount;

          for (let i = startIdx; i < this.waste.length; i++) {
            const card = this.waste[i];
            const layer = i - startIdx;
            const isTop = i === this.waste.length - 1;
            const isSelected =
              isTop && this.selected && this.selected.pileType === 'waste';
            const el = createCardElement(card, {
              pileType: 'waste',
              pileIndex: 0,
              cardIndex: i,
              playable: isTop,
              selected: isSelected,
              justFlipped: isTop && this.recentlyFlippedIds.has(card.id),
            });
            el.style.top = `${-layer * 1.5}px`;
            el.style.left = `${-layer * 1.5}px`;
            el.style.zIndex = String(layer + 1);
            if (!isTop) el.style.cursor = 'default';
            this.dom.waste.appendChild(el);
          }
        }
      }

      // 3. Foundations
      for (let f = 0; f < 4; f++) {
        const pileEl = this.dom.foundations[f];
        this.clearPileCards(pileEl);
        const pile = this.foundations[f];
        if (pile.length > 0) {
          // Render top 2 cards so dragging top card cleanly reveals the card beneath
          const start = Math.max(0, pile.length - 2);
          for (let i = start; i < pile.length; i++) {
            const card = pile[i];
            const isTop = i === pile.length - 1;
            const isSelected =
              isTop &&
              this.selected &&
              this.selected.pileType === 'foundation' &&
              this.selected.pileIndex === f;
            const el = createCardElement(card, {
              pileType: 'foundation',
              pileIndex: f,
              cardIndex: i,
              playable: isTop,
              selected: isSelected,
            });
            el.style.zIndex = String(i + 1);
            pileEl.appendChild(el);
          }
        }
      }

      // 4. Tableaus
      for (let t = 0; t < 7; t++) {
        const pileEl = this.dom.tableaus[t];
        this.clearPileCards(pileEl);
        const pile = this.tableaus[t];
        const { downStep, upStep } = this.getTableauSpacing(pile);
        let offsetY = 0;

        for (let i = 0; i < pile.length; i++) {
          const card = pile[i];
          const isSelected =
            this.selected &&
            this.selected.pileType === 'tableau' &&
            this.selected.pileIndex === t &&
            i >= this.selected.cardIndex;

          const el = createCardElement(card, {
            pileType: 'tableau',
            pileIndex: t,
            cardIndex: i,
            playable: card.faceUp,
            selected: isSelected,
            justFlipped: this.recentlyFlippedIds.has(card.id),
          });
          el.style.top = `${offsetY}px`;
          el.style.zIndex = String(i + 1);
          pileEl.appendChild(el);

          offsetY += card.faceUp ? upStep : downStep;
        }
      }
    }

    // ------------------------------------------------------------------------
    // Pointer Drag & Drop + Click / Double-Click Handling
    // ------------------------------------------------------------------------

    onBoardPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (this.autoCompleting || this.hasWon) return;

      this.clearHintHighlights();

      // Clicking Stock pile
      const stockHit = e.target.closest('#stock-pile');
      if (stockHit) {
        e.preventDefault();
        this.drawFromStock();
        return;
      }

      const cardEl = e.target.closest('.card');
      const pileEl = e.target.closest('.pile');

      // Clicking an empty slot (foundation or tableau) when a card is selected
      if (!cardEl && pileEl) {
        if (this.selected) {
          const targetType = pileEl.dataset.pileType;
          const targetIndex = Number(pileEl.dataset.pileIndex || 0);
          if (this.executeMove(this.selected, targetType, targetIndex)) return;
          this.selected = null;
          this.render();
        }
        return;
      }

      if (!cardEl) {
        if (this.selected) {
          this.selected = null;
          this.render();
        }
        return;
      }

      const pileType = cardEl.dataset.pileType;
      const pileIndex = Number(cardEl.dataset.pileIndex || 0);
      const cardIndex = Number(cardEl.dataset.cardIndex || 0);
      const srcPile = this.getPileArray(pileType, pileIndex);
      if (!srcPile || !srcPile[cardIndex]) return;

      const clickedCard = srcPile[cardIndex];
      if (!clickedCard.faceUp) return;

      // Only top card of waste or foundation is playable
      if ((pileType === 'waste' || pileType === 'foundation') && cardIndex !== srcPile.length - 1) {
        return;
      }

      // If another card is already selected and clicking this pile is a valid destination, move immediately
      if (
        this.selected &&
        !(
          this.selected.pileType === pileType &&
          this.selected.pileIndex === pileIndex &&
          this.selected.cardIndex === cardIndex
        )
      ) {
        if (
          (pileType === 'tableau' || pileType === 'foundation') &&
          this.canMove(this.selected, pileType, pileIndex)
        ) {
          this.executeMove(this.selected, pileType, pileIndex);
          return;
        }
      }

      // Prepare potential drag session
      e.preventDefault();
      const cardRect = cardEl.getBoundingClientRect();
      this.drag = {
        pointerId: e.pointerId,
        source: { pileType, pileIndex, cardIndex },
        cardId: clickedCard.id,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - cardRect.left,
        offsetY: e.clientY - cardRect.top,
        cardW: cardRect.width,
        cardH: cardRect.height,
        active: false,
        stackEl: null,
        hiddenEls: [],
        hoveredTarget: null,
      };
    }

    startDragVisuals(e) {
      const { source } = this.drag;
      const srcPile = this.getPileArray(source.pileType, source.pileIndex);
      const cards = srcPile.slice(source.cardIndex);

      const pileEl =
        source.pileType === 'waste'
          ? this.dom.waste
          : source.pileType === 'foundation'
          ? this.dom.foundations[source.pileIndex]
          : this.dom.tableaus[source.pileIndex];

      // Hide originals on board while dragging
      this.drag.hiddenEls = [];
      pileEl.querySelectorAll('.card').forEach((node) => {
        const idx = Number(node.dataset.cardIndex);
        if (idx >= source.cardIndex) {
          node.classList.add('dragging-hidden');
          this.drag.hiddenEls.push(node);
        }
      });

      // Build floating drag stack
      const stackEl = document.createElement('div');
      stackEl.className = 'drag-stack';
      const stepY = Math.max(18, Math.min(30, Math.round(this.drag.cardH * 0.22)));

      cards.forEach((card, i) => {
        const ghost = createCardElement(card, { playable: true });
        ghost.style.top = `${i * stepY}px`;
        ghost.style.left = '0px';
        ghost.style.zIndex = String(i + 1);
        stackEl.appendChild(ghost);
      });

      this.dom.dragLayer.appendChild(stackEl);
      this.drag.stackEl = stackEl;
      this.drag.active = true;
      this.selected = null;
      this.updateDragPosition(e.clientX, e.clientY);
    }

    updateDragPosition(clientX, clientY) {
      if (!this.drag || !this.drag.stackEl) return;
      const x = clientX - this.drag.offsetX;
      const y = clientY - this.drag.offsetY;
      this.drag.stackEl.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.02)`;

      // Compute best valid overlapping target pile
      const dragRect = {
        left: x,
        top: y,
        right: x + this.drag.cardW,
        bottom: y + this.drag.cardH,
      };
      const best = this.findBestDropTarget(dragRect, this.drag.source);

      if (this.drag.hoveredTarget && this.drag.hoveredTarget.el !== best?.el) {
        this.drag.hoveredTarget.el.classList.remove('drop-hover');
      }
      if (best) {
        best.el.classList.add('drop-hover');
      }
      this.drag.hoveredTarget = best;
    }

    findBestDropTarget(dragRect, source) {
      let best = null;
      let bestArea = 0;

      const evaluate = (el, targetType, targetIndex) => {
        if (!this.canMove(source, targetType, targetIndex)) return;
        const cards = el.querySelectorAll('.card:not(.dragging-hidden)');
        const targetNode = cards.length > 0 ? cards[cards.length - 1] : el;
        const r = targetNode.getBoundingClientRect();

        // Slightly expand hit area for forgiving drops
        const pad = 12;
        const ix = Math.max(0, Math.min(dragRect.right, r.right + pad) - Math.max(dragRect.left, r.left - pad));
        const iy = Math.max(0, Math.min(dragRect.bottom, r.bottom + pad) - Math.max(dragRect.top, r.top - pad));
        const area = ix * iy;

        if (area > bestArea) {
          bestArea = area;
          best = { el, targetType, targetIndex };
        }
      };

      for (let f = 0; f < 4; f++) {
        evaluate(this.dom.foundations[f], 'foundation', f);
      }
      for (let t = 0; t < 7; t++) {
        evaluate(this.dom.tableaus[t], 'tableau', t);
      }

      return best;
    }

    onWindowPointerMove(e) {
      if (!this.drag || e.pointerId !== this.drag.pointerId) return;

      if (!this.drag.active) {
        const dx = e.clientX - this.drag.startX;
        const dy = e.clientY - this.drag.startY;
        if (Math.hypot(dx, dy) < 5) return;
        this.startDragVisuals(e);
      }

      this.updateDragPosition(e.clientX, e.clientY);
    }

    onWindowPointerUp(e) {
      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      const drag = this.drag;
      this.drag = null;

      if (drag.active) {
        if (drag.hoveredTarget) {
          drag.hoveredTarget.el.classList.remove('drop-hover');
        }
        if (drag.stackEl) {
          drag.stackEl.remove();
        }
        drag.hiddenEls.forEach((el) => el.classList.remove('dragging-hidden'));

        if (drag.hoveredTarget) {
          this.executeMove(drag.source, drag.hoveredTarget.targetType, drag.hoveredTarget.targetIndex);
        } else {
          this.render();
        }
        return;
      }

      // Single click: immediately execute valid move if available
      if (!this.trySmartMove(drag.source)) {
        this.sound.playInvalid();
        this.selected = null;
        const cardEl = this.dom.board.querySelector(`[data-card-id="${drag.cardId}"]`);
        if (cardEl) {
          cardEl.classList.remove('shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('shake');
          setTimeout(() => cardEl.classList.remove('shake'), 260);
        }
      }
    }

    // ------------------------------------------------------------------------
    // Event Listeners
    // ------------------------------------------------------------------------

    bindEvents() {
      this.dom.board.addEventListener('pointerdown', (e) => this.onBoardPointerDown(e));
      window.addEventListener('pointermove', (e) => this.onWindowPointerMove(e));
      window.addEventListener('pointerup', (e) => this.onWindowPointerUp(e));
      window.addEventListener('pointercancel', (e) => this.onWindowPointerUp(e));

      // Stock keyboard activation
      this.dom.stock.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.drawFromStock();
        }
      });

      // Bottom Undo Timeline Slider & Redo Buttons
      this.dom.btnUndo.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (this.autoCompleting || this.hasWon || this.history.length === 0) return;
        this.undo();
        this.openUndoSlider();
      });
      if (this.dom.btnRedo) {
        this.dom.btnRedo.addEventListener('click', () => this.redo());
      }
      if (this.dom.undoSliderRange) {
        this.dom.undoSliderRange.addEventListener('input', (e) => {
          this.jumpToHistoryIndex(Number(e.target.value), { playSound: true, persist: false });
        });
        this.dom.undoSliderRange.addEventListener('change', (e) => {
          this.jumpToHistoryIndex(Number(e.target.value), { playSound: false, persist: true });
          this.saveActiveGame();
        });
      }
      if (this.dom.btnCloseUndoSlider) {
        this.dom.btnCloseUndoSlider.addEventListener('click', () => {
          this.closeUndoSlider({ persist: true });
        });
      }
      if (this.dom.undoSliderPanel && typeof document.addEventListener === 'function') {
        document.addEventListener('pointerdown', (e) => {
          if (!this.undoSliderOpen) return;
          const target = e && e.target;
          const inPanel =
            target &&
            typeof this.dom.undoSliderPanel.contains === 'function' &&
            this.dom.undoSliderPanel.contains(target);
          const inUndoBtn =
            target &&
            this.dom.btnUndo &&
            typeof this.dom.btnUndo.contains === 'function' &&
            this.dom.btnUndo.contains(target);
          const inRedoBtn =
            target &&
            this.dom.btnRedo &&
            typeof this.dom.btnRedo.contains === 'function' &&
            this.dom.btnRedo.contains(target);
          if (inPanel || inUndoBtn || inRedoBtn) return;
          this.closeUndoSlider({ persist: true });
        });
      }
      this.dom.btnHint.addEventListener('click', () => this.showHint());
      if (this.dom.btnRestart) {
        this.dom.btnRestart.addEventListener('click', () => this.restartGame());
      }
      this.dom.btnNewGame.addEventListener('click', () => this.newGame(null));
      this.dom.btnPlayAgain.addEventListener('click', () => this.newGame(null));
      this.dom.btnAutoComplete.addEventListener('click', () => this.runAutoComplete());
      if (this.dom.btnWinAgenda) {
        this.dom.btnWinAgenda.addEventListener('click', () => {
          this.dom.victoryModal.classList.add('hidden');
          this.cascade.stop();
          this.openStatsModal('calendar');
        });
      }

      // Statistics & Daily Agenda Modal
      if (this.dom.btnStats) {
        this.dom.btnStats.addEventListener('click', () => this.openStatsModal('stats'));
      }
      if (this.dom.dailyActiveBadge) {
        this.dom.dailyActiveBadge.addEventListener('click', () => {
          this.openStatsModal('calendar');
        });
      }
      if (this.dom.btnCloseStats && this.dom.statsModal) {
        this.dom.btnCloseStats.addEventListener('click', () => {
          this.dom.statsModal.classList.add('hidden');
          this.resetResetConfirm();
        });
        this.dom.statsModal.addEventListener('click', (e) => {
          if (e.target === this.dom.statsModal) {
            this.dom.statsModal.classList.add('hidden');
            this.resetResetConfirm();
          }
        });
      }
      if (this.dom.tabStats) {
        this.dom.tabStats.addEventListener('click', () => this.switchStatsTab('stats'));
      }
      if (this.dom.tabCalendar) {
        this.dom.tabCalendar.addEventListener('click', () => this.switchStatsTab('calendar'));
      }
      if (this.dom.btnResetStats) {
        this.dom.btnResetStats.addEventListener('click', () => this.handleResetStatsClick());
      }
      if (this.dom.calPrevYear) {
        this.dom.calPrevYear.addEventListener('click', () => this.shiftCalendarMonth(-12));
      }
      if (this.dom.calPrevMonth) {
        this.dom.calPrevMonth.addEventListener('click', () => this.shiftCalendarMonth(-1));
      }
      if (this.dom.calNextMonth) {
        this.dom.calNextMonth.addEventListener('click', () => this.shiftCalendarMonth(1));
      }
      if (this.dom.calNextYear) {
        this.dom.calNextYear.addEventListener('click', () => this.shiftCalendarMonth(12));
      }
      if (this.dom.calToday) {
        this.dom.calToday.addEventListener('click', () => this.jumpCalendarToToday());
      }
      if (this.dom.btnPlayDaily) {
        this.dom.btnPlayDaily.addEventListener('click', () => {
          this.startDailyChallenge(this.calSelectedKey || getLocalTodayKey());
        });
      }

      // Swipe gesture navigation between months in the Daily Agenda (touch + mouse drag)
      const calSwipeTarget = this.dom.panelCalendar || this.dom.calGrid;
      if (calSwipeTarget) {
        let touchSwipe = null;
        let mouseSwipe = null;

        const handleCalendarSwipeEnd = (dx, dy, threshold = 44) => {
          if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
          this.lastCalSwipeAt = Date.now();
          if (dx > 0) {
            this.shiftCalendarMonth(-1);
          } else {
            this.shiftCalendarMonth(1);
          }
        };

        calSwipeTarget.addEventListener(
          'touchstart',
          (e) => {
            if (!e.touches || e.touches.length !== 1) {
              touchSwipe = null;
              return;
            }
            touchSwipe = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          },
          { passive: true }
        );

        calSwipeTarget.addEventListener(
          'touchend',
          (e) => {
            if (!touchSwipe || !e.changedTouches || e.changedTouches.length === 0) return;
            const endTouch = e.changedTouches[0];
            const dx = endTouch.clientX - touchSwipe.x;
            const dy = endTouch.clientY - touchSwipe.y;
            touchSwipe = null;
            handleCalendarSwipeEnd(dx, dy, 44);
          },
          { passive: true }
        );

        calSwipeTarget.addEventListener(
          'touchcancel',
          () => {
            touchSwipe = null;
          },
          { passive: true }
        );

        calSwipeTarget.addEventListener('pointerdown', (e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          mouseSwipe = { x: e.clientX, y: e.clientY };
        });

        calSwipeTarget.addEventListener('pointerup', (e) => {
          if (!mouseSwipe || e.pointerType !== 'mouse') return;
          const dx = e.clientX - mouseSwipe.x;
          const dy = e.clientY - mouseSwipe.y;
          mouseSwipe = null;
          handleCalendarSwipeEnd(dx, dy, 52);
        });

        calSwipeTarget.addEventListener('pointercancel', () => {
          mouseSwipe = null;
        });
      }

      // Draw Mode Toggle
      const setDrawMode = (count) => {
        if (this.drawCount === count) return;
        this.drawCount = count;
        localStorage.setItem(STORAGE_KEYS.DRAW_COUNT, String(count));
        this.applyPreferencesToUI();
        const nextDaily =
          this.activeDailyKey && !this.hasWon && !this.isDailyCompleted(this.activeDailyKey)
            ? this.activeDailyKey
            : null;
        this.newGame(nextDaily, null, { isRestart: Boolean(nextDaily && nextDaily === this.activeDailyKey) });
        this.showToast(count === 1 ? 'Modo alterado: comprar 1 carta' : 'Modo alterado: comprar 3 cartas');
      };
      this.dom.btnDraw1.addEventListener('click', () => setDrawMode(1));
      this.dom.btnDraw3.addEventListener('click', () => setDrawMode(3));

      // Handedness Toggle (Destro / Canhoto)
      if (this.dom.btnHandedness) {
        this.dom.btnHandedness.addEventListener('click', () => {
          this.handedness = this.handedness === 'left' ? 'right' : 'left';
          localStorage.setItem(STORAGE_KEYS.HANDEDNESS, this.handedness);
          this.applyPreferencesToUI();
          this.render();
          this.showToast(
            this.handedness === 'left'
              ? 'Modo Canhoto (monte à direita)'
              : 'Modo Destro (monte à esquerda)'
          );
        });
      }

      // Table Theme Switcher
      this.dom.btnTheme.addEventListener('click', () => {
        this.themeIndex = (this.themeIndex + 1) % THEMES.length;
        const theme = THEMES[this.themeIndex];
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
        this.applyPreferencesToUI();
        this.showToast(THEME_NAMES[theme]);
      });

      // Background Music Selector Menu (Off + 4 distinct styles including upbeat)
      const closeMusicMenu = () => {
        if (this.dom.musicMenu) this.dom.musicMenu.classList.add('hidden');
        if (this.dom.btnMusic) this.dom.btnMusic.setAttribute('aria-expanded', 'false');
      };

      if (this.dom.btnMusic && this.dom.musicMenu) {
        this.dom.btnMusic.addEventListener('click', (e) => {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          const willOpen = this.dom.musicMenu.classList.contains('hidden');
          this.dom.musicMenu.classList.toggle('hidden', !willOpen);
          this.dom.btnMusic.setAttribute('aria-expanded', String(willOpen));
          if (willOpen) this.positionMusicMenu();
        });

        this.dom.musicMenu.addEventListener('click', (e) => {
          const opt = e && e.target && typeof e.target.closest === 'function'
            ? e.target.closest('.music-option')
            : null;
          if (!opt || !opt.dataset || !opt.dataset.track) return;
          const trackId = opt.dataset.track;
          this.music.setTrack(trackId);
          localStorage.setItem(STORAGE_KEYS.MUSIC_TRACK, this.music.trackId);
          localStorage.setItem(STORAGE_KEYS.MUSIC, String(this.music.enabled));
          this.applyPreferencesToUI();
          closeMusicMenu();
          const label = MUSIC_TRACK_LABELS[this.music.trackId] || 'Desligada';
          this.showToast(
            this.music.enabled ? `Música: ${label}` : 'Música de fundo: Desligada'
          );
        });

        if (typeof document.addEventListener === 'function') {
          document.addEventListener('pointerdown', (e) => {
            if (!this.dom.musicMenu || this.dom.musicMenu.classList.contains('hidden')) return;
            const inControl =
              this.dom.musicControl &&
              typeof this.dom.musicControl.contains === 'function' &&
              e &&
              e.target &&
              this.dom.musicControl.contains(e.target);
            const inMenu =
              this.dom.musicMenu &&
              typeof this.dom.musicMenu.contains === 'function' &&
              e &&
              e.target &&
              this.dom.musicMenu.contains(e.target);
            if (inControl || inMenu) {
              return;
            }
            closeMusicMenu();
          });
        }
      }

      // If music was saved as ON, start it seamlessly on the first user gesture (browser autoplay policy)
      const unlockSavedMusic = () => {
        if (this.music.enabled && !this.music.timer && !document.hidden) {
          this.music.start();
        }
        window.removeEventListener('pointerdown', unlockSavedMusic);
        window.removeEventListener('keydown', unlockSavedMusic);
      };
      if (this.music.enabled) {
        window.addEventListener('pointerdown', unlockSavedMusic);
        window.addEventListener('keydown', unlockSavedMusic);
      }

      // Sound Toggle
      this.dom.btnSound.addEventListener('click', () => {
        this.sound.enabled = !this.sound.enabled;
        localStorage.setItem(STORAGE_KEYS.SOUND, String(this.sound.enabled));
        this.applyPreferencesToUI();
        if (this.sound.enabled) this.sound.playPlace();
      });

      // Rules Modal
      this.dom.btnRules.addEventListener('click', () => {
        this.dom.rulesModal.classList.remove('hidden');
      });
      this.dom.btnCloseRules.addEventListener('click', () => {
        this.dom.rulesModal.classList.add('hidden');
      });
      this.dom.rulesModal.addEventListener('click', (e) => {
        if (e.target === this.dom.rulesModal) {
          this.dom.rulesModal.classList.add('hidden');
        }
      });

      // Install Modal close handlers
      if (this.dom.btnCloseInstall && this.dom.installModal) {
        this.dom.btnCloseInstall.addEventListener('click', () => {
          this.dom.installModal.classList.add('hidden');
        });
        this.dom.installModal.addEventListener('click', (e) => {
          if (e.target === this.dom.installModal) {
            this.dom.installModal.classList.add('hidden');
          }
        });
      }

      // Top 10 Records Modal & Clickable Record Triggers (Statistics + Victory Screen)
      const bindTop10Trigger = (el) => {
        if (!el || !el.dataset || !el.dataset.top10Metric) return;
        const metric = el.dataset.top10Metric;
        el.addEventListener('click', () => this.openTop10Modal(metric));
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.openTop10Modal(metric);
          }
        });
      };
      if (typeof document.querySelectorAll === 'function') {
        document.querySelectorAll('[data-top10-metric]').forEach(bindTop10Trigger);
      }
      if (this.dom.btnCloseTop10 && this.dom.top10Modal) {
        this.dom.btnCloseTop10.addEventListener('click', () => this.closeTop10Modal());
        this.dom.top10Modal.addEventListener('click', (e) => {
          if (e.target === this.dom.top10Modal) {
            this.closeTop10Modal();
          }
        });
      }
      if (this.dom.top10TabScore) {
        this.dom.top10TabScore.addEventListener('click', () => this.renderTop10Modal('score'));
      }
      if (this.dom.top10TabTime) {
        this.dom.top10TabTime.addEventListener('click', () => this.renderTop10Modal('time'));
      }
      if (this.dom.top10TabMoves) {
        this.dom.top10TabMoves.addEventListener('click', () => this.renderTop10Modal('moves'));
      }

      // Global Keyboard Shortcuts
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (this.dom.top10Modal && !this.dom.top10Modal.classList.contains('hidden')) {
            this.closeTop10Modal();
            return;
          }
          closeMusicMenu();
          this.closeUndoSlider({ persist: true });
          this.dom.rulesModal.classList.add('hidden');
          if (this.dom.installModal) this.dom.installModal.classList.add('hidden');
          if (this.dom.statsModal) {
            this.dom.statsModal.classList.add('hidden');
            this.resetResetConfirm();
          }
          if (this.selected) {
            this.selected = null;
            this.render();
          }
          return;
        }

        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

        if (
          !this.dom.rulesModal.classList.contains('hidden') ||
          (this.dom.installModal && !this.dom.installModal.classList.contains('hidden')) ||
          (this.dom.statsModal && !this.dom.statsModal.classList.contains('hidden')) ||
          (this.dom.top10Modal && !this.dom.top10Modal.classList.contains('hidden'))
        ) {
          return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) this.redo();
          else this.undo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          this.redo();
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          const key = e.key.toLowerCase();
          if (key === 'z') {
            e.preventDefault();
            this.undo();
          } else if (key === 'y') {
            e.preventDefault();
            this.redo();
          } else if (key === 'h') {
            e.preventDefault();
            this.showHint();
          } else if (key === 'r') {
            e.preventDefault();
            this.restartGame();
          } else if (key === 'n') {
            e.preventDefault();
            this.newGame(null);
          } else if (e.code === 'Space') {
            e.preventDefault();
            this.drawFromStock();
          }
        }
      });

      // Recompute dynamic column spacing on viewport resize
      let resizeRaf = null;
      window.addEventListener('resize', () => {
        if (this.dom.musicMenu && !this.dom.musicMenu.classList.contains('hidden')) {
          this.positionMusicMenu();
        }
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => this.render());
      });

      // Auto-save active match & pause/resume clock and music when switching apps/tabs or closing
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            this.stopTimer();
            this.saveActiveGame();
            this.music.pause();
          } else {
            if (this.timerStarted && !this.hasWon && !this.autoCompleting && !this.timerInterval) {
              this.timerInterval = setInterval(() => {
                this.elapsedSeconds += 1;
                this.updateHUD();
              }, 1000);
            }
            this.music.resume();
          }
        });
      }
      window.addEventListener('pagehide', () => {
        this.stopTimer();
        this.saveActiveGame();
        this.music.pause();
      });
    }

    setupPWAInstall() {
      const btn = this.dom.btnInstall;
      if (!btn) return;

      const isStandalone =
        (typeof window.matchMedia === 'function' &&
          window.matchMedia('(display-mode: standalone)').matches) ||
        (typeof navigator !== 'undefined' && navigator.standalone === true);

      if (isStandalone) return;

      const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
      const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
      const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
      const isIOS = /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);

      if (isIOS) {
        btn.classList.remove('hidden');
      }

      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredInstallPrompt = e;
        btn.classList.remove('hidden');
      });

      window.addEventListener('appinstalled', () => {
        this.deferredInstallPrompt = null;
        btn.classList.add('hidden');
        this.showToast('Aplicativo instalado com sucesso!');
      });

      btn.addEventListener('click', async () => {
        if (this.deferredInstallPrompt) {
          this.deferredInstallPrompt.prompt();
          try {
            const choice = await this.deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              btn.classList.add('hidden');
            }
          } catch (_) {
            // Ignore prompt errors
          }
          this.deferredInstallPrompt = null;
        } else if (this.dom.installModal) {
          this.dom.installModal.classList.remove('hidden');
        }
      });
    }
  }

  // Register Service Worker for Android/iOS PWA installability & instant updates
  function registerServiceWorker() {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        const hadController = Boolean(navigator.serviceWorker.controller);
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController || refreshing) return;
          refreshing = true;
          window.location.reload();
        });
        navigator.serviceWorker
          .register('./sw.js', { scope: './', updateViaCache: 'none' })
          .then((reg) => {
            if (reg && typeof reg.update === 'function') {
              reg.update().catch(() => {});
            }
          })
          .catch(() => {});
      });
    }
  }

  // Boot game once DOM is ready
  window.addEventListener('DOMContentLoaded', () => {
    window.__pacienciaGame = new SolitaireGame();
    registerServiceWorker();
  });
})();
