/**
 * FLAPSTAR - Keskin Görüntü (HiDPI), Akıcı FPS ve Net Ses Motoru
 * Mevcut dosyaları silmeden veya bozmadan üst katman olarak çalışır.
 */

(function () {
    'use strict';

    // 1. KESİN ÇALIŞAN WEB AUDIO SES MOTORU
    const SoundEngine = {
        ctx: null,
        enabled: true,
        lastTime: {},

        getCtx() {
            const toggle = document.getElementById('toggle-sound');
            this.enabled = toggle ? toggle.checked : true;
            if (!this.enabled) return null;

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;

            if (!this.ctx) {
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        },

        throttle(key, minMs = 60) {
            const now = performance.now();
            const prev = this.lastTime[key] || 0;
            if (now - prev < minMs) return false;
            this.lastTime[key] = now;
            return true;
        },

        tone(startFreq, endFreq, dur, wave = 'triangle', vol = 0.16) {
            const ctx = this.getCtx();
            if (!ctx) return;

            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = wave;
            osc.frequency.setValueAtTime(startFreq, t);
            if (endFreq && endFreq !== startFreq) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
            }

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(vol, t + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(t);
            osc.stop(t + dur + 0.02);
        },

        play(type) {
            if (!this.enabled) return;
            switch (type) {
                case 'flap':
                    if (!this.throttle('flap', 65)) return;
                    this.tone(290, 580, 0.09, 'triangle', 0.16);
                    break;
                case 'score':
                    if (!this.throttle('score', 75)) return;
                    this.tone(620, 920, 0.11, 'sine', 0.14);
                    break;
                case 'coin':
                    if (!this.throttle('coin', 60)) return;
                    this.tone(1046.5, 1396.9, 0.13, 'sine', 0.15);
                    break;
                case 'hit':
                    if (!this.throttle('hit', 180)) return;
                    this.tone(180, 48, 0.26, 'sawtooth', 0.2);
                    break;
                case 'buy':
                    if (!this.throttle('buy', 110)) return;
                    this.tone(523.25, 1046.5, 0.17, 'triangle', 0.15);
                    break;
                default:
                    break;
            }
        }
    };

    function installAudioHooks() {
        const unlock = () => {
            SoundEngine.getCtx();
        };
        window.addEventListener('pointerdown', unlock, { passive: true });
        window.addEventListener('touchstart', unlock, { passive: true });
        window.addEventListener('keydown', unlock, { passive: true });

        // Oyun içi buton ve zıplama aksiyonlarına doğrudan ses bağla
        document.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button')) {
                SoundEngine.play('buy');
                return;
            }
            if (e.target.closest('input, label, nav, .modal-overlay, .auth-overlay')) return;
            const hud = document.getElementById('hud');
            if (hud && !hud.classList.contains('hidden')) {
                SoundEngine.play('flap');
            }
        }, { passive: true });

        // Skor veya yıldız sayacı değiştiğinde ses çal (main.js'e dokunmadan)
        const scoreEl = document.getElementById('score-display');
        const coinsEl = document.getElementById('hud-coins');
        let lastScore = scoreEl ? scoreEl.textContent : '0';
        let lastCoins = coinsEl ? coinsEl.textContent : '0';

        if (scoreEl && window.MutationObserver) {
            new MutationObserver(() => {
                const cur = scoreEl.textContent;
                if (cur !== lastScore && Number(cur) > Number(lastScore)) {
                    SoundEngine.play('score');
                }
                lastScore = cur;
            }).observe(scoreEl, { childList: true, characterData: true, subtree: true });
        }

        if (coinsEl && window.MutationObserver) {
            new MutationObserver(() => {
                const cur = coinsEl.textContent;
                if (cur !== lastCoins && Number(cur) > Number(lastCoins)) {
                    SoundEngine.play('coin');
                }
                lastCoins = cur;
            }).observe(coinsEl, { childList: true, characterData: true, subtree: true });
        }

        // Game Over ekranı açıldığında çarpışma sesi
        const goModal = document.getElementById('gameover-modal');
        if (goModal && window.MutationObserver) {
            new MutationObserver(() => {
                if (!goModal.classList.contains('hidden')) {
                    SoundEngine.play('hit');
                }
            }).observe(goModal, { attributes: true, attributeFilter: ['class'] });
        }
    }

    // 2. KESKİN GÖRÜNTÜ (HiDPI) VE AKICI RENDER OPTİMİZASYONU
    function enhanceCanvasSharpnessAndPerf() {
        const canvas = document.getElementById('gameCanvas');
        const viewport = document.getElementById('phone-viewport');
        if (!canvas || !viewport) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Yüksek piksel yoğunluklu ekranlarda keskinlik (maksimum 2x ile düşük sistemleri koru)
        const applyHiDPI = () => {
            const rect = viewport.getBoundingClientRect();
            const w = Math.max(260, Math.round(rect.width || window.innerWidth));
            const h = Math.max(400, Math.round(rect.height || window.innerHeight));
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
            }
        };

        applyHiDPI();
        window.addEventListener('resize', () => {
            requestAnimationFrame(applyHiDPI);
        }, { passive: true });

        // Ağır blur efektlerini azaltarak kare hızını (FPS) yükselt
        const perfStyle = document.createElement('style');
        perfStyle.id = 'flapstar-smooth-ui';
        perfStyle.textContent = `
            #phone-viewport, #gameCanvas {
                transform: translateZ(0);
                will-change: transform;
            }
            .ios-tab-bar, .auth-card, .glass-pill, #tab-rank, #tab-skins, #tab-settings, .modal-overlay {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
            }
            .glass-pill {
                background: rgba(15, 23, 42, 0.92) !important;
            }
            .ios-tab-bar {
                background: rgba(15, 23, 42, 0.95) !important;
            }
            #tab-rank, #tab-skins, #tab-settings {
                background: rgba(8, 13, 24, 0.97) !important;
            }
        `;
        document.head.appendChild(perfStyle);
    }

    window.addEventListener('DOMContentLoaded', () => {
        installAudioHooks();
        enhanceCanvasSharpnessAndPerf();
    });
})();
