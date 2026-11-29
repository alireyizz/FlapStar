/**
 * FLAPSTAR - Spider Edition (Tam Sürüm)
 * - Günlük & Haftalık Görevler
 * - Gündüz başlangıç + Her 30 puanda Gündüz / Gece döngüsü
 * - Ritim / Hız Dalgası (Rush) + Near Miss (Yakın Geçiş) bonusu
 * - 5 Spider-Man versiyonu + Her birine özel gerçek pasif yetenek
 * - Detaylı Liderlik Tablosu + Profil İstatistik Kartı
 */

const LEAGUES = [
    { id: 'bronze', name: 'Bronz Lig', icon: '🥉', minScore: 0, maxScore: 10, css: 'bronze' },
    { id: 'silver', name: 'Gümüş Lig', icon: '🥈', minScore: 10, maxScore: 25, css: 'silver' },
    { id: 'gold', name: 'Altın Lig', icon: '🥇', minScore: 25, maxScore: 50, css: 'gold' },
    { id: 'diamond', name: 'Elmas Lig', icon: '💎', minScore: 50, maxScore: 100, css: 'diamond' },
    { id: 'legend', name: 'Efsanevi Lig', icon: '👑', minScore: 100, maxScore: null, css: 'legend' }
];

function getLeagueByScore(bestScore) {
    for (let i = LEAGUES.length - 1; i >= 0; i--) {
        if (bestScore >= LEAGUES[i].minScore) {
            return { league: LEAGUES[i], nextLeague: LEAGUES[i + 1] || null };
        }
    }
    return { league: LEAGUES[0], nextLeague: LEAGUES[1] };
}

// SADECE 5 SPIDER-MAN VERSİYONU
const SPIDER_SKINS = [
    {
        id: 'spider_classic',
        name: 'Klasik Örümcek',
        shortCode: 'SP1',
        image: 'skin_photo_files/spider_classic.png',
        price: 0,
        fallbackColor: '#dc2626',
        trailColor: '#ef4444',
        perkLabel: 'Güçlendirme süreleri +25% uzar',
        perkType: 'duration_boost',
        perkValue: 1.25
    },
    {
        id: 'spider_noir',
        name: 'Örümcek Noir',
        shortCode: 'NR',
        image: 'skin_photo_files/spider_noir.png',
        price: 50,
        fallbackColor: '#334155',
        trailColor: '#cbd5e1',
        perkLabel: 'Kombo penceresi genişler, +1 ekstra kombo puanı',
        perkType: 'combo_master',
        perkValue: 1
    },
    {
        id: 'spider_2099',
        name: 'Örümcek 2099',
        shortCode: '2099',
        image: 'skin_photo_files/spider_2099.png',
        price: 90,
        fallbackColor: '#1d4ed8',
        trailColor: '#38bdf8',
        perkLabel: 'Hız Dalgası (Rush) sırasında +2 ekstra puan',
        perkType: 'rush_boost',
        perkValue: 2
    },
    {
        id: 'spider_iron',
        name: 'Demir Örümcek',
        shortCode: 'IRN',
        image: 'skin_photo_files/spider_iron.png',
        price: 150,
        fallbackColor: '#b91c1c',
        trailColor: '#fbbf24',
        perkLabel: 'Her oyuna 1 hazır Kalkan ile başlar',
        perkType: 'start_shield',
        perkValue: 1
    },
    {
        id: 'spider_miles',
        name: 'Miles Morales',
        shortCode: 'MM',
        image: 'skin_photo_files/spider_miles.png',
        price: 220,
        fallbackColor: '#0f172a',
        trailColor: '#e879f9',
        perkLabel: 'Yıldız ve bonuslardan +30% ekstra Yıldız',
        perkType: 'coin_boost',
        perkValue: 1.3
    }
];

const QUEST_TEMPLATES = {
    daily: [
        { id: 'd_score_20', title: 'Tek oyunda 20 skor yap', metric: 'bestRunScore', target: 20, reward: 25 },
        { id: 'd_near_5', title: '5 Yakın Geçiş (Near Miss) yap', metric: 'nearMiss', target: 5, reward: 20 },
        { id: 'd_stars_25', title: '25 Yıldız topla', metric: 'starsCollected', target: 25, reward: 20 }
    ],
    weekly: [
        { id: 'w_games_10', title: '10 oyun tamamla', metric: 'gamesPlayed', target: 10, reward: 60 },
        { id: 'w_score_120', title: 'Toplam 120 skor kazan', metric: 'totalScoreEarned', target: 120, reward: 80 },
        { id: 'w_rush_6', title: '6 kez Hız Dalgası (Rush) tetikle', metric: 'rushTriggered', target: 6, reward: 70 }
    ]
};

function getDayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function getWeekKey() {
    const d = new Date();
    const firstJan = new Date(d.getFullYear(), 0, 1);
    const days = Math.floor((d - firstJan) / 86400000);
    const week = Math.ceil((days + firstJan.getDay() + 1) / 7);
    return `${d.getFullYear()}-W${week}`;
}

const STORAGE_ACCOUNTS = 'flapstar_spider_accounts_v1';
const STORAGE_ACTIVE = 'flapstar_spider_active_v1';

