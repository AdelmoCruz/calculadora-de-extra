(() => {
    'use strict';

    const STORAGE_KEY_HISTORY = 'calc_remuneracao_history_v1';
    const STORAGE_KEY_CONFIG = 'calc_remuneracao_config_v1';
    const STORAGE_KEY_THEME = 'calc_remuneracao_theme_v1';
    const STORAGE_KEY_PRESETS = 'calc_remuneracao_presets_v1';

    const MINUTES_PER_DAY = 1440;
    const REDUCED_NIGHT_FACTOR = 60 / 52.5; // 52min30s (CLT)
    const MAX_PRESETS = 5;

    const DEFAULT_CONFIG = Object.freeze({
        vdDayRate: 26.72,
        vdNightRate: 32.29,
        heBaseRate: 34.14,
        heNightRate: 17.08,
        heTaxRate: 22.5,
        nightStart: '22:00',
        nightEnd: '05:00',
        breakMinutes: 0,
        reducedNightHour: false,
    });

    const DEFAULT_PRESETS = [
        { start: '20:00', end: '05:00', is24h: false },
        { start: '08:00', end: '17:00', is24h: false },
        { start: '18:00', end: '00:00', is24h: false },
        { start: '22:00', end: '06:00', is24h: false },
        { start: '19:00', end: '07:00', is24h: false },
    ];

    const currencyFmt = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    const decimalFmt = new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    const percentFmt = new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });

    const els = {
        form: document.getElementById('calcForm'),
        methodRadios: document.querySelectorAll('input[name="paymentMethod"]'),

        // Period blocks
        periodInputsBlock: document.getElementById('periodInputsBlock'),
        modeSimpleBtn: document.getElementById('modeSimpleBtn'),
        modeMultiBtn: document.getElementById('modeMultiBtn'),
        simpleModeFields: document.getElementById('simpleModeFields'),
        multiModeFields: document.getElementById('multiModeFields'),
        presetsRow: document.getElementById('presetsRow'),

        // Simple time inputs
        startTime: document.getElementById('startTime'),
        endTime: document.getElementById('endTime'),
        allow24hToggle: document.getElementById('allow24hToggle'),

        // Multi-day inputs
        startDateTime: document.getElementById('startDateTime'),
        endDateTime: document.getElementById('endDateTime'),
        quick24hBtn: document.getElementById('quick24hBtn'),
        quick36hBtn: document.getElementById('quick36hBtn'),
        quick48hBtn: document.getElementById('quick48hBtn'),

        shiftDurationBadge: document.getElementById('shiftDurationBadge'),
        overnightBadge: document.getElementById('overnightBadge'),
        formError: document.getElementById('formError'),
        timelineTitle: document.getElementById('timelineTitle'),
        timelineTrack: document.getElementById('timelineTrack'),
        timelineAxis: document.getElementById('timelineAxis'),

        // Online block
        onlineInputsBlock: document.getElementById('onlineInputsBlock'),
        onlineAmount: document.getElementById('onlineAmount'),
        onlineHours: document.getElementById('onlineHours'),
        onlineHoursDec: document.getElementById('onlineHoursDec'),
        onlineHoursInc: document.getElementById('onlineHoursInc'),
        onlineDurationBadge: document.getElementById('onlineDurationBadge'),
        onlineRatePreview: document.getElementById('onlineRatePreview'),
        onlineFormError: document.getElementById('onlineFormError'),

        // Service metadata
        serviceLabel: document.getElementById('serviceLabel'),
        serviceDate: document.getElementById('serviceDate'),

        // Advanced config
        nightStart: document.getElementById('nightStart'),
        nightEnd: document.getElementById('nightEnd'),
        breakMinutes: document.getElementById('breakMinutes'),
        reducedNightHour: document.getElementById('reducedNightHour'),
        rateVdDay: document.getElementById('rateVdDay'),
        rateVdNight: document.getElementById('rateVdNight'),
        rateHeBase: document.getElementById('rateHeBase'),
        rateHeNight: document.getElementById('rateHeNight'),
        rateHeTax: document.getElementById('rateHeTax'),
        btnResetConfig: document.getElementById('btnResetConfig'),

        // Labels on method cards
        labelHeIr: document.getElementById('labelHeIr'),

        // Actions
        btnInstall: document.getElementById('btnInstall'),
        btnCalculate: document.getElementById('btnCalculate'),
        btnAddHistory: document.getElementById('btnAddHistory'),
        btnPrint: document.getElementById('btnPrint'),
        btnTheme: document.getElementById('btnTheme'),
        btnExportCsv: document.getElementById('btnExportCsv'),
        btnExportJson: document.getElementById('btnExportJson'),
        btnImportJson: document.getElementById('btnImportJson'),
        importJsonInput: document.getElementById('importJsonInput'),
        btnClearHistory: document.getElementById('btnClearHistory'),

        // Results
        resultsPanel: document.getElementById('resultsPanel'),
        heroCard: document.getElementById('heroCard'),
        heroMethodBadge: document.getElementById('heroMethodBadge'),
        heroTaxBadge: document.getElementById('heroTaxBadge'),
        heroNetValue: document.getElementById('heroNetValue'),
        heroGrossValue: document.getElementById('heroGrossValue'),
        heroTaxValue: document.getElementById('heroTaxValue'),
        heroAvgValue: document.getElementById('heroAvgValue'),

        hoursDistributionCard: document.getElementById('hoursDistributionCard'),
        nightWindowNote: document.getElementById('nightWindowNote'),
        splitDayBar: document.getElementById('splitDayBar'),
        splitNightBar: document.getElementById('splitNightBar'),
        metricTotalHours: document.getElementById('metricTotalHours'),
        metricTotalDecimal: document.getElementById('metricTotalDecimal'),
        metricDayHours: document.getElementById('metricDayHours'),
        metricDayPct: document.getElementById('metricDayPct'),
        metricNightHours: document.getElementById('metricNightHours'),
        metricNightPct: document.getElementById('metricNightPct'),
        reducedHourNote: document.getElementById('reducedHourNote'),

        breakdownPeriod: document.getElementById('breakdownPeriod'),
        breakdownList: document.getElementById('breakdownList'),

        compareCard: document.getElementById('compareCard'),
        compareTitle: document.getElementById('compareTitle'),
        compareWinnerPill: document.getElementById('compareWinnerPill'),
        compareBarsVdHe: document.getElementById('compareBarsVdHe'),
        compareVdBtn: document.getElementById('compareVdBtn'),
        compareHeBtn: document.getElementById('compareHeBtn'),
        compareVdValue: document.getElementById('compareVdValue'),
        compareHeValue: document.getElementById('compareHeValue'),
        compareVdFill: document.getElementById('compareVdFill'),
        compareHeFill: document.getElementById('compareHeFill'),
        compareOnlineRef: document.getElementById('compareOnlineRef'),

        // History
        historySummary: document.getElementById('historySummary'),
        historyTableWrap: document.getElementById('historyTableWrap'),
        historyTableBody: document.getElementById('historyTableBody'),
        historyEmptyState: document.getElementById('historyEmptyState'),
        sumCount: document.getElementById('sumCount'),
        sumHours: document.getElementById('sumHours'),
        sumGross: document.getElementById('sumGross'),
        sumTax: document.getElementById('sumTax'),
        sumNet: document.getElementById('sumNet'),

        toast: document.getElementById('toast'),
    };

    let periodMode = 'simple'; // 'simple' | 'multi'
    let history = loadJSON(STORAGE_KEY_HISTORY, []);
    let recentPresets = loadPresets();
    let lastCalculation = null;
    let lastNetDisplayed = 0;
    let counterAnimId = null;
    let toastTimer = null;
    let deferredInstallPrompt = null;

    /* -------------------- Utilidades -------------------- */

    function round2(value) {
        return Math.round((value + Number.EPSILON) * 100) / 100;
    }

    function formatCurrency(value) {
        return currencyFmt.format(Number.isFinite(value) ? value : 0);
    }

    function formatDuration(minutes) {
        const rounded = Math.max(0, Math.round(minutes));
        const h = Math.floor(rounded / 60);
        const m = rounded % 60;
        return `${h}h${String(m).padStart(2, '0')}`;
    }

    function formatShortHour(minutes) {
        const m = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
        const hh = Math.floor(m / 60);
        const mm = m % 60;
        if (mm === 0) return `${String(hh).padStart(2, '0')}h`;
        return `${String(hh).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
    }

    function formatClockFromMin(minutes) {
        const m = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
        const hh = Math.floor(m / 60);
        const mm = m % 60;
        return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }

    function getLocalDateISO(dateObj = new Date()) {
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function toDateTimeLocalValue(dateObj) {
        const hh = String(dateObj.getHours()).padStart(2, '0');
        const mm = String(dateObj.getMinutes()).padStart(2, '0');
        return `${getLocalDateISO(dateObj)}T${hh}:${mm}`;
    }

    function parseDateTimeLocal(value) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
        const [datePart, timePart] = value.split('T');
        const [y, mo, d] = datePart.split('-').map(Number);
        const [h, mi] = timePart.split(':').map(Number);
        const dt = new Date(y, mo - 1, d, h, mi, 0, 0);
        if (Number.isNaN(dt.getTime())) return null;
        return dt;
    }

    function formatDateBR(isoDate) {
        if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
        const [y, m, d] = isoDate.split('-');
        return `${d}/${m}/${y}`;
    }

    function formatDateTimeShortBR(dateObj) {
        const d = String(dateObj.getDate()).padStart(2, '0');
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const hh = String(dateObj.getHours()).padStart(2, '0');
        const mm = String(dateObj.getMinutes()).padStart(2, '0');
        return `${d}/${m} ${hh}:${mm}`;
    }

    function parseTimeToMinutes(value) {
        if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null;
        const [h, m] = value.split(':').map(Number);
        if (h < 0 || h > 23 || m < 0 || m > 59) return null;
        return h * 60 + m;
    }

    function sanitizeNonNegative(value, fallback) {
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? n : fallback;
    }

    function loadJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch {
            return fallback;
        }
    }

    function saveJSON(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch {
            // Ignora indisponibilidade de storage
        }
    }

    function showToast(message) {
        els.toast.textContent = message;
        els.toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            els.toast.classList.remove('show');
        }, 2700);
    }

    /* -------------------- PWA -------------------- */

    function initPWA() {
        if (
            'serviceWorker' in navigator &&
            (location.protocol === 'https:' || location.protocol === 'http:')
        ) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js').catch(() => {
                    // Falha silenciosa caso indisponível
                });
            });
        }

        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            deferredInstallPrompt = event;
            els.btnInstall.hidden = false;
        });

        window.addEventListener('appinstalled', () => {
            deferredInstallPrompt = null;
            els.btnInstall.hidden = true;
            showToast('Aplicativo instalado com sucesso!');
        });

        els.btnInstall.addEventListener('click', async () => {
            if (!deferredInstallPrompt) return;
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
            els.btnInstall.hidden = true;
        });
    }

    /* -------------------- Tema -------------------- */

    function initTheme() {
        const saved = localStorage.getItem(STORAGE_KEY_THEME);
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = saved === 'dark' || saved === 'light' ? saved : (prefersDark ? 'dark' : 'light');
        document.documentElement.setAttribute('data-theme', theme);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try {
            localStorage.setItem(STORAGE_KEY_THEME, next);
        } catch {
            // Ignora erro de storage
        }
    }

    /* -------------------- Atalhos Dinâmicos (Recentes) -------------------- */

    function normalizePreset(item) {
        if (!item || typeof item !== 'object') return null;
        if (parseTimeToMinutes(item.start) === null || parseTimeToMinutes(item.end) === null) return null;
        const is24h = Boolean(item.is24h) && item.start === item.end;
        if (!is24h && item.start === item.end) return null;
        return { start: item.start, end: item.end, is24h };
    }

    function loadPresets() {
        const raw = loadJSON(STORAGE_KEY_PRESETS, null);
        if (!Array.isArray(raw) || raw.length === 0) {
            return DEFAULT_PRESETS.map((p) => ({ ...p }));
        }
        const clean = raw.map(normalizePreset).filter(Boolean).slice(0, MAX_PRESETS);
        return clean.length > 0 ? clean : DEFAULT_PRESETS.map((p) => ({ ...p }));
    }

    function presetKey(preset) {
        return `${preset.start}|${preset.end}|${preset.is24h ? '1' : '0'}`;
    }

    function formatPresetLabel(preset) {
        const s = formatShortHour(parseTimeToMinutes(preset.start));
        const e = formatShortHour(parseTimeToMinutes(preset.end));
        if (preset.is24h) return `24h (${s})`;
        return `${s} → ${e}`;
    }

    function recordRecentPreset(start, end, is24h) {
        const normalized = normalizePreset({ start, end, is24h });
        if (!normalized) return;
        const key = presetKey(normalized);
        const filtered = recentPresets.filter((item) => presetKey(item) !== key);
        recentPresets = [normalized, ...filtered].slice(0, MAX_PRESETS);
        saveJSON(STORAGE_KEY_PRESETS, recentPresets);
        renderPresets();
    }

    function renderPresets() {
        els.presetsRow.replaceChildren();
        const curStart = els.startTime.value;
        const curEnd = els.endTime.value;
        const curIs24h = Boolean(els.allow24hToggle.checked) && curStart === curEnd;

        recentPresets.forEach((preset) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'preset-chip';
            const isActive =
                periodMode === 'simple' &&
                preset.start === curStart &&
                preset.end === curEnd &&
                preset.is24h === curIs24h;
            if (isActive) btn.classList.add('active');

            btn.textContent = formatPresetLabel(preset);
            btn.title = preset.is24h
                ? `Turno de 24h iniciando às ${preset.start}`
                : `De ${preset.start} até ${preset.end}`;

            btn.addEventListener('click', () => {
                els.startTime.value = preset.start;
                els.endTime.value = preset.end;
                els.allow24hToggle.checked = preset.is24h;
                updateCalculation({ pulse: true });
            });

            els.presetsRow.appendChild(btn);
        });
    }

    /* -------------------- Configuração -------------------- */

    function getSelectedMethod() {
        const checked = document.querySelector('input[name="paymentMethod"]:checked');
        return checked ? checked.value : 'VD';
    }

    function setSelectedMethod(method) {
        els.methodRadios.forEach((radio) => {
            radio.checked = radio.value === method;
        });
    }

    function setPeriodMode(mode) {
        periodMode = mode === 'multi' ? 'multi' : 'simple';
        const isMulti = periodMode === 'multi';
        els.modeSimpleBtn.classList.toggle('active', !isMulti);
        els.modeSimpleBtn.setAttribute('aria-selected', String(!isMulti));
        els.modeMultiBtn.classList.toggle('active', isMulti);
        els.modeMultiBtn.setAttribute('aria-selected', String(isMulti));
        els.simpleModeFields.hidden = isMulti;
        els.multiModeFields.hidden = !isMulti;
        updateCalculation();
    }

    function readConfigFromInputs() {
        return {
            vdDayRate: sanitizeNonNegative(els.rateVdDay.value, DEFAULT_CONFIG.vdDayRate),
            vdNightRate: sanitizeNonNegative(els.rateVdNight.value, DEFAULT_CONFIG.vdNightRate),
            heBaseRate: sanitizeNonNegative(els.rateHeBase.value, DEFAULT_CONFIG.heBaseRate),
            heNightRate: sanitizeNonNegative(els.rateHeNight.value, DEFAULT_CONFIG.heNightRate),
            heTaxRate: Math.min(100, sanitizeNonNegative(els.rateHeTax.value, DEFAULT_CONFIG.heTaxRate)),
            nightStart: parseTimeToMinutes(els.nightStart.value) !== null ? els.nightStart.value : DEFAULT_CONFIG.nightStart,
            nightEnd: parseTimeToMinutes(els.nightEnd.value) !== null ? els.nightEnd.value : DEFAULT_CONFIG.nightEnd,
            breakMinutes: Math.min(4320, Math.round(sanitizeNonNegative(els.breakMinutes.value, DEFAULT_CONFIG.breakMinutes))),
            reducedNightHour: Boolean(els.reducedNightHour.checked),
        };
    }

    function applyConfigToInputs(cfg) {
        els.rateVdDay.value = Number(cfg.vdDayRate).toFixed(2);
        els.rateVdNight.value = Number(cfg.vdNightRate).toFixed(2);
        els.rateHeBase.value = Number(cfg.heBaseRate).toFixed(2);
        els.rateHeNight.value = Number(cfg.heNightRate).toFixed(2);
        els.rateHeTax.value = cfg.heTaxRate;
        els.nightStart.value = cfg.nightStart;
        els.nightEnd.value = cfg.nightEnd;
        els.breakMinutes.value = cfg.breakMinutes;
        els.reducedNightHour.checked = Boolean(cfg.reducedNightHour);
    }

    function updateMethodCardLabels(cfg) {
        if (els.labelHeIr) {
            els.labelHeIr.textContent = `IR de ${percentFmt.format(cfg.heTaxRate)}%`;
        }
    }

    /* -------------------- Motor de Cálculo -------------------- */

    function getNightIntervals(nightStartMin, nightEndMin, rangeStartMin = 0, rangeEndMin = MINUTES_PER_DAY) {
        if (nightStartMin === nightEndMin) return [];
        const startDay = Math.floor(rangeStartMin / MINUTES_PER_DAY) - 1;
        const endDay = Math.ceil(rangeEndMin / MINUTES_PER_DAY) + 1;
        const intervals = [];

        if (nightStartMin < nightEndMin) {
            for (let day = startDay; day <= endDay; day += 1) {
                intervals.push([day * MINUTES_PER_DAY + nightStartMin, day * MINUTES_PER_DAY + nightEndMin]);
            }
        } else {
            for (let day = startDay; day <= endDay; day += 1) {
                intervals.push([day * MINUTES_PER_DAY + nightStartMin, (day + 1) * MINUTES_PER_DAY + nightEndMin]);
            }
        }
        return intervals;
    }

    function splitDayNightSegments(startMin, endMin, nightIntervals) {
        const cuts = new Set([startMin, endMin]);
        nightIntervals.forEach(([ns, ne]) => {
            if (ns > startMin && ns < endMin) cuts.add(ns);
            if (ne > startMin && ne < endMin) cuts.add(ne);
        });

        const sorted = Array.from(cuts).sort((a, b) => a - b);
        const segments = [];
        let nightMin = 0;

        for (let i = 0; i < sorted.length - 1; i += 1) {
            const s = sorted[i];
            const e = sorted[i + 1];
            if (e <= s) continue;
            const mid = (s + e) / 2;
            const isNight = nightIntervals.some(([ns, ne]) => mid >= ns && mid < ne);
            segments.push({ start: s, end: e, isNight });
            if (isNight) nightMin += e - s;
        }

        const totalMin = endMin - startMin;
        return {
            totalMin,
            nightMin,
            dayMin: totalMin - nightMin,
            segments,
        };
    }

    function computeMethodValues(method, paidDayHours, paidNightHours, cfg) {
        const paidTotalHours = paidDayHours + paidNightHours;
        if (method === 'VD') {
            const dayAmount = round2(paidDayHours * cfg.vdDayRate);
            const nightAmount = round2(paidNightHours * cfg.vdNightRate);
            const gross = round2(dayAmount + nightAmount);
            return {
                method: 'VD',
                gross,
                tax: 0,
                net: gross,
                taxRate: 0,
                items: [
                    {
                        label: 'Horas diurnas (VD)',
                        formula: `${decimalFmt.format(paidDayHours)} h × ${formatCurrency(cfg.vdDayRate)}`,
                        value: dayAmount,
                    },
                    {
                        label: 'Horas noturnas (VD)',
                        formula: `${decimalFmt.format(paidNightHours)} h × ${formatCurrency(cfg.vdNightRate)}`,
                        value: nightAmount,
                    },
                ],
            };
        }

        const baseAmount = round2(paidTotalHours * cfg.heBaseRate);
        const nightBonusAmount = round2(paidNightHours * cfg.heNightRate);
        const gross = round2(baseAmount + nightBonusAmount);
        const tax = round2(gross * (cfg.heTaxRate / 100));
        const net = round2(gross - tax);

        return {
            method: 'HE',
            gross,
            tax,
            net,
            taxRate: cfg.heTaxRate,
            items: [
                {
                    label: 'Horas extras (base)',
                    formula: `${decimalFmt.format(paidTotalHours)} h × ${formatCurrency(cfg.heBaseRate)}`,
                    value: baseAmount,
                },
                {
                    label: 'Adicional noturno (HE)',
                    formula: `${decimalFmt.format(paidNightHours)} h × ${formatCurrency(cfg.heNightRate)}`,
                    value: nightBonusAmount,
                },
            ],
        };
    }

    function calculateOnline(amountRaw, hoursRaw, cfg) {
        const amount = Number(amountRaw);
        const hoursStr = String(hoursRaw ?? '').trim();

        if (!Number.isFinite(amount) || amount < 0) {
            return { error: 'Informe um valor recebido válido (igual ou maior que R$ 0,00).' };
        }
        if (!/^\d+$/.test(hoursStr)) {
            return { error: 'Informe apenas horas inteiras (ex.: 1, 2, 4, 8).' };
        }
        const hours = Number(hoursStr);
        if (!Number.isInteger(hours) || hours < 1) {
            return { error: 'A quantidade de horas trabalhadas deve ser um número inteiro maior ou igual a 1.' };
        }

        const effectiveTotalMin = Math.round(hours * 60);
        const gross = round2(amount);
        const avgNetPerHour = round2(gross / hours);
        const active = {
            method: 'ONLINE',
            gross,
            tax: 0,
            net: gross,
            taxRate: 0,
            items: [
                {
                    label: 'Valor informado (Evento Particular)',
                    formula: `${decimalFmt.format(hours)} h trabalhadas`,
                    value: gross,
                },
            ],
        };

        return {
            error: null,
            method: 'ONLINE',
            isOnline: true,
            cfg,
            periodLabel: `Online (${formatDuration(effectiveTotalMin)})`,
            startStr: 'Online',
            endStr: formatDuration(effectiveTotalMin),
            overnight: false,
            is24h: false,
            isMultiDay: false,
            effectiveTotalMin,
            effectiveDayMin: effectiveTotalMin,
            effectiveNightMin: 0,
            effectiveHoursDecimal: hours,
            avgNetPerHour,
            avgGrossPerHour: avgNetPerHour,
            active,
        };
    }

    function calculatePeriod(options, method, cfg) {
        const nightStartMin = parseTimeToMinutes(cfg.nightStart);
        const nightEndMin = parseTimeToMinutes(cfg.nightEnd);
        let startMin = 0;
        let endMin = 0;
        let overnight = false;
        let is24h = false;
        let isMultiDay = false;
        let startStr = '';
        let endStr = '';
        let periodLabel = '';

        if (options.mode === 'multi') {
            const sDt = parseDateTimeLocal(options.startDateTime);
            const eDt = parseDateTimeLocal(options.endDateTime);
            if (!sDt || !eDt) {
                return { error: 'Informe data e hora válidas de início e término.' };
            }
            const diffMin = Math.round((eDt.getTime() - sDt.getTime()) / 60000);
            if (diffMin <= 0) {
                return { error: 'A data/hora de término deve ser posterior à data/hora de início.' };
            }
            startMin = sDt.getHours() * 60 + sDt.getMinutes();
            endMin = startMin + diffMin;
            isMultiDay = diffMin > MINUTES_PER_DAY;
            is24h = diffMin === MINUTES_PER_DAY;
            overnight = sDt.toDateString() !== eDt.toDateString();
            startStr = formatDateTimeShortBR(sDt);
            endStr = formatDateTimeShortBR(eDt);
            periodLabel = `${startStr} até ${endStr}`;
        } else {
            const parsedStart = parseTimeToMinutes(options.startTime);
            const parsedEnd = parseTimeToMinutes(options.endTime);
            if (parsedStart === null || parsedEnd === null) {
                return { error: 'Informe horários válidos de início e término.' };
            }
            if (parsedStart === parsedEnd) {
                if (!options.allow24h) {
                    return {
                        error: 'Início e término são iguais. Marque “Turno completo de 24h” abaixo ou altere um dos horários.',
                    };
                }
                startMin = parsedStart;
                endMin = parsedStart + MINUTES_PER_DAY;
                overnight = true;
                is24h = true;
            } else {
                startMin = parsedStart;
                overnight = parsedEnd < parsedStart;
                endMin = overnight ? parsedEnd + MINUTES_PER_DAY : parsedEnd;
            }
            startStr = options.startTime;
            endStr = options.endTime;
            periodLabel = is24h
                ? `${startStr} às ${endStr} (24h)`
                : `${startStr} às ${endStr}${overnight ? ' (+1d)' : ''}`;
        }

        const nightIntervals = getNightIntervals(nightStartMin, nightEndMin, startMin, endMin);
        const split = splitDayNightSegments(startMin, endMin, nightIntervals);

        if (cfg.breakMinutes >= split.totalMin) {
            return { error: 'O intervalo não pode ser igual ou maior que a duração total do período.' };
        }

        const effectiveTotalMin = split.totalMin - cfg.breakMinutes;
        let effectiveDayMin = split.dayMin;
        let effectiveNightMin = split.nightMin;

        if (cfg.breakMinutes > 0 && split.totalMin > 0) {
            const ratio = effectiveTotalMin / split.totalMin;
            effectiveDayMin = Math.round(split.dayMin * ratio);
            effectiveNightMin = effectiveTotalMin - effectiveDayMin;
        }

        const paidDayHours = effectiveDayMin / 60;
        const rawNightHours = effectiveNightMin / 60;
        const paidNightHours = cfg.reducedNightHour ? rawNightHours * REDUCED_NIGHT_FACTOR : rawNightHours;
        const paidTotalHours = paidDayHours + paidNightHours;
        const effectiveHoursDecimal = effectiveTotalMin / 60;

        const vdResult = computeMethodValues('VD', paidDayHours, paidNightHours, cfg);
        const heResult = computeMethodValues('HE', paidDayHours, paidNightHours, cfg);
        const active = method === 'HE' ? heResult : vdResult;
        const avgNetPerHour = effectiveHoursDecimal > 0 ? round2(active.net / effectiveHoursDecimal) : 0;
        const avgGrossPerHour = effectiveHoursDecimal > 0 ? round2(active.gross / effectiveHoursDecimal) : 0;

        return {
            error: null,
            method,
            isOnline: false,
            cfg,
            mode: options.mode,
            startMin,
            endMin,
            startStr,
            endStr,
            periodLabel,
            overnight,
            is24h,
            isMultiDay,
            clockTotalMin: split.totalMin,
            effectiveTotalMin,
            effectiveDayMin,
            effectiveNightMin,
            effectiveHoursDecimal,
            paidDayHours,
            paidNightHours,
            paidTotalHours,
            segments: split.segments,
            nightIntervals,
            nightStartMin,
            nightEndMin,
            vdResult,
            heResult,
            active,
            avgNetPerHour,
            avgGrossPerHour,
        };
    }

    /* -------------------- Renderização da Linha do Tempo -------------------- */

    function renderDynamicAxis(ticks) {
        const axis = els.timelineAxis;
        axis.replaceChildren();

        ticks.forEach((tick) => {
            const span = document.createElement('span');
            span.textContent = tick.label;
            span.style.left = `${tick.pct}%`;
            if (tick.pct <= 1) span.className = 'axis-start';
            else if (tick.pct >= 99) span.className = 'axis-end';
            axis.appendChild(span);
        });
    }

    function buildClockAxisTicks(nightStartMin, nightEndMin) {
        const ticks = [
            { pct: 0, label: '00h', priority: 3 },
            { pct: 100, label: '24h', priority: 3 },
        ];

        const addIfFar = (min, label, priority, minGap = 9) => {
            const pct = (min / MINUTES_PER_DAY) * 100;
            if (pct <= 1 || pct >= 99) return;
            const collides = ticks.some((t) => Math.abs(t.pct - pct) < minGap);
            if (!collides) {
                ticks.push({ pct, label, priority });
            }
        };

        if (nightStartMin !== nightEndMin) {
            addIfFar(nightStartMin, formatShortHour(nightStartMin), 2, 8);
            addIfFar(nightEndMin, formatShortHour(nightEndMin), 2, 8);
        }

        [720, 360, 1080].forEach((refMin) => {
            addIfFar(refMin, formatShortHour(refMin), 1, 11);
        });

        return ticks.sort((a, b) => a.pct - b.pct);
    }

    function buildMultiDayAxisTicks(totalMin) {
        const totalHours = totalMin / 60;
        const stepCandidates = [6, 12, 24, 36, 48, 72, 96, 168];
        const stepHours = stepCandidates.find((step) => totalHours / step <= 6) || Math.ceil(totalHours / 5);
        const ticks = [{ pct: 0, label: '0h' }];

        for (let h = stepHours; h < totalHours; h += stepHours) {
            const pct = (h / totalHours) * 100;
            if (100 - pct < 10) continue;
            const label = h >= 24 && h % 24 === 0 ? `${h / 24}d` : `${h}h`;
            ticks.push({ pct, label });
        }

        ticks.push({
            pct: 100,
            label: formatDuration(totalMin),
        });

        return ticks;
    }

    function renderTimeline(calc) {
        const track = els.timelineTrack;
        track.replaceChildren();

        if (calc.clockTotalMin <= MINUTES_PER_DAY) {
            els.timelineTitle.textContent = calc.is24h
                ? 'Mapa visual do turno (24h completo)'
                : 'Mapa visual do turno (24h)';

            const dayNightIntervals = getNightIntervals(calc.nightStartMin, calc.nightEndMin, 0, MINUTES_PER_DAY);
            dayNightIntervals.forEach(([ns, ne]) => {
                const cs = Math.max(0, ns);
                const ce = Math.min(MINUTES_PER_DAY, ne);
                if (ce <= cs) return;
                const zone = document.createElement('div');
                zone.className = 'timeline-night-zone';
                zone.style.left = `${(cs / MINUTES_PER_DAY) * 100}%`;
                zone.style.width = `${((ce - cs) / MINUTES_PER_DAY) * 100}%`;
                track.appendChild(zone);
            });

            calc.segments.forEach(({ start, end, isNight }) => {
                let cursor = start;
                while (cursor < end) {
                    const modStart = ((cursor % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
                    const nextBoundary = cursor + (MINUTES_PER_DAY - modStart);
                    const sliceEnd = Math.min(end, nextBoundary);
                    const width = sliceEnd - cursor;

                    const seg = document.createElement('div');
                    seg.className = `timeline-seg ${isNight ? 'timeline-seg-night' : 'timeline-seg-day'}`;
                    seg.style.left = `${(modStart / MINUTES_PER_DAY) * 100}%`;
                    seg.style.width = `${(width / MINUTES_PER_DAY) * 100}%`;
                    seg.title = `${formatClockFromMin(modStart)}–${formatClockFromMin((modStart + width) % MINUTES_PER_DAY)} (${isNight ? 'Noturno' : 'Diurno'})`;
                    track.appendChild(seg);
                    cursor = sliceEnd;
                }
            });

            renderDynamicAxis(buildClockAxisTicks(calc.nightStartMin, calc.nightEndMin));
            return;
        }

        // Modo multi-dias (> 24h): projeta do início ao término do período
        els.timelineTitle.textContent = `Mapa visual do período (${formatDuration(calc.clockTotalMin)})`;
        const span = calc.endMin - calc.startMin;

        calc.segments.forEach(({ start, end, isNight }) => {
            const leftPct = ((start - calc.startMin) / span) * 100;
            const widthPct = ((end - start) / span) * 100;
            const seg = document.createElement('div');
            seg.className = `timeline-seg ${isNight ? 'timeline-seg-night' : 'timeline-seg-day'}`;
            seg.style.left = `${leftPct}%`;
            seg.style.width = `${widthPct}%`;
            const dayOffset = Math.floor((start - calc.startMin) / MINUTES_PER_DAY) + 1;
            seg.title = `Dia ${dayOffset} · ${formatClockFromMin(start)}–${formatClockFromMin(end)} (${isNight ? 'Noturno' : 'Diurno'})`;
            track.appendChild(seg);
        });

        renderDynamicAxis(buildMultiDayAxisTicks(calc.clockTotalMin));
    }

    /* -------------------- Renderização de Resultados -------------------- */

    function animateHeroValue(target) {
        if (counterAnimId) cancelAnimationFrame(counterAnimId);
        const start = lastNetDisplayed;
        const diff = target - start;
        if (Math.abs(diff) < 0.01) {
            els.heroNetValue.textContent = formatCurrency(target);
            lastNetDisplayed = target;
            return;
        }

        const duration = 260;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = start + diff * eased;
            els.heroNetValue.textContent = formatCurrency(current);
            if (progress < 1) {
                counterAnimId = requestAnimationFrame(step);
            } else {
                els.heroNetValue.textContent = formatCurrency(target);
                lastNetDisplayed = target;
                counterAnimId = null;
            }
        }

        counterAnimId = requestAnimationFrame(step);
    }

    function buildBreakdownRow(label, value, { formula = '', rowClass = '' } = {}) {
        const li = document.createElement('li');
        li.className = `breakdown-row ${rowClass}`.trim();

        const left = document.createElement('div');
        const spanLabel = document.createElement('span');
        spanLabel.className = 'breakdown-label';
        spanLabel.textContent = label;
        left.appendChild(spanLabel);

        if (formula) {
            const spanFormula = document.createElement('span');
            spanFormula.className = 'breakdown-formula';
            spanFormula.textContent = formula;
            left.appendChild(spanFormula);
        }

        const right = document.createElement('span');
        right.className = 'breakdown-value';
        right.textContent = value;

        li.append(left, right);
        return li;
    }

    function renderBreakdown(calc) {
        const list = els.breakdownList;
        list.replaceChildren();
        const { active } = calc;

        active.items.forEach((item) => {
            list.appendChild(
                buildBreakdownRow(item.label, formatCurrency(item.value), {
                    formula: item.formula,
                })
            );
        });

        list.appendChild(
            buildBreakdownRow('Subtotal bruto', formatCurrency(active.gross), {
                rowClass: 'breakdown-subtotal',
            })
        );

        if (active.method === 'HE') {
            list.appendChild(
                buildBreakdownRow(
                    `Imposto de Renda (${percentFmt.format(active.taxRate)}%)`,
                    `- ${formatCurrency(active.tax)}`,
                    {
                        formula: `${formatCurrency(active.gross)} × ${percentFmt.format(active.taxRate)}%`,
                        rowClass: 'breakdown-tax',
                    }
                )
            );
        } else {
            list.appendChild(
                buildBreakdownRow('Imposto de Renda', 'Isento (R$ 0,00)', {
                    rowClass: 'breakdown-exempt',
                })
            );
        }

        list.appendChild(
            buildBreakdownRow('Total líquido a receber', formatCurrency(active.net), {
                rowClass: 'breakdown-total',
            })
        );

        const avgFormula =
            active.method === 'HE'
                ? `${formatCurrency(active.net)} ÷ ${decimalFmt.format(calc.effectiveHoursDecimal)} h (Bruto: ${formatCurrency(calc.avgGrossPerHour)}/h)`
                : `${formatCurrency(active.net)} ÷ ${decimalFmt.format(calc.effectiveHoursDecimal)} h`;

        list.appendChild(
            buildBreakdownRow(
                active.method === 'HE' ? 'Média por hora trabalhada (líquida)' : 'Média por hora trabalhada',
                `${formatCurrency(calc.avgNetPerHour)}/h`,
                {
                    formula: avgFormula,
                    rowClass: 'breakdown-avg',
                }
            )
        );
    }

    function renderComparison(calc) {
        if (calc.isOnline) {
            els.compareTitle.textContent = 'Referência de valor por hora';
            els.compareBarsVdHe.hidden = true;
            els.compareOnlineRef.hidden = false;
            els.compareOnlineRef.replaceChildren();

            const cfg = calc.cfg;
            const heDayNet = round2(cfg.heBaseRate * (1 - cfg.heTaxRate / 100));
            const heNightNet = round2((cfg.heBaseRate + cfg.heNightRate) * (1 - cfg.heTaxRate / 100));

            const diffVsVdDay = round2(calc.avgNetPerHour - cfg.vdDayRate);
            els.compareWinnerPill.textContent =
                diffVsVdDay >= 0
                    ? `+${formatCurrency(diffVsVdDay)}/h vs VD diurno`
                    : `${formatCurrency(diffVsVdDay)}/h vs VD diurno`;

            const refs = [
                ['Seu Evento Particular (Online)', `${formatCurrency(calc.avgNetPerHour)}/h (isento)`],
                ['VD diurno (isento)', `${formatCurrency(cfg.vdDayRate)}/h`],
                ['VD noturno (isento)', `${formatCurrency(cfg.vdNightRate)}/h`],
                ['HE diurna (líq. pós-IR)', `${formatCurrency(heDayNet)}/h`],
                ['HE noturna (líq. pós-IR)', `${formatCurrency(heNightNet)}/h`],
            ];

            refs.forEach(([label, val]) => {
                const row = document.createElement('div');
                row.className = 'online-ref-row';
                const span = document.createElement('span');
                span.textContent = label;
                const strong = document.createElement('strong');
                strong.textContent = val;
                row.append(span, strong);
                els.compareOnlineRef.appendChild(row);
            });
            return;
        }

        els.compareTitle.textContent = 'Comparativo: VD vs Hora Extra';
        els.compareBarsVdHe.hidden = false;
        els.compareOnlineRef.hidden = true;

        const vdNet = calc.vdResult.net;
        const heNet = calc.heResult.net;
        const maxNet = Math.max(vdNet, heNet, 1);

        els.compareVdValue.textContent = formatCurrency(vdNet);
        els.compareHeValue.textContent = formatCurrency(heNet);
        els.compareVdFill.style.width = `${(vdNet / maxNet) * 100}%`;
        els.compareHeFill.style.width = `${(heNet / maxNet) * 100}%`;

        els.compareVdBtn.classList.toggle('is-selected', calc.method === 'VD');
        els.compareHeBtn.classList.toggle('is-selected', calc.method === 'HE');

        const diff = round2(heNet - vdNet);
        if (Math.abs(diff) < 0.01) {
            els.compareWinnerPill.textContent = 'Valores equivalentes';
        } else if (diff > 0) {
            els.compareWinnerPill.textContent = `HE rende +${formatCurrency(diff)}`;
        } else {
            els.compareWinnerPill.textContent = `VD rende +${formatCurrency(Math.abs(diff))}`;
        }
    }

    function updateCalculation({ pulse = false, savePreset = false } = {}) {
        const cfg = readConfigFromInputs();
        updateMethodCardLabels(cfg);
        saveJSON(STORAGE_KEY_CONFIG, cfg);

        const method = getSelectedMethod();
        const isOnline = method === 'ONLINE';

        els.periodInputsBlock.hidden = isOnline;
        els.onlineInputsBlock.hidden = !isOnline;
        els.hoursDistributionCard.hidden = isOnline;

        let calc;
        if (isOnline) {
            calc = calculateOnline(els.onlineAmount.value, els.onlineHours.value, cfg);
        } else {
            renderPresets();
            calc = calculatePeriod(
                {
                    mode: periodMode,
                    startTime: els.startTime.value,
                    endTime: els.endTime.value,
                    allow24h: els.allow24hToggle.checked,
                    startDateTime: els.startDateTime.value,
                    endDateTime: els.endDateTime.value,
                },
                method,
                cfg
            );
        }

        if (calc.error) {
            lastCalculation = null;
            els.btnAddHistory.disabled = true;
            els.resultsPanel.classList.add('is-stale');

            if (isOnline) {
                els.onlineFormError.textContent = calc.error;
                els.onlineFormError.hidden = false;
                els.onlineDurationBadge.textContent = 'Dados inválidos';
                els.onlineRatePreview.textContent = 'Média: —';
            } else {
                els.formError.textContent = calc.error;
                els.formError.hidden = false;
                els.shiftDurationBadge.textContent = 'Período inválido';
                els.overnightBadge.hidden = true;
            }
            return;
        }

        lastCalculation = calc;
        els.formError.hidden = true;
        els.onlineFormError.hidden = true;
        els.btnAddHistory.disabled = false;
        els.resultsPanel.classList.remove('is-stale');

        // Atualiza atalhos recentes apenas em confirmações no modo simples
        if (savePreset && !isOnline && periodMode === 'simple') {
            recordRecentPreset(els.startTime.value, els.endTime.value, calc.is24h);
        }

        // Hero
        els.heroCard.classList.toggle('is-he', method === 'HE');
        els.heroCard.classList.toggle('is-online', method === 'ONLINE');

        if (method === 'HE') {
            els.heroMethodBadge.textContent = 'Hora Extra (HE)';
            els.heroTaxBadge.textContent = `IR de ${percentFmt.format(calc.active.taxRate)}%`;
        } else if (method === 'ONLINE') {
            els.heroMethodBadge.textContent = 'Evento Particular (Online)';
            els.heroTaxBadge.textContent = 'Isento de IR';
        } else {
            els.heroMethodBadge.textContent = 'Evento (VD)';
            els.heroTaxBadge.textContent = 'Isento de IR';
        }

        animateHeroValue(calc.active.net);
        els.heroGrossValue.textContent = formatCurrency(calc.active.gross);
        els.heroTaxValue.textContent = method === 'HE' ? `- ${formatCurrency(calc.active.tax)}` : 'R$ 0,00';
        els.heroAvgValue.textContent = `${formatCurrency(calc.avgNetPerHour)}/h`;

        if (pulse) {
            els.heroCard.classList.remove('pulse');
            void els.heroCard.offsetWidth;
            els.heroCard.classList.add('pulse');
        }

        if (isOnline) {
            els.onlineDurationBadge.textContent = `${formatDuration(calc.effectiveTotalMin)} informadas`;
            els.onlineRatePreview.textContent = `Média: ${formatCurrency(calc.avgNetPerHour)}/h`;
        } else {
            const breakSuffix = cfg.breakMinutes > 0 ? ` (${formatDuration(cfg.breakMinutes)} intervalo)` : '';
            els.shiftDurationBadge.textContent = `${formatDuration(calc.effectiveTotalMin)} trabalhadas${breakSuffix}`;

            if (calc.isMultiDay) {
                els.overnightBadge.hidden = false;
                els.overnightBadge.textContent = `Período estendido (${decimalFmt.format(calc.clockTotalMin / MINUTES_PER_DAY)} dias)`;
            } else if (calc.is24h) {
                els.overnightBadge.hidden = false;
                els.overnightBadge.textContent = 'Turno completo de 24h';
            } else if (calc.overnight) {
                els.overnightBadge.hidden = false;
                els.overnightBadge.textContent = 'Cruza a meia-noite (+1 dia)';
            } else {
                els.overnightBadge.hidden = true;
            }

            renderTimeline(calc);

            const dayPct = calc.effectiveTotalMin > 0 ? (calc.effectiveDayMin / calc.effectiveTotalMin) * 100 : 0;
            const nightPct = 100 - dayPct;
            els.nightWindowNote.textContent = `Noturno: ${cfg.nightStart.replace(':', 'h')} – ${cfg.nightEnd.replace(':', 'h')}`;
            els.splitDayBar.style.width = `${dayPct.toFixed(2)}%`;
            els.splitNightBar.style.width = `${nightPct.toFixed(2)}%`;

            els.metricTotalHours.textContent = formatDuration(calc.effectiveTotalMin);
            els.metricTotalDecimal.textContent = `${decimalFmt.format(calc.effectiveHoursDecimal)} h`;
            els.metricDayHours.textContent = formatDuration(calc.effectiveDayMin);
            els.metricDayPct.textContent = `${percentFmt.format(dayPct)}% do turno`;
            els.metricNightHours.textContent = formatDuration(calc.effectiveNightMin);
            els.metricNightPct.textContent = `${percentFmt.format(nightPct)}% do turno`;

            if (cfg.reducedNightHour && calc.effectiveNightMin > 0) {
                els.reducedHourNote.hidden = false;
                els.reducedHourNote.textContent =
                    `Hora noturna reduzida ativa (52min30s): ${decimalFmt.format(calc.effectiveNightMin / 60)} h relógio equivalem a ${decimalFmt.format(calc.paidNightHours)} h noturnas pagas.`;
            } else {
                els.reducedHourNote.hidden = true;
            }
        }

        els.breakdownPeriod.textContent = calc.periodLabel;
        renderBreakdown(calc);
        renderComparison(calc);
    }

    /* -------------------- Histórico / Extrato -------------------- */

    function addCurrentToHistory() {
        if (!lastCalculation) return;
        if (!lastCalculation.isOnline && periodMode === 'simple') {
            recordRecentPreset(els.startTime.value, els.endTime.value, lastCalculation.is24h);
        }

        const label = els.serviceLabel.value.trim() || `Serviço #${history.length + 1}`;
        const date = els.serviceDate.value || getLocalDateISO();

        const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            label,
            date,
            method: lastCalculation.method,
            startStr: lastCalculation.startStr,
            endStr: lastCalculation.endStr,
            periodLabel: lastCalculation.periodLabel,
            overnight: Boolean(lastCalculation.overnight),
            effectiveTotalMin: lastCalculation.effectiveTotalMin,
            effectiveDayMin: lastCalculation.effectiveDayMin,
            effectiveNightMin: lastCalculation.effectiveNightMin,
            gross: lastCalculation.active.gross,
            tax: lastCalculation.active.tax,
            net: lastCalculation.active.net,
        };

        history.unshift(entry);
        saveJSON(STORAGE_KEY_HISTORY, history);
        renderHistory();
        els.serviceLabel.value = '';
        showToast('Serviço salvo no extrato!');
    }

    function removeHistoryItem(id) {
        history = history.filter((item) => item.id !== id);
        saveJSON(STORAGE_KEY_HISTORY, history);
        renderHistory();
        showToast('Serviço removido do extrato.');
    }

    function clearHistory() {
        if (history.length === 0) return;
        const confirmed = window.confirm('Deseja realmente limpar todos os serviços do extrato?');
        if (!confirmed) return;
        history = [];
        saveJSON(STORAGE_KEY_HISTORY, history);
        renderHistory();
        showToast('Extrato limpo.');
    }

    function renderHistory() {
        const hasItems = history.length > 0;
        els.historySummary.hidden = !hasItems;
        els.historyTableWrap.hidden = !hasItems;
        els.historyEmptyState.hidden = hasItems;
        els.btnExportCsv.disabled = !hasItems;
        els.btnClearHistory.disabled = !hasItems;

        els.historyTableBody.replaceChildren();

        if (!hasItems) return;

        let totalMin = 0;
        let totalGross = 0;
        let totalTax = 0;
        let totalNet = 0;

        history.forEach((item) => {
            totalMin += Number(item.effectiveTotalMin) || 0;
            totalGross = round2(totalGross + (Number(item.gross) || 0));
            totalTax = round2(totalTax + (Number(item.tax) || 0));
            totalNet = round2(totalNet + (Number(item.net) || 0));

            const tr = document.createElement('tr');

            const tdLabel = document.createElement('td');
            const strongLabel = document.createElement('strong');
            strongLabel.textContent = item.label;
            tdLabel.appendChild(strongLabel);

            const tdDate = document.createElement('td');
            tdDate.textContent = formatDateBR(item.date);

            const tdMethod = document.createElement('td');
            const pill = document.createElement('span');
            if (item.method === 'HE') {
                pill.className = 'method-pill method-pill-he';
                pill.textContent = 'Hora Extra';
            } else if (item.method === 'ONLINE') {
                pill.className = 'method-pill method-pill-online';
                pill.textContent = 'Online';
            } else {
                pill.className = 'method-pill method-pill-vd';
                pill.textContent = 'Evento VD';
            }
            tdMethod.appendChild(pill);

            const tdPeriod = document.createElement('td');
            tdPeriod.textContent =
                item.periodLabel ||
                `${item.startStr}–${item.endStr}${item.overnight ? ' (+1d)' : ''}`;

            const tdHours = document.createElement('td');
            tdHours.className = 'num';
            tdHours.textContent = formatDuration(item.effectiveTotalMin);
            if (item.method !== 'ONLINE') {
                const subHours = document.createElement('span');
                subHours.className = 'sub-detail';
                subHours.textContent = `${formatDuration(item.effectiveDayMin)} D · ${formatDuration(item.effectiveNightMin)} N`;
                tdHours.appendChild(subHours);
            }

            const tdGross = document.createElement('td');
            tdGross.className = 'num';
            tdGross.textContent = formatCurrency(item.gross);

            const tdTax = document.createElement('td');
            tdTax.className = 'num';
            tdTax.textContent = item.tax > 0 ? `- ${formatCurrency(item.tax)}` : 'Isento';

            const tdNet = document.createElement('td');
            tdNet.className = 'num';
            const netStrong = document.createElement('strong');
            netStrong.textContent = formatCurrency(item.net);
            tdNet.appendChild(netStrong);

            const tdAction = document.createElement('td');
            tdAction.className = 'actions-col';
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'row-delete-btn';
            delBtn.title = 'Remover serviço';
            delBtn.setAttribute('aria-label', `Remover ${item.label}`);
            delBtn.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
            delBtn.addEventListener('click', () => removeHistoryItem(item.id));
            tdAction.appendChild(delBtn);

            tr.append(tdLabel, tdDate, tdMethod, tdPeriod, tdHours, tdGross, tdTax, tdNet, tdAction);
            els.historyTableBody.appendChild(tr);
        });

        els.sumCount.textContent = String(history.length);
        els.sumHours.textContent = formatDuration(totalMin);
        els.sumGross.textContent = formatCurrency(totalGross);
        els.sumTax.textContent = formatCurrency(totalTax);
        els.sumNet.textContent = formatCurrency(totalNet);
    }

    /* -------------------- Exportação CSV e Backup/Restauração JSON -------------------- */

    function escapeCsvCell(value) {
        let str = String(value ?? '');
        if (/^[=+\-@\t\r]/.test(str)) {
            str = `'${str}`;
        }
        return `"${str.replace(/"/g, '""')}"`;
    }

    function downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    function exportCsv() {
        if (history.length === 0) return;
        const headers = [
            'Serviço',
            'Data',
            'Método',
            'Período',
            'Horas Totais',
            'Horas Diurnas',
            'Horas Noturnas',
            'Bruto (R$)',
            'IR (R$)',
            'Líquido (R$)',
            'Média/h (R$)',
        ];

        const methodLabel = (m) => {
            if (m === 'HE') return 'Hora Extra (HE)';
            if (m === 'ONLINE') return 'Evento Particular (Online)';
            return 'Evento (VD)';
        };

        const rows = history.map((item) => {
            const hrs = item.effectiveTotalMin / 60;
            const avg = hrs > 0 ? round2(item.net / hrs) : 0;
            return [
                item.label,
                formatDateBR(item.date),
                methodLabel(item.method),
                item.periodLabel || `${item.startStr}–${item.endStr}${item.overnight ? ' (+1d)' : ''}`,
                decimalFmt.format(hrs),
                item.method === 'ONLINE' ? '—' : decimalFmt.format(item.effectiveDayMin / 60),
                item.method === 'ONLINE' ? '—' : decimalFmt.format(item.effectiveNightMin / 60),
                decimalFmt.format(item.gross),
                decimalFmt.format(item.tax),
                decimalFmt.format(item.net),
                decimalFmt.format(avg),
            ];
        });

        const csvLines = [headers, ...rows].map((line) => line.map(escapeCsvCell).join(';')).join('\r\n');
        downloadFile(`\uFEFF${csvLines}`, `extrato-remuneracao-${getLocalDateISO()}.csv`, 'text/csv;charset=utf-8;');
        showToast('Extrato exportado em CSV.');
    }

    function exportJsonBackup() {
        const payload = {
            app: 'calculadora-remuneracao',
            version: 2,
            exportedAt: new Date().toISOString(),
            config: readConfigFromInputs(),
            recentPresets,
            history,
        };
        const json = JSON.stringify(payload, null, 2);
        downloadFile(json, `backup-remuneracao-${getLocalDateISO()}.json`, 'application/json;charset=utf-8;');
        showToast('Backup JSON baixado!');
    }

    function isValidHistoryEntry(item) {
        if (!item || typeof item !== 'object') return false;
        const validMethods = ['VD', 'HE', 'ONLINE'];
        return (
            validMethods.includes(item.method) &&
            Number.isFinite(Number(item.effectiveTotalMin)) &&
            Number.isFinite(Number(item.gross)) &&
            Number.isFinite(Number(item.tax)) &&
            Number.isFinite(Number(item.net))
        );
    }

    function sanitizeHistoryEntry(item) {
        return {
            id: typeof item.id === 'string' && item.id ? item.id : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            label: typeof item.label === 'string' ? item.label.slice(0, 60) : 'Serviço restaurado',
            date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : getLocalDateISO(),
            method: item.method,
            startStr: typeof item.startStr === 'string' ? item.startStr : '',
            endStr: typeof item.endStr === 'string' ? item.endStr : '',
            periodLabel: typeof item.periodLabel === 'string' ? item.periodLabel : '',
            overnight: Boolean(item.overnight),
            effectiveTotalMin: Math.max(0, Number(item.effectiveTotalMin)),
            effectiveDayMin: Math.max(0, Number(item.effectiveDayMin) || 0),
            effectiveNightMin: Math.max(0, Number(item.effectiveNightMin) || 0),
            gross: round2(Math.max(0, Number(item.gross))),
            tax: round2(Math.max(0, Number(item.tax))),
            net: round2(Math.max(0, Number(item.net))),
        };
    }

    function handleImportJsonFile(event) {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || ''));
                if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.history)) {
                    throw new Error('Formato de backup inválido.');
                }

                const validHistory = parsed.history.filter(isValidHistoryEntry).map(sanitizeHistoryEntry);
                const confirmed = window.confirm(
                    `Restaurar ${validHistory.length} serviço(s) e configurações deste backup? Os dados atuais serão substituídos.`
                );
                if (!confirmed) return;

                history = validHistory;
                saveJSON(STORAGE_KEY_HISTORY, history);

                if (parsed.config && typeof parsed.config === 'object') {
                    const merged = { ...DEFAULT_CONFIG, ...parsed.config };
                    applyConfigToInputs(readSafeConfig(merged));
                    saveJSON(STORAGE_KEY_CONFIG, readConfigFromInputs());
                }

                if (Array.isArray(parsed.recentPresets)) {
                    const cleanedPresets = parsed.recentPresets.map(normalizePreset).filter(Boolean).slice(0, MAX_PRESETS);
                    if (cleanedPresets.length > 0) {
                        recentPresets = cleanedPresets;
                        saveJSON(STORAGE_KEY_PRESETS, recentPresets);
                    }
                }

                renderPresets();
                renderHistory();
                updateCalculation({ pulse: true });
                showToast(`Backup restaurado (${history.length} serviços)!`);
            } catch {
                showToast('Não foi possível ler o backup JSON.');
            }
        };
        reader.onerror = () => {
            showToast('Erro ao abrir o arquivo selecionado.');
        };
        reader.readAsText(file, 'utf-8');
    }

    function readSafeConfig(raw) {
        return {
            vdDayRate: sanitizeNonNegative(raw.vdDayRate, DEFAULT_CONFIG.vdDayRate),
            vdNightRate: sanitizeNonNegative(raw.vdNightRate, DEFAULT_CONFIG.vdNightRate),
            heBaseRate: sanitizeNonNegative(raw.heBaseRate, DEFAULT_CONFIG.heBaseRate),
            heNightRate: sanitizeNonNegative(raw.heNightRate, DEFAULT_CONFIG.heNightRate),
            heTaxRate: Math.min(100, sanitizeNonNegative(raw.heTaxRate, DEFAULT_CONFIG.heTaxRate)),
            nightStart: parseTimeToMinutes(raw.nightStart) !== null ? raw.nightStart : DEFAULT_CONFIG.nightStart,
            nightEnd: parseTimeToMinutes(raw.nightEnd) !== null ? raw.nightEnd : DEFAULT_CONFIG.nightEnd,
            breakMinutes: Math.min(4320, Math.round(sanitizeNonNegative(raw.breakMinutes, DEFAULT_CONFIG.breakMinutes))),
            reducedNightHour: Boolean(raw.reducedNightHour),
        };
    }

    /* -------------------- Multi-dias Atalhos -------------------- */

    function initMultiDayDefaults() {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0, 0);
        const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
        els.startDateTime.value = toDateTimeLocalValue(start);
        els.endDateTime.value = toDateTimeLocalValue(end);
    }

    function applyQuickMultiDuration(hours) {
        const start = parseDateTimeLocal(els.startDateTime.value) || new Date();
        if (!els.startDateTime.value) {
            els.startDateTime.value = toDateTimeLocalValue(start);
        }
        const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
        els.endDateTime.value = toDateTimeLocalValue(end);
        updateCalculation({ pulse: true });
    }

    /* -------------------- Eventos -------------------- */

    function bindEvents() {
        els.methodRadios.forEach((radio) => {
            radio.addEventListener('change', () => updateCalculation({ pulse: true }));
        });

        els.modeSimpleBtn.addEventListener('click', () => setPeriodMode('simple'));
        els.modeMultiBtn.addEventListener('click', () => setPeriodMode('multi'));

        // Live input recalculation
        [
            els.startTime,
            els.endTime,
            els.startDateTime,
            els.endDateTime,
            els.onlineAmount,
            els.nightStart,
            els.nightEnd,
            els.breakMinutes,
            els.reducedNightHour,
            els.rateVdDay,
            els.rateVdNight,
            els.rateHeBase,
            els.rateHeNight,
            els.rateHeTax,
        ].forEach((input) => {
            input.addEventListener('input', () => updateCalculation());
        });

        // Commit changes that update recent presets
        [els.startTime, els.endTime, els.allow24hToggle].forEach((input) => {
            input.addEventListener('change', () => updateCalculation({ savePreset: true }));
        });

        [
            els.startDateTime,
            els.endDateTime,
            els.onlineAmount,
            els.onlineHours,
            els.nightStart,
            els.nightEnd,
            els.breakMinutes,
            els.reducedNightHour,
            els.rateVdDay,
            els.rateVdNight,
            els.rateHeBase,
            els.rateHeNight,
            els.rateHeTax,
        ].forEach((input) => {
            input.addEventListener('change', () => updateCalculation());
        });

        els.quick24hBtn.addEventListener('click', () => applyQuickMultiDuration(24));
        els.quick36hBtn.addEventListener('click', () => applyQuickMultiDuration(36));
        els.quick48hBtn.addEventListener('click', () => applyQuickMultiDuration(48));

        // Bloqueia caracteres não inteiros e habilita stepper em Horas trabalhadas (Online)
        const sanitizeOnlineHours = () => {
            const raw = els.onlineHours.value;
            if (raw === '') return;
            const digitsOnly = raw.replace(/\D/g, '');
            if (digitsOnly !== raw) {
                els.onlineHours.value = digitsOnly;
            }
        };

        els.onlineHours.addEventListener('keydown', (event) => {
            if (['.', ',', 'e', 'E', '+', '-'].includes(event.key)) {
                event.preventDefault();
            }
        });

        els.onlineHours.addEventListener('paste', (event) => {
            const text = (event.clipboardData || window.clipboardData).getData('text');
            if (!/^\d+$/.test(text.trim())) {
                event.preventDefault();
                const digits = text.replace(/\D/g, '');
                if (digits) {
                    els.onlineHours.value = String(Math.max(1, Math.min(720, Number(digits))));
                    updateCalculation();
                }
            }
        });

        els.onlineHours.addEventListener('input', () => {
            sanitizeOnlineHours();
            updateCalculation();
        });

        els.onlineHours.addEventListener('blur', () => {
            const n = parseInt(els.onlineHours.value, 10);
            if (!Number.isFinite(n) || n < 1) {
                els.onlineHours.value = '1';
            } else if (n > 720) {
                els.onlineHours.value = '720';
            } else {
                els.onlineHours.value = String(n);
            }
            updateCalculation();
        });

        const stepOnlineHours = (delta) => {
            const current = parseInt(els.onlineHours.value, 10);
            const base = Number.isFinite(current) && current >= 1 ? current : 1;
            const next = Math.max(1, Math.min(720, base + delta));
            els.onlineHours.value = String(next);
            updateCalculation({ pulse: true });
        };

        els.onlineHoursDec.addEventListener('click', () => stepOnlineHours(-1));
        els.onlineHoursInc.addEventListener('click', () => stepOnlineHours(1));

        els.compareVdBtn.addEventListener('click', () => {
            setSelectedMethod('VD');
            updateCalculation({ pulse: true });
        });

        els.compareHeBtn.addEventListener('click', () => {
            setSelectedMethod('HE');
            updateCalculation({ pulse: true });
        });

        els.form.addEventListener('submit', (event) => {
            event.preventDefault();
            updateCalculation({ pulse: true, savePreset: true });
            if (lastCalculation && window.innerWidth <= 980) {
                els.resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });

        els.btnAddHistory.addEventListener('click', addCurrentToHistory);
        els.btnExportCsv.addEventListener('click', exportCsv);
        els.btnExportJson.addEventListener('click', exportJsonBackup);
        els.btnImportJson.addEventListener('click', () => els.importJsonInput.click());
        els.importJsonInput.addEventListener('change', handleImportJsonFile);
        els.btnClearHistory.addEventListener('click', clearHistory);
        els.btnPrint.addEventListener('click', () => window.print());
        els.btnTheme.addEventListener('click', toggleTheme);

        els.btnResetConfig.addEventListener('click', () => {
            applyConfigToInputs(DEFAULT_CONFIG);
            updateCalculation({ pulse: true });
            showToast('Valores padrão restaurados.');
        });
    }

    /* -------------------- Inicialização -------------------- */

    function init() {
        initTheme();
        initPWA();
        const savedCfg = loadJSON(STORAGE_KEY_CONFIG, null);
        const mergedCfg = savedCfg ? readSafeConfig({ ...DEFAULT_CONFIG, ...savedCfg }) : { ...DEFAULT_CONFIG };
        applyConfigToInputs(mergedCfg);
        els.serviceDate.value = getLocalDateISO();
        initMultiDayDefaults();
        bindEvents();
        renderPresets();
        updateCalculation();
        renderHistory();
    }

    init();
})();
