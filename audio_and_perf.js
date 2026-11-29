/**
 * FLAPSTAR - Sentetik Ses Motoru & Performans Optimizasyonu
 * Diğer dosyaları değiştirmeden çalışır.
 */

(function () {
    'use strict';

    // 1. WEB AUDIO API İLE DOSYASIZ SES EFEKTLERİ
    const SynthAudio = {
        ctx: null,
        muted: false,
        lastPlayMap: {},

        ensureCtx() {
            if (this.muted) return null;
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return null;
            if (!this.ctx) {
                this.ctx = new AudioContext();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        },

        canPlay(key, minGapMs = 65) {
            const now = performance.now();
            const prev = this.lastPlayMap[key] || 0;
            if (now - prev < minGapMs) return false;
            this.lastPlayMap[key] = now;
            return true;
        },

        playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14) {
            const ctx = this.ensureCtx();
            if (!ctx) return;

            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freqStart, now);
            if (freqEnd && freqEnd !== freqStart) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
            }

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration + 0.02);
        },

        sfx: {
            flap() {
                if (!SynthAudio.canPlay('flap', 70)) return;
                SynthAudio.playTone(260, 520, 0.11, 'triangle', 0.14);
            },
            score() {
                if (!SynthAudio.canPlay('score', 80)) return;
                SynthAudio.playTone(587.33, 880, 0.12, 'sine', 0.12);
            },
            coin() {
                if (!SynthAudio.canPlay('coin', 65)) return;
                SynthAudio.playTone(987.77, 1318.51, 0.14, 'sine', 0.13);
            },
            hit() {
                if (!SynthAudio.canPlay('hit', 180)) return;
                SynthAudio.playTone(190, 55, 0.28, 'sawtooth', 0.18);
            },
            buy() {
                if (!SynthAudio.canPlay('buy', 120)) return;
                SynthAudio.playTone(523.25, 1046.5, 0.18, 'triangle', 0.14);
            }
        }
    };

    // Ses anahtarı (toggle-sound) ile senkronize çalışır
    function syncSoundToggle() {
        const toggle = document.getElementById('toggle-sound');
        if (toggle) {
            SynthAudio.muted = !toggle.checked;
            toggle.addEventListener('change', () => {
                SynthAudio.muted = !toggle.checked;
                if (!SynthAudio.muted) {
                    SynthAudio.ensureCtx();
                    SynthAudio.sfx.coin();
                }
            }, { passive: true });
        }
    }

    // FeedbackManager varsa ses çağrılarını Web Audio ile destekle
    function hookFeedbackManager() {
        if (window.FeedbackManager && typeof window.FeedbackManager.play === 'function') {
            const origPlay = window.FeedbackManager.play.bind(window.FeedbackManager);
            window.FeedbackManager.play = function (name) {
                origPlay(name);
                if (SynthAudio.sfx[name]) {
                    SynthAudio.sfx[name]();
                }
            };
        }
    }

    // İlk kullanıcı dokunuşunda AudioContext uyandırma ve zıplama sesi
    function bindInputAudio() {
        const unlock = () => {
            SynthAudio.ensureCtx();
        };
        window.addEventListener('pointerdown', unlock, { passive: true });
        window.addEventListener('keydown', unlock, { passive: true });

        document.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button, input, label, nav, .modal-overlay, .auth-overlay')) return;
            const hud = document.getElementById('hud');
            if (hud && !hud.classList.contains('hidden')) {
                SynthAudio.sfx.flap();
            }
        }, { passive: true });
    }

    // 2. PERFORMANS VE OPTİMİZASYON İYİLEŞTİRMELERİ
    const PerfGuard = {
        init() {
            // Sekme arka plana atıldığında gereksiz CPU/GPU kullanımını azalt
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && SynthAudio.ctx && SynthAudio.ctx.state === 'running') {
                    SynthAudio.ctx.suspend().catch(() => {});
                } else if (!document.hidden && SynthAudio.ctx && SynthAudio.ctx.state === 'suspended' && !SynthAudio.muted) {
                    SynthAudio.ctx.resume().catch(() => {});
                }
            }, { passive: true });

            // localStorage yazma işlemlerini kısa aralıkta birleştirerek (debounce) disk I/O yükünü azalt
            if (window.AccountSystem && typeof window.AccountSystem.saveAll === 'function') {
                const origSave = window.AccountSystem.saveAll.bind(window.AccountSystem);
                let saveTimer = null;
                window.AccountSystem.saveAll = function () {
                    if (saveTimer) clearTimeout(saveTimer);
                    saveTimer = setTimeout(() => {
                        saveTimer = null;
                        origSave();
                    }, 120);
                };
                window.addEventListener('beforeunload', () => {
                    if (saveTimer) {
                        clearTimeout(saveTimer);
                        origSave();
                    }
                });
            }

            // Düşük bellekli cihazlarda ağır blur efektlerini sadeleştirerek FPS koru
            const mem = navigator.deviceMemory;
            const cores = navigator.hardwareConcurrency;
            if ((mem && mem <= 4) || (cores && cores <= 2)) {
                const style = document.createElement('style');
                style.id = 'flapstar-lowspec-perf';
                style.textContent = `
                    .ios-tab-bar, .auth-card, .glass-pill, #tab-rank, #tab-skins, #tab-settings, .modal-overlay {
                        backdrop-filter: none !important;
                        -webkit-backdrop-filter: none !important;
                    }
                    .orbit-ring.outer {
                        animation-duration: 30s !important;
                    }
                `;
                document.head.appendChild(style);
            }
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        syncSoundToggle();
        hookFeedbackManager();
        bindInputAudio();
        PerfGuard.init();
    });
})();