const AccountSystem = {
    accounts: {},
    activeUsername: '',
    settings: { sound: true, vibrate: true },

    loadAll() {
        try {
            this.accounts = JSON.parse(localStorage.getItem(STORAGE_ACCOUNTS) || '{}');
            this.activeUsername = localStorage.getItem(STORAGE_ACTIVE) || '';
        } catch (e) {
            this.accounts = {};
            this.activeUsername = '';
        }
    },

    saveAll() {
        try {
            localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(this.accounts));
            if (this.activeUsername) localStorage.setItem(STORAGE_ACTIVE, this.activeUsername);
            else localStorage.removeItem(STORAGE_ACTIVE);
        } catch (e) {}
    },

    ensureQuestCycle(acc) {
        const dayKey = getDayKey();
        const weekKey = getWeekKey();

        if (!acc.quests) acc.quests = {};
        if (acc.quests.dayKey !== dayKey) {
            acc.quests.dayKey = dayKey;
            acc.quests.dailyProgress = { bestRunScore: 0, nearMiss: 0, starsCollected: 0 };
            acc.quests.dailyClaimed = [];
        }
        if (acc.quests.weekKey !== weekKey) {
            acc.quests.weekKey = weekKey;
            acc.quests.weeklyProgress = { gamesPlayed: 0, totalScoreEarned: 0, rushTriggered: 0 };
            acc.quests.weeklyClaimed = [];
        }
        if (!acc.stats) {
            acc.stats = {
                gamesPlayed: 0,
                totalScore: 0,
                totalStars: 0,
                totalNearMiss: 0,
                bestCombo: 0
            };
        }
    },

    getCurrent() {
        if (!this.activeUsername || !this.accounts[this.activeUsername]) return null;
        const acc = this.accounts[this.activeUsername];
        this.ensureQuestCycle(acc);
        return acc;
    },

    register(username, password) {
        const clean = username.trim().toLowerCase();
        if (this.accounts[clean]) return { error: 'Bu hesap adı zaten kayıtlı.' };
        this.accounts[clean] = {
            username: clean,
            password,
            bestScore: 0,
            coins: 60,
            selectedSkin: 'spider_classic',
            unlockedSkins: ['spider_classic'],
            stats: { gamesPlayed: 0, totalScore: 0, totalStars: 0, totalNearMiss: 0, bestCombo: 0 },
            quests: {
                dayKey: getDayKey(),
                weekKey: getWeekKey(),
                dailyProgress: { bestRunScore: 0, nearMiss: 0, starsCollected: 0 },
                dailyClaimed: [],
                weeklyProgress: { gamesPlayed: 0, totalScoreEarned: 0, rushTriggered: 0 },
                weeklyClaimed: []
            }
        };
        this.activeUsername = clean;
        this.saveAll();
        return { user: this.accounts[clean] };
    },

    login(username, password) {
        const clean = username.trim().toLowerCase();
        const user = this.accounts[clean];
        if (!user || user.password !== password) return { error: 'Hesap adı veya şifre hatalı.' };
        this.ensureQuestCycle(user);
        this.activeUsername = clean;
        this.saveAll();
        return { user };
    },

    logout() {
        this.activeUsername = '';
        this.saveAll();
    },

    getLeaderboard() {
        return Object.values(this.accounts)
            .sort((a, b) => (b.bestScore || 0) - (a.bestScore || 0));
    }
};

const FeedbackManager = {
    sounds: {},
    init() {
        const files = {
            flap: 'audio_files/flap.mp3',
            score: 'audio_files/score.mp3',
            coin: 'audio_files/coin.mp3',
            hit: 'audio_files/hit.mp3',
            buy: 'audio_files/buy.mp3'
        };
        for (const [k, src] of Object.entries(files)) {
            const audio = new Audio();
            audio.src = src;
            audio.preload = 'auto';
            this.sounds[k] = audio;
        }
    },
    play(name) {
        if (!AccountSystem.settings.sound) return;
        const snd = this.sounds[name] || this.sounds.score;
        if (snd && snd.readyState >= 2) {
            snd.currentTime = 0;
            snd.play().catch(() => {});
        }
    },
    vibrate(ms) {
        if (AccountSystem.settings.vibrate && navigator.vibrate) navigator.vibrate(ms);
    }
};

const LoadedImages = {};
function preloadSkinImages() {
    SPIDER_SKINS.forEach(skin => {
        const img = new Image();
        img.src = skin.image;
        img.onload = () => {
            LoadedImages[skin.id] = img;
            updateHomeUI();
            updateProfileCard();
        };
    });
}

function applyAvatarElement(el, skin, sizeClass = '') {
    el.className = `${sizeClass}`.trim();
    if (LoadedImages[skin.id]) {
        el.style.backgroundImage = `url('${skin.image}')`;
        el.style.backgroundColor = 'transparent';
        el.textContent = '';
    } else {
        el.style.backgroundImage = 'none';
        el.style.backgroundColor = skin.fallbackColor;
        el.textContent = skin.shortCode;
    }
}

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const viewport = document.getElementById('phone-viewport');

