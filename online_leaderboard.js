/**
 * FLAPSTAR - Çevrimiçi Liderlik Tablosu Köprüsü
 * Bulut uç noktası tanımlandığında skorları gönderip çeker;
 * çevrimdışı veya uç nokta boşsa yerel kayıtları korur.
 */

(function () {
    'use strict';

    // İsteğe bağlı ücretsiz bulut JSON / REST uç noktanı buraya yazabilirsin
    const CONFIG = {
        endpointUrl: '', // Örnek: 'https://api.jsonbin.io/v3/b/SENIN_BIN_ID'
        apiKey: '',      // Gerekirse başlık anahtarı
        pollIntervalMs: 15000
    };

    const OnlineLeaderboard = {
        async pushScore(username, bestScore, leagueText) {
            if (!CONFIG.endpointUrl || !username) return;
            try {
                await fetch(CONFIG.endpointUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(CONFIG.apiKey ? { 'X-Master-Key': CONFIG.apiKey } : {})
                    },
                    body: JSON.stringify({
                        game: 'FlapStar',
                        user: username,
                        score: Number(bestScore) || 0,
                        league: leagueText || 'Bronz Lig',
                        updatedAt: Date.now()
                    })
                });
            } catch (_) {
                // Ağ hatasında sessiz kal; yerel skor kaybı olmaz
            }
        },

        async pullScores() {
            if (!CONFIG.endpointUrl) return null;
            try {
                const res = await fetch(CONFIG.endpointUrl, {
                    headers: {
                        ...(CONFIG.apiKey ? { 'X-Master-Key': CONFIG.apiKey } : {})
                    }
                });
                if (!res.ok) return null;
                return await res.json();
            } catch (_) {
                return null;
            }
        },

        renderStatusBanner() {
            const listEl = document.getElementById('leaderboard-list');
            if (!listEl) return;

            const existing = document.getElementById('online-lb-status');
            if (existing) existing.remove();

            const statusDiv = document.createElement('div');
            statusDiv.id = 'online-lb-status';
            statusDiv.style.cssText = [
                'font-size:11px',
                'font-weight:800',
                'padding:7px 10px',
                'border-radius:12px',
                'margin-bottom:8px',
                'text-align:center',
                CONFIG.endpointUrl
                    ? 'background:rgba(16,185,129,0.16);color:#34d399;border:1px solid rgba(52,211,153,0.35);'
                    : 'background:rgba(245,158,11,0.15);color:#fbbf24;border:1px solid rgba(251,191,36,0.35);'
            ].join(';');

            statusDiv.textContent = CONFIG.endpointUrl
                ? '● Çevrimiçi Sunucu Bağlı (Canlı Senkron)'
                : '○ Yerel Mod: Ortak çevrimiçi sunucu henüz bağlı değil';

            listEl.parentElement.insertBefore(statusDiv, listEl);
        }
    };

    function syncCurrentUserScore() {
        const userBadge = document.getElementById('home-user-badge');
        const bestEl = document.getElementById('best-score-text');
        const leagueEl = document.getElementById('home-league-pill');

        const rawUser = userBadge ? userBadge.textContent.replace(/^@/, '').trim() : '';
        const bestScore = bestEl ? Number(bestEl.textContent) || 0 : 0;
        const leagueText = leagueEl ? leagueEl.textContent.trim() : '';

        if (rawUser && rawUser !== 'hesap') {
            OnlineLeaderboard.pushScore(rawUser, bestScore, leagueText);
        }
    }

    window.addEventListener('DOMContentLoaded', () => {
        OnlineLeaderboard.renderStatusBanner();
        syncCurrentUserScore();

        setInterval(() => {
            OnlineLeaderboard.renderStatusBanner();
            syncCurrentUserScore();
            OnlineLeaderboard.pullScores();
        }, CONFIG.pollIntervalMs);
    });
})();
