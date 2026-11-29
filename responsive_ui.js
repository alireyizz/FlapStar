/**
 * FLAPSTAR - Otomatik Ekran Uyumlayıcı (Responsive UI Engine)
 * Her ekran genişliği, yüksekliği ve en-boy oranına göre UI boyutlarını otomatik ayarlar.
 */

(function () {
    const CONFIG = {
        baseWidth: 390,
        baseHeight: 844,
        minScale: 0.72,
        maxScale: 1.25
    };

    function applyAdaptiveUI() {
        const viewport = document.getElementById('phone-viewport');
        if (!viewport) return;

        const rect = viewport.getBoundingClientRect();
        const w = Math.max(280, rect.width || window.innerWidth);
        const h = Math.max(420, rect.height || window.innerHeight);
        const ratio = w / h;

        // Ekran oranına göre ölçek hesapla
        const widthRatio = w / CONFIG.baseWidth;
        const heightRatio = h / CONFIG.baseHeight;
        let rawScale = Math.min(widthRatio, heightRatio);

        // Çok geniş veya çok dar ekranlarda dengeleme
        if (ratio > 0.62) {
            rawScale *= 0.94;
        } else if (ratio < 0.44) {
            rawScale *= 1.03;
        }

        const uiScale = Math.max(CONFIG.minScale, Math.min(CONFIG.maxScale, rawScale));

        // CSS değişkenlerini güncelle
        const root = document.documentElement;
        root.style.setProperty('--ui-scale', uiScale.toFixed(3));
        root.style.setProperty('--vp-width', `${Math.round(w)}px`);
        root.style.setProperty('--vp-height', `${Math.round(h)}px`);

        // Ekran tipi sınıfları (kısa ekran / geniş ekran / standart)
        viewport.classList.remove('ui-short-screen', 'ui-wide-screen', 'ui-compact-screen');
        if (h < 660) {
            viewport.classList.add('ui-short-screen');
        }
        if (w < 360) {
            viewport.classList.add('ui-compact-screen');
        }
        if (ratio > 0.6) {
            viewport.classList.add('ui-wide-screen');
        }

        // Kritik UI elemanlarını mevcut ekran boyutuna göre ince ayarlı ölçekle
        const titleEl = viewport.querySelector('.game-title');
        if (titleEl) {
            titleEl.style.fontSize = `${Math.round(48 * uiScale)}px`;
        }

        const scoreEl = document.getElementById('score-display');
        if (scoreEl) {
            scoreEl.style.fontSize = `${Math.round(48 * uiScale)}px`;
        }

        const avatarEl = document.getElementById('selected-skin-ring');
        if (avatarEl) {
            const avatarSize = Math.round(98 * uiScale);
            avatarEl.style.width = `${avatarSize}px`;
            avatarEl.style.height = `${avatarSize}px`;
        }

        const outerRing = viewport.querySelector('.orbit-ring.outer');
        const innerRing = viewport.querySelector('.orbit-ring.inner');
        if (outerRing && innerRing) {
            const avatarSize = Math.round(98 * uiScale);
            outerRing.style.width = `${Math.round(avatarSize * 1.5)}px`;
            outerRing.style.height = `${Math.round(avatarSize * 1.5)}px`;
            innerRing.style.width = `${Math.round(avatarSize * 1.24)}px`;
            innerRing.style.height = `${Math.round(avatarSize * 1.24)}px`;
        }

        const playBtn = document.getElementById('play-btn');
        if (playBtn) {
            playBtn.style.fontSize = `${Math.max(15, Math.round(18 * uiScale))}px`;
            playBtn.style.padding = `${Math.max(12, Math.round(16 * uiScale))}px ${Math.max(16, Math.round(22 * uiScale))}px`;
        }
    }

    let rafId = null;
    function scheduleAdaptiveUI() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(applyAdaptiveUI);
    }

    window.addEventListener('DOMContentLoaded', applyAdaptiveUI);
    window.addEventListener('resize', scheduleAdaptiveUI);
    window.addEventListener('orientationchange', () => {
        setTimeout(applyAdaptiveUI, 120);
    });

    // İlk yüklemede hemen çalıştır
    applyAdaptiveUI();
})();