const ui = {
    authScreen: document.getElementById('auth-screen'),
    authForm: document.getElementById('auth-form'),
    authUsername: document.getElementById('auth-username'),
    authPassword: document.getElementById('auth-password'),
    authError: document.getElementById('auth-error'),
    authSubtitle: document.getElementById('auth-subtitle'),
    modeLoginBtn: document.getElementById('mode-login-btn'),
    modeRegisterBtn: document.getElementById('mode-register-btn'),
    hud: document.getElementById('hud'),
    scoreDisplay: document.getElementById('score-display'),
    hudCoins: document.getElementById('hud-coins'),
    comboBadge: document.getElementById('combo-badge'),
    rushBadge: document.getElementById('rush-badge'),
    phaseBadge: document.getElementById('phase-badge'),
    activePowerups: document.getElementById('active-powerups'),
    tabBar: document.getElementById('bottom-tab-bar'),
    tabIndicator: document.getElementById('tab-indicator'),
    bestScoreText: document.getElementById('best-score-text'),
    totalCoinsText: document.getElementById('total-coins-text'),
    homeUserBadge: document.getElementById('home-user-badge'),
    homeLeaguePill: document.getElementById('home-league-pill'),
    selectedSkinRing: document.getElementById('selected-skin-ring'),
    selectedSkinName: document.getElementById('selected-skin-name'),
    selectedSkinPerk: document.getElementById('selected-skin-perk'),
    subtabLbBtn: document.getElementById('subtab-lb-btn'),
    subtabQuestsBtn: document.getElementById('subtab-quests-btn'),
    rankLbPanel: document.getElementById('rank-lb-panel'),
    rankQuestsPanel: document.getElementById('rank-quests-panel'),
    rankLeagueTitle: document.getElementById('rank-league-title'),
    rankBestVal: document.getElementById('rank-best-val'),
    leagueBarFill: document.getElementById('league-bar-fill'),
    leagueNextText: document.getElementById('league-next-text'),
    leaderboardList: document.getElementById('leaderboard-list'),
    lbCountBadge: document.getElementById('lb-count-badge'),
    questsContainer: document.getElementById('quests-container'),
    collectionCount: document.getElementById('collection-count'),
    shopCoinsText: document.getElementById('shop-coins-text'),
    skinsGrid: document.getElementById('skins-grid'),
    profileAvatar: document.getElementById('profile-avatar'),
    profileUsername: document.getElementById('profile-username'),
    profileLeagueTag: document.getElementById('profile-league-tag'),
    profileStatsGrid: document.getElementById('profile-stats-grid'),
    pauseModal: document.getElementById('pause-modal'),
    pauseScore: document.getElementById('pause-score'),
    gameoverModal: document.getElementById('gameover-modal'),
    newRecordTag: document.getElementById('new-record-tag'),
    finalScore: document.getElementById('final-score'),
    finalBest: document.getElementById('final-best'),
    finalNearmiss: document.getElementById('final-nearmiss'),
    finalCombo: document.getElementById('final-combo'),
    earnedCoins: document.getElementById('earned-coins'),
    toastBanner: document.getElementById('toast-banner'),
    toastText: document.getElementById('toast-text')
};

let authMode = 'login';
let gameState = 'MENU';
let width = 0, height = 0;

// Oyun içi değişkenler
let score = 0;
let sessionCoins = 0;
let comboStreak = 0;
let bestRunCombo = 0;
let nearMissCount = 0;
let rushCountInRun = 0;
let rushTimer = 0;
let dayNightProgress = 0; // 0 = Gündüz, 1 = Gece (her 30 puanda geçiş)
let shakeTime = 0;
let lastTime = 0;
let pipeSpawnTimer = 0;

let powerupsState = { shield: false, magnet: 0, double: 0 };

const GRAVITY = 0.45;
const FLAP_FORCE = -7.8;
const BASE_PIPE_SPEED = 3.2;
const PIPE_WIDTH = 66;
const PIPE_GAP = 154;

const player = { x: 0, y: 0, radius: 21, vy: 0, rotation: 0 };

let pipes = [];
let stars = [];
let powerupItems = [];
let particles = [];
let floatingTexts = [];
let bgClouds = [];

function showToast(msg) {
    ui.toastText.textContent = msg;
    ui.toastBanner.classList.remove('hidden');
    setTimeout(() => ui.toastBanner.classList.add('hidden'), 2100);
}

function showAuthError(msg) {
    ui.authError.textContent = msg;
    ui.authError.classList.remove('hidden');
}

function resizeCanvas() {
    const rect = viewport.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width;
    canvas.height = height;
}

function initClouds() {
    bgClouds = [];
    for (let i = 0; i < 5; i++) {
        bgClouds.push({
            x: Math.random() * width,
            y: 50 + Math.random() * (height * 0.4),
            r: 22 + Math.random() * 24,
            speed: 0.25 + Math.random() * 0.3
        });
    }
}

function getActiveSkin() {
    const acc = AccountSystem.getCurrent();
    const id = acc ? acc.selectedSkin : 'spider_classic';
    return SPIDER_SKINS.find(s => s.id === id) || SPIDER_SKINS[0];
}

function updateHomeUI() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    const skin = getActiveSkin();
    const { league } = getLeagueByScore(acc.bestScore);

    ui.bestScoreText.textContent = acc.bestScore;
    ui.totalCoinsText.textContent = acc.coins;
    ui.homeUserBadge.textContent = `@${acc.username}`;
    ui.homeLeaguePill.textContent = `${league.icon} ${league.name.toUpperCase()}`;
    ui.homeLeaguePill.className = `league-pill ${league.css}`;
    ui.selectedSkinName.textContent = skin.name;
    ui.selectedSkinPerk.textContent = skin.perkLabel;

    applyAvatarElement(ui.selectedSkinRing, skin, 'skin-hero-avatar');
}

function renderRankAndLeaderboard() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    const { league, nextLeague } = getLeagueByScore(acc.bestScore);
    ui.rankLeagueTitle.textContent = `${league.icon} ${league.name}`;
    ui.rankBestVal.textContent = acc.bestScore;

    if (nextLeague) {
        const span = nextLeague.minScore - league.minScore;
        const progress = Math.max(0, acc.bestScore - league.minScore);
        const pct = Math.min(100, Math.floor((progress / span) * 100));
        const left = Math.max(0, nextLeague.minScore - acc.bestScore);
        ui.leagueBarFill.style.width = `${pct}%`;
        ui.leagueNextText.textContent = `${nextLeague.name} için ${left} skor daha`;
    } else {
        ui.leagueBarFill.style.width = '100%';
        ui.leagueNextText.textContent = 'En yüksek ligdesin!';
    }

    const sorted = AccountSystem.getLeaderboard();
    ui.lbCountBadge.textContent = `${sorted.length} Hesap`;
    ui.leaderboardList.innerHTML = '';

    sorted.forEach((row, idx) => {
        const rowLeague = getLeagueByScore(row.bestScore || 0).league;
        const rowSkin = SPIDER_SKINS.find(s => s.id === row.selectedSkin) || SPIDER_SKINS[0];
        const isMe = row.username === acc.username;
        const st = row.stats || {};

        const el = document.createElement('div');
        el.className = `lb-row ${isMe ? 'me' : ''}`;

        const left = document.createElement('div');
        left.className = 'lb-left';

        const pos = document.createElement('span');
        pos.className = 'lb-pos';
        pos.textContent = `#${idx + 1}`;

        const av = document.createElement('div');
        applyAvatarElement(av, rowSkin, 'lb-mini-avatar');

        const info = document.createElement('div');
        info.innerHTML = `
            <div class="lb-name">@${row.username} ${isMe ? '(Sen)' : ''}</div>
            <div class="lb-meta-sub">${rowLeague.icon} ${rowLeague.name} • ${rowSkin.name} • ${st.gamesPlayed || 0} Oyun</div>
        `;

        left.appendChild(pos);
        left.appendChild(av);
        left.appendChild(info);

        const scoreEl = document.createElement('span');
        scoreEl.className = 'lb-score';
        scoreEl.textContent = row.bestScore || 0;

        el.appendChild(left);
        el.appendChild(scoreEl);
        ui.leaderboardList.appendChild(el);
    });
}

function renderQuests() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    ui.questsContainer.innerHTML = '';

    const buildGroup = (label, list, progressObj, claimedArr, isDaily) => {
        const title = document.createElement('div');
        title.className = 'quest-group-title';
        title.textContent = label;
        ui.questsContainer.appendChild(title);

        list.forEach(q => {
            const current = progressObj[q.metric] || 0;
            const pct = Math.min(100, Math.floor((current / q.target) * 100));
            const isClaimed = claimedArr.includes(q.id);
            const canClaim = current >= q.target && !isClaimed;

            const card = document.createElement('div');
            card.className = 'quest-card';

            const top = document.createElement('div');
            top.className = 'quest-top';
            top.innerHTML = `<span class="quest-title">${q.title}</span><span class="quest-reward">+${q.reward} ★</span>`;

            const barRow = document.createElement('div');
            barRow.className = 'quest-bar-row';
            barRow.innerHTML = `
                <div class="quest-bar-bg"><div class="quest-bar-fill" style="width:${pct}%"></div></div>
                <span class="quest-count-txt">${Math.min(current, q.target)}/${q.target}</span>
            `;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `quest-claim-btn ${isClaimed ? 'claimed' : ''}`;
            if (isClaimed) {
                btn.textContent = 'ALINDI';
            } else if (canClaim) {
                btn.textContent = `ÖDÜLÜ AL (+${q.reward} ★)`;
                btn.addEventListener('click', () => {
                    claimedArr.push(q.id);
                    acc.coins += q.reward;
                    AccountSystem.saveAll();
                    FeedbackManager.play('buy');
                    showToast(`+${q.reward} Yıldız kazanıldı!`);
                    updateHomeUI();
                    renderQuests();
                });
            } else {
                btn.textContent = 'DEVAM EDİYOR';
                btn.disabled = true;
                btn.style.opacity = '0.55';
                btn.style.cursor = 'default';
            }

            barRow.appendChild(btn);
            card.appendChild(top);
            card.appendChild(barRow);
            ui.questsContainer.appendChild(card);
        });
    };

    buildGroup('GÜNLÜK GÖREVLER', QUEST_TEMPLATES.daily, acc.quests.dailyProgress, acc.quests.dailyClaimed, true);
    buildGroup('HAFTALIK GÖREVLER', QUEST_TEMPLATES.weekly, acc.quests.weeklyProgress, acc.quests.weeklyClaimed, false);
}

function renderSkinsShop() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    ui.shopCoinsText.textContent = acc.coins;
    ui.collectionCount.textContent = `${acc.unlockedSkins.length} / ${SPIDER_SKINS.length} Açıldı`;
    ui.skinsGrid.innerHTML = '';

    SPIDER_SKINS.forEach(skin => {
        const isUnlocked = acc.unlockedSkins.includes(skin.id);
        const isSelected = acc.selectedSkin === skin.id;

        const card = document.createElement('div');
        card.className = `skin-card ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`;

        const avatar = document.createElement('div');
        applyAvatarElement(avatar, skin, 'skin-avatar');

        const name = document.createElement('div');
        name.className = 'skin-name';
        name.textContent = skin.name;

        const perk = document.createElement('div');
        perk.className = 'skin-perk';
        perk.textContent = skin.perkLabel;

        const status = document.createElement('div');
        status.className = 'skin-status';
        if (isSelected) status.textContent = 'SEÇİLİ';
        else if (isUnlocked) status.textContent = 'SEÇ';
        else status.textContent = `${skin.price} ★`;

        card.appendChild(avatar);
        card.appendChild(name);
        card.appendChild(perk);
        card.appendChild(status);

        card.addEventListener('click', () => {
            if (isUnlocked) {
                acc.selectedSkin = skin.id;
                AccountSystem.saveAll();
                FeedbackManager.play('score');
                renderSkinsShop();
                updateHomeUI();
            } else if (acc.coins >= skin.price) {
                acc.coins -= skin.price;
                acc.unlockedSkins.push(skin.id);
                acc.selectedSkin = skin.id;
                AccountSystem.saveAll();
                FeedbackManager.play('buy');
                showToast(`${skin.name} açıldı!`);
                renderSkinsShop();
                updateHomeUI();
            } else {
                showToast('Yetersiz Yıldız!');
            }
        });

        ui.skinsGrid.appendChild(card);
    });
}

function updateProfileCard() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    const skin = getActiveSkin();
    const { league } = getLeagueByScore(acc.bestScore);
    const st = acc.stats || {};

    applyAvatarElement(ui.profileAvatar, skin, 'profile-avatar');
    ui.profileUsername.textContent = `@${acc.username}`;
    ui.profileLeagueTag.textContent = `${league.icon} ${league.name} • Rekor: ${acc.bestScore}`;

    ui.profileStatsGrid.innerHTML = `
        <div class="p-stat-box"><span class="p-stat-label">TOPLAM OYUN</span><span class="p-stat-val">${st.gamesPlayed || 0}</span></div>
        <div class="p-stat-box"><span class="p-stat-label">TOPLAM SKOR</span><span class="p-stat-val">${st.totalScore || 0}</span></div>
        <div class="p-stat-box"><span class="p-stat-label">YAKIN GEÇİŞ</span><span class="p-stat-val">${st.totalNearMiss || 0}</span></div>
        <div class="p-stat-box"><span class="p-stat-label">EN İYİ KOMBO</span><span class="p-stat-val">${st.bestCombo || 0}x</span></div>
    `;
}

function switchTab(targetId, index = 0) {
    document.querySelectorAll('.tab-screen').forEach(screen => {
        screen.classList.toggle('hidden', screen.id !== targetId);
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.target === targetId);
    });
    ui.tabIndicator.style.transform = `translateX(${index * 100}%)`;

    if (targetId === 'tab-rank') {
        renderRankAndLeaderboard();
        renderQuests();
    }
    if (targetId === 'tab-skins') renderSkinsShop();
    if (targetId === 'tab-settings') updateProfileCard();
    if (targetId === 'tab-play') updateHomeUI();
}

function startGame() {
    const acc = AccountSystem.getCurrent();
    if (!acc) return;

    const skin = getActiveSkin();

    gameState = 'PLAYING';
    score = 0;
    sessionCoins = 0;
    comboStreak = 0;
    bestRunCombo = 0;
    nearMissCount = 0;
    rushCountInRun = 0;
    rushTimer = 0;
    dayNightProgress = 0; // Oyun her zaman GÜNDÜZ başlar
    pipeSpawnTimer = 0;

    pipes = [];
    stars = [];
    powerupItems = [];
    particles = [];
    floatingTexts = [];

    powerupsState = {
        shield: skin.perkType === 'start_shield',
        magnet: 0,
        double: 0
    };

    player.x = width * 0.28;
    player.y = height * 0.42;
    player.vy = 0;
    player.rotation = 0;

    ui.scoreDisplay.textContent = '0';
    ui.hudCoins.textContent = acc.coins;
    ui.comboBadge.classList.add('hidden');
    ui.rushBadge.classList.add('hidden');
    ui.phaseBadge.textContent = '☀️ GÜNDÜZ';
    updatePowerupsHUD();

    document.querySelectorAll('.tab-screen').forEach(s => s.classList.add('hidden'));
    ui.tabBar.classList.add('hidden');
    ui.gameoverModal.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.hud.classList.remove('hidden');

    if (powerupsState.shield) {
        addFloatingText(player.x, player.y - 26, 'DEMİR KALKAN HAZIR!', '#fbbf24');
    }

    flap();
}

function flap() {
    if (gameState !== 'PLAYING') return;
    player.vy = FLAP_FORCE;
    FeedbackManager.play('flap');

    const skin = getActiveSkin();
    for (let i = 0; i < 6; i++) {
        particles.push({
            x: player.x - player.radius * 0.6,
            y: player.y + (Math.random() - 0.5) * 14,
            vx: -1.6 - Math.random() * 2,
            vy: (Math.random() - 0.5) * 2.4,
            r: 3 + Math.random() * 3.5,
            alpha: 1,
            color: rushTimer > 0 ? '#f472b6' : skin.trailColor
        });
    }
}

function addFloatingText(x, y, text, color = '#fbbf24') {
    floatingTexts.push({ x, y, text, color, alpha: 1, vy: -1.4 });
}

function triggerRushWave() {
    const skin = getActiveSkin();
    const mult = skin.perkType === 'duration_boost' ? skin.perkValue : 1;
    rushTimer = 6 * mult;
    rushCountInRun++;
    ui.rushBadge.classList.remove('hidden');
    FeedbackManager.play('buy');
    addFloatingText(player.x + 20, player.y - 34, '⚡ HIZ DALGASI!', '#f472b6');
}

function updateDayNightPhase() {
    // Her 30 puanda bir Gündüz (0) <-> Gece (1) geçişi
    const cycleIndex = Math.floor(score / 30);
    const isNight = cycleIndex % 2 === 1;
    dayNightProgress = isNight ? 1 : 0;
    ui.phaseBadge.textContent = isNight ? '🌙 GECE' : '☀️ GÜNDÜZ';
}

function grantCoins(rawAmount) {
    const skin = getActiveSkin();
    const boost = skin.perkType === 'coin_boost' ? skin.perkValue : 1;
    const finalAmount = Math.max(1, Math.round(rawAmount * boost));
    sessionCoins += finalAmount;
    return finalAmount;
}

function triggerGameOver() {
    if (gameState === 'GAMEOVER') return;
    gameState = 'GAMEOVER';
    shakeTime = 15;
    FeedbackManager.play('hit');
    FeedbackManager.vibrate([40, 25, 60]);

    const acc = AccountSystem.getCurrent();
    let isNewRecord = false;
    if (acc) {
        AccountSystem.ensureQuestCycle(acc);
        isNewRecord = score > acc.bestScore && score > 0;
        if (score > acc.bestScore) acc.bestScore = score;
        acc.coins += sessionCoins;

        acc.stats.gamesPlayed += 1;
        acc.stats.totalScore += score;
        acc.stats.totalStars += sessionCoins;
        acc.stats.totalNearMiss += nearMissCount;
        if (bestRunCombo > acc.stats.bestCombo) acc.stats.bestCombo = bestRunCombo;

        // Günlük & Haftalık görev ilerlemeleri
        if (score > acc.quests.dailyProgress.bestRunScore) {
            acc.quests.dailyProgress.bestRunScore = score;
        }
        acc.quests.dailyProgress.nearMiss += nearMissCount;
        acc.quests.dailyProgress.starsCollected += sessionCoins;

        acc.quests.weeklyProgress.gamesPlayed += 1;
        acc.quests.weeklyProgress.totalScoreEarned += score;
        acc.quests.weeklyProgress.rushTriggered += rushCountInRun;

        AccountSystem.saveAll();
        ui.finalBest.textContent = acc.bestScore;
    }

    ui.hud.classList.add('hidden');
    ui.finalScore.textContent = score;
    ui.finalNearmiss.textContent = nearMissCount;
    ui.finalCombo.textContent = bestRunCombo;
    ui.earnedCoins.textContent = sessionCoins;
    ui.newRecordTag.classList.toggle('hidden', !isNewRecord);

    setTimeout(() => {
        ui.gameoverModal.classList.remove('hidden');
    }, 340);
}

function spawnEntities() {
    const minTop = 95;
    const maxTop = height - PIPE_GAP - 135;
    const topHeight = Math.floor(minTop + Math.random() * (maxTop - minTop));
    const gapCenterY = topHeight + PIPE_GAP / 2;

    pipes.push({
        x: width + 24,
        topHeight,
        bottomY: topHeight + PIPE_GAP,
        gapCenterY,
        passed: false,
        broken: false
    });

    const spawnX = width + 24 + PIPE_WIDTH / 2;
    const rand = Math.random();
    if (rand < 0.15) {
        const types = ['shield', 'magnet', 'double'];
        powerupItems.push({
            x: spawnX,
            y: gapCenterY,
            r: 14,
            type: types[Math.floor(Math.random() * types.length)],
            pulse: 0
        });
    } else if (rand < 0.78) {
        stars.push({
            x: spawnX,
            y: gapCenterY + (Math.random() - 0.5) * 34,
            r: 12,
            pulse: 0
        });
    }
}

function updatePowerupsHUD() {
    let html = '';
    if (powerupsState.shield) html += `<div class="pu-chip"><span>🛡️ Kalkan</span><span>AKTİF</span></div>`;
    if (powerupsState.magnet > 0) html += `<div class="pu-chip"><span>🧲 Mıknatıs</span><span>${Math.ceil(powerupsState.magnet)}s</span></div>`;
    if (powerupsState.double > 0) html += `<div class="pu-chip"><span>⚡ 2x</span><span>${Math.ceil(powerupsState.double)}s</span></div>`;
    ui.activePowerups.innerHTML = html;
}

function circleRectCollision(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) < (cr * cr);
}

function update(dt) {
    bgClouds.forEach(c => {
        c.x -= c.speed * dt;
        if (c.x + c.r * 2 < 0) c.x = width + c.r * 2;
    });

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= 0.04 * dt;
        if (p.alpha <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.alpha -= 0.025 * dt;
        if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }

    if (shakeTime > 0) shakeTime -= dt;
    if (gameState !== 'PLAYING') return;

    const acc = AccountSystem.getCurrent();
    const baseCoins = acc ? acc.coins : 0;
    const skin = getActiveSkin();

    const sec = dt / 60;
    let puChanged = false;
    if (powerupsState.magnet > 0) { powerupsState.magnet = Math.max(0, powerupsState.magnet - sec); puChanged = true; }
    if (powerupsState.double > 0) { powerupsState.double = Math.max(0, powerupsState.double - sec); puChanged = true; }
    if (puChanged) updatePowerupsHUD();

    if (rushTimer > 0) {
        rushTimer = Math.max(0, rushTimer - sec);
        if (rushTimer === 0) ui.rushBadge.classList.add('hidden');
    }

    const activeSpeed = BASE_PIPE_SPEED * (rushTimer > 0 ? 1.28 : 1);

    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.rotation = Math.min(Math.PI / 3, Math.max(-Math.PI / 5, player.vy * 0.065));

    const groundHeight = 56;
    if (player.y - player.radius < 0) { player.y = player.radius; player.vy = 0; }
    if (player.y + player.radius >= height - groundHeight) {
        player.y = height - groundHeight - player.radius;
        triggerGameOver();
    }

    pipeSpawnTimer += dt * (rushTimer > 0 ? 1.2 : 1);
    if (pipeSpawnTimer >= 95) {
        pipeSpawnTimer = 0;
        spawnEntities();
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= activeSpeed * dt;

        if (!p.passed && p.x + PIPE_WIDTH < player.x) {
            p.passed = true;

            const doubleMult = powerupsState.double > 0 ? 2 : 1;
            const rushBonus = (rushTimer > 0 && skin.perkType === 'rush_boost') ? skin.perkValue : 0;
            const comboWindow = skin.perkType === 'combo_master' ? 34 : 24;
            const comboExtra = skin.perkType === 'combo_master' ? 1 : 0;

            const distFromCenter = Math.abs(player.y - p.gapCenterY);
            const distToTopPipe = Math.abs((player.y - player.radius) - p.topHeight);
            const distToBottomPipe = Math.abs(p.bottomY - (player.y + player.radius));

            // Yakın Geçiş (Near Miss) kontrolü
            let nearMissBonus = 0;
            if (!p.broken && (distToTopPipe < 10 || distToBottomPipe < 10)) {
                nearMissCount++;
                nearMissBonus = 1;
                addFloatingText(player.x + 12, player.y + 26, 'YAKIN GEÇİŞ +1', '#34d399');
            }

            if (distFromCenter < comboWindow) {
                comboStreak++;
                if (comboStreak > bestRunCombo) bestRunCombo = comboStreak;
                const basePts = (comboStreak >= 2 ? 2 + comboExtra : 1);
                const totalPts = basePts * doubleMult + rushBonus + nearMissBonus;
                score += totalPts;
                grantCoins(totalPts);
                if (comboStreak >= 2) {
                    ui.comboBadge.textContent = `KOMBO x${comboStreak}`;
                    ui.comboBadge.classList.remove('hidden');
                    addFloatingText(player.x, player.y - 28, `KOMBO +${totalPts}`, '#38bdf8');
                }
                if (comboStreak > 0 && comboStreak % 5 === 0 && rushTimer === 0) {
                    triggerRushWave();
                }
            } else {
                comboStreak = 0;
                ui.comboBadge.classList.add('hidden');
                const totalPts = 1 * doubleMult + rushBonus + nearMissBonus;
                score += totalPts;
                grantCoins(totalPts);
            }

            updateDayNightPhase();
            ui.scoreDisplay.textContent = score;
            ui.hudCoins.textContent = baseCoins + sessionCoins;
            FeedbackManager.play('score');
        }

        if (!p.broken) {
            const hitRadius = player.radius - 3;
            const hitTop = circleRectCollision(player.x, player.y, hitRadius, p.x, 0, PIPE_WIDTH, p.topHeight);
            const hitBottom = circleRectCollision(player.x, player.y, hitRadius, p.x, p.bottomY, PIPE_WIDTH, height - p.bottomY - groundHeight);
            if (hitTop || hitBottom) {
                if (powerupsState.shield) {
                    powerupsState.shield = false;
                    p.broken = true;
                    shakeTime = 9;
                    addFloatingText(player.x, player.y - 24, 'AĞ KALKANI KORUDU!', '#38bdf8');
                    updatePowerupsHUD();
                } else {
                    triggerGameOver();
                }
            }
        }

        if (p.x + PIPE_WIDTH < -30) pipes.splice(i, 1);
    }

    for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.x -= activeSpeed * dt;
        s.pulse += 0.1 * dt;
        const dx = player.x - s.x;
        const dy = player.y - s.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (powerupsState.magnet > 0 && dist < 190) {
            s.x += (dx / dist) * 7 * dt;
            s.y += (dy / dist) * 7 * dt;
        }
        if (dist < player.radius + s.r + 4) {
            const baseGain = powerupsState.double > 0 ? 4 : 2;
            const gained = grantCoins(baseGain);
            ui.hudCoins.textContent = baseCoins + sessionCoins;
            FeedbackManager.play('coin');
            addFloatingText(s.x, s.y - 12, `+${gained} ★`, '#fde047');
            stars.splice(i, 1);
            continue;
        }
        if (s.x < -30) stars.splice(i, 1);
    }

    for (let i = powerupItems.length - 1; i >= 0; i--) {
        const pu = powerupItems[i];
        pu.x -= activeSpeed * dt;
        pu.pulse += 0.12 * dt;
        const dx = player.x - pu.x;
        const dy = player.y - pu.y;
        if (Math.sqrt(dx * dx + dy * dy) < player.radius + pu.r + 4) {
            const durBoost = skin.perkType === 'duration_boost' ? skin.perkValue : 1;
            if (pu.type === 'shield') { powerupsState.shield = true; addFloatingText(pu.x, pu.y - 12, 'KALKAN!', '#38bdf8'); }
            if (pu.type === 'magnet') { powerupsState.magnet = 8 * durBoost; addFloatingText(pu.x, pu.y - 12, 'MIKNATIS!', '#f43f5e'); }
            if (pu.type === 'double') { powerupsState.double = 8 * durBoost; addFloatingText(pu.x, pu.y - 12, '2X PUAN!', '#fbbf24'); }
            FeedbackManager.play('buy');
            updatePowerupsHUD();
            powerupItems.splice(i, 1);
            continue;
        }
        if (pu.x < -30) powerupItems.splice(i, 1);
    }
}

function draw() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

    // Gündüz (0) ve Gece (1) gökyüzü gradyanı
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (rushTimer > 0) {
        skyGrad.addColorStop(0, '#1e1b4b');
        skyGrad.addColorStop(0.55, '#831843');
        skyGrad.addColorStop(1, '#312e81');
    } else if (dayNightProgress === 0) {
        // Gündüz
        skyGrad.addColorStop(0, '#0284c7');
        skyGrad.addColorStop(0.55, '#38bdf8');
        skyGrad.addColorStop(1, '#bae6fd');
    } else {
        // Gece
        skyGrad.addColorStop(0, '#040711');
        skyGrad.addColorStop(0.55, '#0f172a');
        skyGrad.addColorStop(1, '#1e1b4b');
    }

    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Gece modunda ince yıldız noktaları
    if (dayNightProgress === 1 || rushTimer > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        for (let i = 0; i < 18; i++) {
            const sx = ((i * 73) % Math.max(100, width));
            const sy = ((i * 47) % Math.max(100, height * 0.55));
            ctx.fillRect(sx, sy, 2, 2);
        }
    }

    ctx.fillStyle = dayNightProgress === 0 && rushTimer === 0 ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.06)';
    bgClouds.forEach(c => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.arc(c.x + c.r * 0.8, c.y + 6, c.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
    });

    pipes.forEach(p => {
        if (p.broken) ctx.globalAlpha = 0.25;
        drawPipe(p.x, 0, PIPE_WIDTH, p.topHeight, true);
        drawPipe(p.x, p.bottomY, PIPE_WIDTH, height - p.bottomY - 56, false);
        ctx.globalAlpha = 1;
    });

    stars.forEach(s => {
        const scale = 1 + Math.sin(s.pulse) * 0.12;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
        ctx.restore();
    });

    powerupItems.forEach(pu => {
        const scale = 1 + Math.sin(pu.pulse) * 0.14;
        const colors = { shield: '#38bdf8', magnet: '#f43f5e', double: '#a855f7' };
        const icons = { shield: '🛡️', magnet: '🧲', double: '⚡' };
        ctx.save();
        ctx.translate(pu.x, pu.y);
        ctx.scale(scale, scale);
        ctx.fillStyle = colors[pu.type];
        ctx.beginPath();
        ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icons[pu.type], 0, 1);
        ctx.restore();
    });

    const groundY = height - 56;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, groundY, width, 56);
    ctx.fillStyle = rushTimer > 0 ? '#ec4899' : '#10b981';
    ctx.fillRect(0, groundY, width, 6);

    particles.forEach(p => {
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (gameState !== 'MENU') drawCircularPlayer();

    floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    });

    ctx.restore();
}

function drawPipe(x, y, w, h, isTop) {
    if (h <= 0) return;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    if (rushTimer > 0) {
        grad.addColorStop(0, '#9d174d');
        grad.addColorStop(0.5, '#f472b6');
        grad.addColorStop(1, '#9d174d');
    } else {
        grad.addColorStop(0, '#059669');
        grad.addColorStop(0.4, '#34d399');
        grad.addColorStop(1, '#059669');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    const capH = 24;
    const capY = isTop ? y + h - capH : y;
    ctx.fillStyle = rushTimer > 0 ? '#831843' : '#047857';
    ctx.beginPath();
    ctx.roundRect(x - 4, capY, w + 8, capH, 7);
    ctx.fill();
}

function drawCircularPlayer() {
    const skin = getActiveSkin();
    const img = LoadedImages[skin.id];

    ctx.save();
    ctx.translate(player.x, player.y);
    if (powerupsState.shield) {
        ctx.beginPath();
        ctx.arc(0, 0, player.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }
    ctx.rotate(player.rotation);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (img) {
        ctx.drawImage(img, -player.radius, -player.radius, player.radius * 2, player.radius * 2);
    } else {
        ctx.fillStyle = skin.fallbackColor;
        ctx.fillRect(-player.radius, -player.radius, player.radius * 2, player.radius * 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(skin.shortCode, 0, 1);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / (1000 / 60), 2.5);
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(gameLoop);
}

// AUTH
ui.modeLoginBtn.addEventListener('click', () => {
    authMode = 'login';
    ui.modeLoginBtn.classList.add('active');
    ui.modeRegisterBtn.classList.remove('active');
    ui.authSubtitle.textContent = 'Mevcut hesabınla giriş yap';
    ui.authError.classList.add('hidden');
});

ui.modeRegisterBtn.addEventListener('click', () => {
    authMode = 'register';
    ui.modeRegisterBtn.classList.add('active');
    ui.modeLoginBtn.classList.remove('active');
    ui.authSubtitle.textContent = 'Yeni hesap aç ve görevlere başla';
    ui.authError.classList.add('hidden');
});

ui.authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = ui.authUsername.value.trim();
    const p = ui.authPassword.value;
    if (u.length < 2 || p.length < 4) {
        showAuthError('Hesap adı en az 2, şifre en az 4 karakter olmalı.');
        return;
    }

    const res = authMode === 'login' ? AccountSystem.login(u, p) : AccountSystem.register(u, p);
    if (res.error) {
        showAuthError(res.error);
        return;
    }

    ui.authScreen.classList.add('hidden');
    updateHomeUI();
    updateProfileCard();
    showToast(`Hoş geldin @${res.user.username}!`);
});

document.getElementById('logout-btn').addEventListener('click', () => {
    AccountSystem.logout();
    ui.authUsername.value = '';
    ui.authPassword.value = '';
    ui.authError.classList.add('hidden');
    ui.authScreen.classList.remove('hidden');
    switchTab('tab-play', 0);
});

// LİDERLİK / GÖREVLER ALT SEKMESİ
ui.subtabLbBtn.addEventListener('click', () => {
    ui.subtabLbBtn.classList.add('active');
    ui.subtabQuestsBtn.classList.remove('active');
    ui.rankLbPanel.classList.remove('hidden');
    ui.rankQuestsPanel.classList.add('hidden');
    renderRankAndLeaderboard();
});

ui.subtabQuestsBtn.addEventListener('click', () => {
    ui.subtabQuestsBtn.classList.add('active');
    ui.subtabLbBtn.classList.remove('active');
    ui.rankQuestsPanel.classList.remove('hidden');
    ui.rankLbPanel.classList.add('hidden');
    renderQuests();
});

// OYUN & NAVİGASYON
function handleInput(e) {
    if (e.target.closest('button') || e.target.closest('.skin-card') || e.target.closest('.ios-tab-bar')) return;
    if (gameState === 'PLAYING') {
        e.preventDefault();
        flap();
    }
}

viewport.addEventListener('touchstart', handleInput, { passive: false });
viewport.addEventListener('mousedown', handleInput);
window.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'ArrowUp') && gameState === 'PLAYING') flap();
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        FeedbackManager.vibrate(10);
        switchTab(btn.dataset.target, Number(btn.dataset.index));
    });
});

document.getElementById('play-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);

document.getElementById('pause-btn').addEventListener('click', () => {
    if (gameState !== 'PLAYING') return;
    gameState = 'PAUSED';
    ui.pauseScore.textContent = score;
    ui.pauseModal.classList.remove('hidden');
});

document.getElementById('resume-btn').addEventListener('click', () => {
    ui.pauseModal.classList.add('hidden');
    lastTime = performance.now();
    gameState = 'PLAYING';
});

function returnToHome() {
    gameState = 'MENU';
    ui.gameoverModal.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.hud.classList.add('hidden');
    ui.tabBar.classList.remove('hidden');
    switchTab('tab-play', 0);
}

document.getElementById('home-btn').addEventListener('click', returnToHome);
document.getElementById('pause-home-btn').addEventListener('click', returnToHome);

document.getElementById('toggle-sound').addEventListener('change', (e) => { AccountSystem.settings.sound = e.target.checked; });
document.getElementById('toggle-vibrate').addEventListener('change', (e) => { AccountSystem.settings.vibrate = e.target.checked; });

window.addEventListener('resize', resizeCanvas);
AccountSystem.loadAll();
FeedbackManager.init();
preloadSkinImages();
resizeCanvas();
initClouds();
if (AccountSystem.getCurrent()) {
    ui.authScreen.classList.add('hidden');
    updateHomeUI();
    updateProfileCard();
}
requestAnimationFrame(gameLoop);