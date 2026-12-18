const moments = [
    { id: 'ontbijt', name: 'Ontbijt', hint: 'Een fijne start van je dag', icon: '☕' },
    { id: 'tussendoor-ochtend', name: 'Tussendoor', hint: 'Ochtend', icon: '🍎' },
    { id: 'lunch', name: 'Lunch', hint: 'Middag', icon: '🥪' },
    { id: 'tussendoor-middag', name: 'Tussendoor', hint: 'Middag', icon: '🍐' },
    { id: 'warme-maaltijd', name: 'Warme maaltijd', hint: 'Avondeten', icon: '🍲' },
    { id: 'tussendoor-avond', name: 'Tussendoor', hint: 'Avond', icon: '🍵' }
];

const stoolTypes = [
    { type: 1, title: 'Losse keutels', detail: 'Hard en moeilijk uit te scheiden' },
    { type: 2, title: 'Klonterige worst', detail: 'Als een worst, maar klonterig' },
    { type: 3, title: 'Gebarsten worst', detail: 'Als een worst met barstjes aan de buitenkant' },
    { type: 4, title: 'Gladde worst', detail: 'Glad en zacht' },
    { type: 5, title: 'Zachte keutels', detail: 'Zachte keutels met duidelijke randen' },
    { type: 6, title: 'Papierige ontlasting', detail: 'Zachte, papperige delen met niet-definieerbare randen' },
    { type: 7, title: 'Waterig', detail: 'Geen vaste stukjes, helemaal vloeibaar' }
];

const sessionStorageKey = 'eetdagboek-session-v1';
const isTestEnvironment = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
const isIosDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandaloneApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
const dateInput = document.getElementById('diary-date');
const historySelect = document.getElementById('history-select');
const mealList = document.getElementById('meal-list');
const notesInput = document.getElementById('day-notes');
const stoolTypesElement = document.getElementById('stool-types');
const saveStatus = document.getElementById('save-status');
const installScreen = document.getElementById('install-screen');
const diaryApp = document.getElementById('diary-app');
const authForm = document.getElementById('auth-form');
const authPassword = document.getElementById('auth-password');
const authStatus = document.getElementById('auth-status');
const showRegistrationButton = document.getElementById('show-registration-button');
const registrationForm = document.getElementById('registration-form');
const registrationStatus = document.getElementById('registration-status');
const registrationEnabledInput = document.getElementById('registration-enabled');
const registrationSettingStatus = document.getElementById('registration-setting-status');
const registrationSettingsSection = document.getElementById('registration-settings');
const loginLoading = document.getElementById('login-loading');
const logoutButton = document.getElementById('logout-button');
const adminPanel = document.getElementById('admin-panel');
const adminUserList = document.getElementById('admin-user-list');
const adminStatus = document.getElementById('admin-status');
const refreshAdminUsersButton = document.getElementById('refresh-admin-users');
const bugReportForm = document.getElementById('bug-report-form');
const bugReportStatus = document.getElementById('bug-report-status');
const bugAdminPanel = document.getElementById('bug-admin-panel');
const bugAdminList = document.getElementById('bug-admin-list');
const bugAdminStatus = document.getElementById('bug-admin-status');
const changeLogForm = document.getElementById('change-log-form');
const changeLogList = document.getElementById('change-log-list');
const changeLogStatus = document.getElementById('change-log-status');
const newChangesDialog = document.getElementById('new-changes-dialog');
const newChangesList = document.getElementById('new-changes-list');
const newChangesStatus = document.getElementById('new-changes-status');
const acknowledgeChangesButton = document.getElementById('acknowledge-changes-button');
const accountDisplayName = document.getElementById('account-display-name');
const accountDayCount = document.getElementById('account-day-count');
const generatedCodePanel = document.getElementById('generated-code-panel');
const generatedUserCode = document.getElementById('generated-user-code');
const generatedCodeHeading = document.getElementById('generated-code-heading');
const personalCodeSection = document.getElementById('personal-code-section');
const personalCodeForm = document.getElementById('personal-code-form');
const personalCodeStatus = document.getElementById('personal-code-status');
const accountStorageRow = document.getElementById('account-storage-row');
const pageTabs = Array.from(document.querySelectorAll('.page-tab'));
const pagePanels = Array.from(document.querySelectorAll('.tab-panel'));
const themeStorageKey = 'eetdagboek-theme-v1';
const themeSelect = document.getElementById('theme-select');
const systemThemeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
document.querySelectorAll('.ios-install-guide').forEach(guide => {
    guide.hidden = !isIosDevice || isStandaloneApp;
});
let activeDay = blankDay();
let activeDate = '';
let appStarted = false;
let savedDays = {};
let sessionToken = '';
let sessionRole = '';
let currentAccountName = '';
let pendingSaveTimer = null;
let pendingSave = null;
let saveQueue = Promise.resolve();
let saveRevision = 0;
let saveError = null;
let changeLog = isTestEnvironment ? [{
    id: 'test-change-1',
    title: 'Voorbeeldverandering',
    message: 'Dit is een tijdelijke voorbeeldupdate om de lijst met veranderingen te testen.',
    created_at: new Date().toISOString(),
    revision: 1,
    seen: true
}] : [];
let unreadChanges = [];
let editingChangeId = '';
let testUsers = isTestEnvironment ? [
    { id: 'test-user-1', name: 'Voorbeeldgebruiker' },
    { id: 'test-user-2', name: 'Testgebruiker 2' }
] : [];
let nextTestUserNumber = testUsers.length + 1;
let nextTestChangeNumber = 2;
let bugReports = isTestEnvironment ? [{
    id: 'test-bug-1',
    reporter_name: 'Voorbeeldgebruiker',
    title: 'Voorbeeld bug op Iphone',
    description: 'Na het resetten krijg je een wit scherm',
    status: 'open',
    created_at: new Date().toISOString(),
    fixed_at: null
}] : [];
let nextTestBugNumber = 2;

function getSavedThemePreference() {
    try {
        const value = localStorage.getItem(themeStorageKey);
        if (value === 'light' || value === 'dark' || value === 'auto') return value;
    } catch {}
    return 'auto';
}

function applyThemePreference(preference) {
    const validPref = (preference === 'light' || preference === 'dark' || preference === 'auto')
        ? preference
        : 'auto';
    const resolved = validPref === 'auto'
        ? (systemThemeMedia && systemThemeMedia.matches ? 'dark' : 'light')
        : validPref;

    document.documentElement.dataset.themePref = validPref;
    document.documentElement.dataset.theme = resolved;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', resolved === 'dark' ? '#0f1512' : '#f5f7f4');
    }

    if (themeSelect && themeSelect.value !== validPref) {
        themeSelect.value = validPref;
    }
}

applyThemePreference(getSavedThemePreference());

themeSelect?.addEventListener('change', () => {
    const nextPref = themeSelect.value;
    try {
        localStorage.setItem(themeStorageKey, nextPref);
    } catch {}
    applyThemePreference(nextPref);
});

systemThemeMedia?.addEventListener('change', () => {
    if (getSavedThemePreference() === 'auto') {
        applyThemePreference('auto');
    }
});

function formatBugDate(isoString) {
    return new Intl.DateTimeFormat('nl-NL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(isoString));
}

function makeBugListItem(bug) {
    const item = document.createElement('li');
    item.dataset.bugId = bug.id;

    const header = document.createElement('div');
    header.className = 'bug-report-header';

    const title = document.createElement('h3');
    title.textContent = bug.title || 'Bugmelding';

    const badge = document.createElement('span');
    badge.className = `bug-status bug-status-${bug.status}`;
    badge.textContent = bug.status === 'fixed' ? 'Gefixt' : 'Open';

    header.append(title, badge);

    const meta = document.createElement('p');
    meta.className = 'bug-report-meta';
    const reporter = bug.reporter_name ? `Door ${bug.reporter_name} · ` : '';
    meta.textContent = `${reporter}${formatBugDate(bug.created_at)}`;

    const description = document.createElement('p');
    description.textContent = bug.description;

    item.append(header, meta, description);

    if (bug.status !== 'fixed') {
        const button = document.createElement('button');
        button.className = 'button button-primary';
        button.type = 'button';
        button.dataset.fixBug = bug.id;
        button.textContent = 'Gefixt';
        item.appendChild(button);
    } else if (bug.fixed_at) {
        const fixedMeta = document.createElement('small');
        fixedMeta.textContent = `Opgelost op ${formatBugDate(bug.fixed_at)}`;
        item.appendChild(fixedMeta);
    }

    return item;
}

function renderBugReports() {
    if (!bugAdminList || !bugAdminStatus) return;
    bugAdminList.replaceChildren();
    const sorted = [...bugReports].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        return new Date(b.created_at) - new Date(a.created_at);
    });
    sorted.forEach(bug => bugAdminList.appendChild(makeBugListItem(bug)));
    const openCount = sorted.filter(bug => bug.status !== 'fixed').length;
    bugAdminStatus.textContent = sorted.length
        ? `${openCount} openstaand, ${sorted.length - openCount} opgelost.`
        : 'Er zijn nog geen bugs gemeld.';
}

function setLoginLoading(loading) {
    loginLoading.hidden = !loading;
    authForm.querySelector('button[type="submit"]').disabled = loading;
}

function updateAccountSummary() {
    accountDayCount.textContent = String(Object.keys(savedDays).length);
}

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function activatePageTab(tab) {
    const activePanelId = tab.getAttribute('aria-controls');
    pageTabs.forEach(item => {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
    });
    pagePanels.forEach(panel => {
        panel.hidden = panel.id !== activePanelId;
    });
    if (activePanelId === 'reminders-page') updateAccountSummary();
}

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function blankDay() {
    const meals = {};
    moments.forEach(moment => {
        meals[moment.id] = {
            time: '',
            food: '',
            drink: '',
            details: '',
            movement: '',
            symptoms: '',
            symptomScore: '',
            stoolType: null
        };
    });
    return { meals, notes: '', stoolType: null };
}

async function loadBugReports() {
    const result = await apiRequest('/api/bugs');
    if (!Array.isArray(result.bugs)) throw new Error('De bugmeldingen konden niet worden gelezen.');
    bugReports = result.bugs;
    renderBugReports();
}

async function apiRequest(path, options = {}) {
    if (isTestEnvironment) {
        throw new Error('API-verzoeken zijn uitgeschakeld in de lokale testomgeving.');
    }
    const headers = { 'Content-Type': 'application/json' };
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    const response = await fetch(path, {
        method: options.method || 'GET',
        headers,
        ...(options.body ? { body: options.body } : {})
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error('De server gaf een ongeldig antwoord terug.');
    }
    if (!response.ok) throw new Error(result.error || 'Het verzoek is mislukt.');
    return result;
}

function normalizeDay(savedDay) {
    const day = blankDay();
    if (!savedDay || typeof savedDay !== 'object') return day;
    moments.forEach(moment => {
        const savedMeal = savedDay.meals && savedDay.meals[moment.id];
        if (!savedMeal || typeof savedMeal !== 'object') return;
        ['time', 'food', 'drink', 'details', 'movement', 'symptoms', 'symptomScore'].forEach(field => {
            if (typeof savedMeal[field] === 'string') day.meals[moment.id][field] = savedMeal[field];
        });
        if (Number.isInteger(savedMeal.stoolType) && savedMeal.stoolType >= 1 && savedMeal.stoolType <= 7) {
            day.meals[moment.id].stoolType = savedMeal.stoolType;
        }
    });
    if (typeof savedDay.notes === 'string') day.notes = savedDay.notes;
    if (Number.isInteger(savedDay.stoolType) && savedDay.stoolType >= 1 && savedDay.stoolType <= 7) {
        day.stoolType = savedDay.stoolType;
    }
    return day;
}

function render() {
    mealList.innerHTML = moments.map(moment => {
        const meal = activeDay.meals[moment.id];
        return `
            <article class="meal-card">
                <header class="meal-header">
                    <span class="meal-icon" aria-hidden="true">${moment.icon}</span>
                    <div class="meal-title">
                        <h3>${moment.name}</h3>
                        <p>${moment.hint}</p>
                    </div>
                    <label class="time-field" for="time-${moment.id}">
                        Tijd
                        <input id="time-${moment.id}" data-meal="${moment.id}" data-field="time" type="time" value="${escapeHtml(meal.time)}">
                    </label>
                </header>
                <div class="meal-fields">
                    <div class="field">
                        <label for="food-${moment.id}">Wat en hoeveel heb je gegeten?</label>
                        <textarea id="food-${moment.id}" data-meal="${moment.id}" data-field="food" rows="2" placeholder="Bijvoorbeeld: 2 boterhammen met kaas">${escapeHtml(meal.food)}</textarea>
                    </div>
                    <div class="field">
                        <label for="drink-${moment.id}">Wat en hoeveel heb je gedronken?</label>
                        <textarea id="drink-${moment.id}" data-meal="${moment.id}" data-field="drink" rows="2" placeholder="Bijvoorbeeld: 1 glas water">${escapeHtml(meal.drink)}</textarea>
                    </div>
                    <div class="field">
                        <label for="details-${moment.id}">Bijzonderheden, bijvoorbeeld stress</label>
                        <textarea id="details-${moment.id}" data-meal="${moment.id}" data-field="details" rows="2" placeholder="Bijvoorbeeld: stress of menstruatie">${escapeHtml(meal.details)}</textarea>
                    </div>
                    <div class="field">
                        <label for="movement-${moment.id}">Beweging</label>
                        <textarea id="movement-${moment.id}" data-meal="${moment.id}" data-field="movement" rows="2" placeholder="Bijvoorbeeld: 30 minuten gefietst">${escapeHtml(meal.movement)}</textarea>
                    </div>
                    <div class="field symptom-fields">
                        <label for="symptoms-${moment.id}">Klachten</label>
                        <textarea id="symptoms-${moment.id}" data-meal="${moment.id}" data-field="symptoms" rows="2" placeholder="Bijvoorbeeld: buikpijn, misselijkheid">${escapeHtml(meal.symptoms)}</textarea>
                        <label class="score-label" for="symptom-score-${moment.id}">Ernst (0–10)</label>
                        <input id="symptom-score-${moment.id}" data-meal="${moment.id}" data-field="symptomScore" type="number" min="0" max="10" inputmode="numeric" placeholder="—" value="${escapeHtml(meal.symptomScore)}">
                    </div>
                    <div class="field stool-picker">
                        <span class="field-label">Ontlasting — kies een type</span>
                        <div class="meal-stool-types" role="group" aria-label="Ontlastingstype bij ${moment.name.toLowerCase()} ${moment.hint.toLowerCase()}">
                            ${stoolTypes.map(item => `
                                <button class="meal-stool-type${meal.stoolType === item.type ? ' selected' : ''}"
                                    type="button" data-meal="${moment.id}" data-stool-type="${item.type}"
                                    aria-label="Type ${item.type}: ${item.detail}" aria-pressed="${meal.stoolType === item.type}">
                                    <span class="stool-illustration" aria-hidden="true">${stoolIllustration(item.type)}</span>
                                    <span>${item.type}</span>
                                </button>
                            `).join('')}
                        </div>
                        <span class="stool-selected">${meal.stoolType
                            ? `Gekozen: type ${meal.stoolType} — ${stoolTypes[meal.stoolType - 1].detail}`
                            : 'Nog niets gekozen'}</span>
                    </div>
                </div>
            </article>
        `;
    }).join('');
    notesInput.value = activeDay.notes;
    renderStoolTypes();
    updateSummary();
}

function renderStoolTypes() {
    stoolTypesElement.innerHTML = stoolTypes.map(item => `
        <div class="stool-type">
            <span class="stool-illustration" aria-hidden="true">${stoolIllustration(item.type)}</span>
            <span class="stool-number">Type ${item.type}</span>
            <span class="stool-title">${item.title}</span>
            <span class="stool-detail">${item.detail}</span>
        </div>
    `).join('');
}

function stoolIllustration(type) {
    const drawings = {
        1: '<circle cx="18" cy="21" r="6"/><circle cx="32" cy="14" r="7"/><circle cx="47" cy="20" r="6"/><circle cx="61" cy="12" r="5"/>',
        2: '<circle cx="17" cy="19" r="8"/><circle cx="29" cy="14" r="8"/><circle cx="42" cy="17" r="9"/><circle cx="55" cy="14" r="8"/><circle cx="66" cy="20" r="7"/>',
        3: '<path d="M9 19 Q17 7 28 15 L38 11 Q49 8 56 15 L71 13 Q79 19 70 25 L18 26 Q8 25 9 19Z"/><path class="crack" d="M28 14l5 5-4 6m17-12-5 6 6 5m12-8-4 5"/>',
        4: '<path d="M8 21 Q15 13 27 16 Q43 19 56 15 Q69 12 76 18 Q75 23 62 23 L22 24 Q11 25 8 21Z"/>',
        5: '<path d="M15 22 Q12 17 20 14 Q28 12 31 19 Q31 24 24 25Z"/><path d="M38 18 Q40 10 48 13 Q57 16 53 22 Q46 27 40 23Z"/><path d="M61 22 Q58 16 65 14 Q73 14 74 20 Q73 25 66 25Z"/>',
        6: '<path d="M7 22 Q14 16 22 18 Q27 10 35 14 Q43 8 49 15 Q58 11 63 17 Q73 13 78 21 Q70 28 58 24 Q47 29 38 24 Q27 29 18 24 Q11 27 7 22Z"/>',
        7: '<path d="M6 22 Q12 17 19 20 Q27 14 35 19 Q43 13 51 18 Q60 14 67 19 Q74 17 80 22 Q75 27 64 25 Q55 29 44 25 Q33 29 22 25 Q12 28 6 22Z"/>'
    };
    const drawing = drawings[type] || '';
    return `<svg viewBox="0 0 86 34" focusable="false"><g fill="#9a6541" stroke="#805034" stroke-width="1">${drawing}</g></svg>`;
}

function collectDay() {
    const day = blankDay();
    mealList.querySelectorAll('[data-meal][data-field]').forEach(input => {
        day.meals[input.dataset.meal][input.dataset.field] = input.value;
    });
    moments.forEach(moment => {
        day.meals[moment.id].stoolType = activeDay.meals[moment.id].stoolType;
    });
    day.notes = notesInput.value;
    day.stoolType = activeDay.stoolType;
    return day;
}

function queueSave(date, day) {
    const revision = ++saveRevision;
    saveError = null;
    const normalizedDay = day ? normalizeDay(day) : null;
    const shouldDelete = isDayEmpty(normalizedDay);

    if (isTestEnvironment) {
        setSavedDayOrDelete(date, normalizedDay);
        saveStatus.textContent = 'Testmodus — niet opgeslagen';
        refreshHistory();
        return Promise.resolve(true);
    }

    saveQueue = saveQueue.then(async () => {
        if (shouldDelete) {
            // Pas aan als je backend een aparte DELETE-route heeft, bijv. /api/days/${date}
            await apiRequest('/api/days', {
                method: 'POST',
                body: JSON.stringify({ entries: [{ date, data: null, delete: true }] })
            });
            delete savedDays[date];
        } else {
            await apiRequest('/api/days', {
                method: 'POST',
                body: JSON.stringify({ entries: [{ date, data: normalizedDay }] })
            });
            savedDays[date] = normalizedDay;
        }

        if (revision === saveRevision && activeDate === date) {
            saveStatus.textContent = shouldDelete
                ? 'Lege dag niet opgeslagen'
                : 'Opgeslagen in de cloud';
            saveStatus.title = '';
            refreshHistory();
        }
    }).catch(error => {
        if (revision === saveRevision) {
            saveError = error;
            saveStatus.textContent = 'Opslaan mislukt';
            saveStatus.title = `Je wijzigingen konden niet in de cloud worden opgeslagen: ${error.message}`;
        }
        console.error('Eetdagboek kon niet in Supabase worden opgeslagen.', error);
    });
    return saveQueue.then(() => !saveError);
}

function scheduleSave() {
    activeDay = collectDay();
    updateSummary();
    const date = activeDate || dateInput.value;
    if (!isValidDate(date)) {
        saveStatus.textContent = 'Kies een geldige datum';
        return;
    }
    const isEmpty = isDayEmpty(activeDay);
    setSavedDayOrDelete(date, activeDay);
    if (isTestEnvironment) {
        pendingSave = null;
        window.clearTimeout(pendingSaveTimer);
        saveStatus.textContent = 'Testmodus — niet opgeslagen';
        saveStatus.title = 'Testgegevens bestaan alleen totdat je de pagina herlaadt.';
        refreshHistory();
        return;
    }
    pendingSave = { date, day: activeDay };
    saveRevision += 1;
    saveError = null;
    saveStatus.textContent = 'Wordt opgeslagen…';
    saveStatus.title = '';
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = window.setTimeout(() => {
        const pending = pendingSave;
        pendingSave = null;
        if (pending) queueSave(pending.date, pending.day);
    }, 500);
}

async function flushSave() {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
    if (pendingSave) {
        const pending = pendingSave;
        pendingSave = null;
        queueSave(pending.date, pending.day);
    }
    await saveQueue;
    return !saveError;
}

async function saveCurrentDay() {
    if (!activeDate) return true;
    activeDay = collectDay();
    setSavedDayOrDelete(activeDate, activeDay);
    if (isTestEnvironment) return true;
    pendingSave = { date: activeDate, day: activeDay };
    return flushSave();
}

function updateSummary() {
    const completed = moments.filter(moment => {
        const meal = activeDay.meals[moment.id];
        return meal.food.trim() || meal.drink.trim() || meal.details.trim() ||
            meal.movement.trim() || meal.symptoms.trim() || meal.stoolType;
    }).length;
    document.getElementById('completed-count').textContent = completed;
    document.getElementById('progress-bar').style.width = `${completed / moments.length * 100}%`;
}

function formatDate(dateString) {
    if (!dateString) return '';
    return new Intl.DateTimeFormat('nl-NL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(new Date(`${dateString}T00:00:00Z`));
}

function refreshHistory() {
    const dates = Object.keys(savedDays)
        .filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date))
        .sort()
        .reverse();
    const currentValue = historySelect.value;
    historySelect.innerHTML = '<option value="">Eerdere dagen bekijken</option>';
    dates.forEach(date => {
        const option = document.createElement('option');
        option.value = date;
        option.textContent = formatDate(date);
        historySelect.appendChild(option);
    });
    if (dates.includes(currentValue)) historySelect.value = currentValue;
}

async function loadDay(date) {
    try {
        if (!isValidDate(date)) throw new Error('Kies een geldige datum.');
        if (activeDate && activeDate !== date && !await saveCurrentDay()) {
            dateInput.value = activeDate;
            return;
        }
        const days = savedDays;
        const savedDay = Object.prototype.hasOwnProperty.call(days, date) ? days[date] : null;
        activeDay = normalizeDay(savedDay);
        activeDate = date;
        render();
        if (isTestEnvironment) {
            saveStatus.textContent = savedDay
                ? 'Testdag geladen — niet opgeslagen'
                : 'Nieuwe testdag — niet opgeslagen';
        } else {
            saveStatus.textContent = savedDay
                ? 'Dag uit de cloud geladen'
                : 'Nieuwe dag, nog niet opgeslagen';
        }
        saveStatus.title = '';
    } catch (error) {
        if (activeDate) dateInput.value = activeDate;
        saveStatus.textContent = 'Dag laden mislukt';
        saveStatus.title = error.message;
        console.error('Eetdagboek kon niet worden geladen.', error);
    }
}

async function createDay() {
    const date = dateInput.value;
    if (!isValidDate(date)) return;
    try {
        if (!await saveCurrentDay()) return;
        const days = savedDays;
        if (Object.prototype.hasOwnProperty.call(days, date)) {
            saveStatus.textContent = 'Deze dag bestaat al';
            await loadDay(date);
            return;
        }
        activeDay = blankDay();
        activeDate = date;
        delete savedDays[date];
        render();
        saveStatus.textContent = 'Nieuwe lege dag - nog niet opgeslagen';
        saveStatus.title = '';
        refreshHistory();
    } catch (error) {
        saveStatus.textContent = 'Dag aanmaken mislukt';
        saveStatus.title = error.message;
        console.error('Eetdagboek kon niet worden aangemaakt.', error);
    }
}

function isDayEmpty(day) {
    if (!day || typeof day !== 'object') return true;
    const normalized = normalizeDay(day);
    const hasMealContent = moments.some(moment => {
        const meal = normalized.meals[moment.id];
        return Boolean(
            meal.time.trim() ||
            meal.food.trim() ||
            meal.drink.trim() ||
            meal.details.trim() ||
            meal.movement.trim() ||
            meal.symptoms.trim() ||
            meal.symptomScore.trim() ||
            meal.stoolType !== null
        );
    });
    return !hasMealContent && !normalized.notes.trim() && normalized.stoolType === null;
}

function setSavedDayOrDelete(date, day) {
    if (isDayEmpty(day)) {
        delete savedDays[date];
        return null;
    }
    savedDays[date] = day;
    return day;
}

async function resetDay() {
    const date = activeDate || dateInput.value;
    if (!isValidDate(date)) return;

    const confirmed = window.confirm(
        `Weet je zeker dat je ${formatDate(date)} wil resetten?`
    );
    if(!confirmed) return;

    try {
        window.clearTimeout(pendingSaveTimer);
        pendingSaveTimer = null;
        pendingSave = null;

        activeDate = date;
        activeDay = blankDay();
        savedDays[date] = activeDay;
        render();
        refreshHistory();

        saveStatus.textContent = 'Dag word gereset...';
        saveStatus.title = '';
        await queueSave(date, activeDay);
    } catch (error) {
        saveStatus.textContent = 'Dag resetten mislukt';
        saveStatus.title = error.message;
        console.error('Eetdaboek kon niet worden gereset.');
    }
}

function plainTextOverview() {
    const filledMeals = moments.filter(moment => {
        const meal = activeDay.meals[moment.id];
        return meal.food.trim() || meal.drink.trim() || meal.details.trim() ||
            meal.movement.trim() || meal.symptoms.trim() || meal.stoolType;
    }).length;
    const entries = moments.map(moment => {
        const meal = activeDay.meals[moment.id];
        const stool = stoolTypes.find(item => item.type === meal.stoolType);
        const time = meal.time ? ` — ${meal.time.replace(':', '.')}` : '';
        return [
            `${moment.name}${moment.hint ? ` (${moment.hint})` : ''}${time}`,
            `Gegeten: ${meal.food.trim() || '—'}`,
            `Gedronken: ${meal.drink.trim() || '—'}`,
            `Bijzonderheden: ${meal.details.trim() || '—'}`,
            `Beweging: ${meal.movement.trim() || '—'}`,
            `Ontlasting: ${stool ? `type ${stool.type} — ${stool.detail}` : '—'}`,
            `Klachten: ${meal.symptoms.trim() || '—'}${meal.symptomScore ? ` (ernst ${meal.symptomScore}/10)` : ''}`
        ].join('\n');
    });
    const totals = [
        `Ingevulde eetmomenten: ${filledMeals} van ${moments.length}`,
        `Ontlastingstypes ingevuld: ${moments.filter(moment => activeDay.meals[moment.id].stoolType).length}`,
        `Klachtenmomenten: ${moments.filter(moment => activeDay.meals[moment.id].symptoms.trim()).length}`
    ];
    const legacyStool = stoolTypes.find(item => item.type === activeDay.stoolType);
    if (legacyStool) totals.push(`Ontlasting (dagnotitie): type ${legacyStool.type} — ${legacyStool.detail}`);

    return [
        'EET- EN KLACHTENDAGBOEK',
        `Dag en datum: ${formatDate(dateInput.value)}`,
        '',
        ...entries.flatMap(entry => [entry, '']),
        'TOTAAL',
        ...totals,
        '',
        'Notities over de dag:',
        activeDay.notes.trim() || '—'
    ].join('\n');
}

async function copyOverview() {
    const preview = document.getElementById('copy-preview');
    const textArea = document.getElementById('copy-text');
    const status = document.getElementById('copy-status');
    textArea.value = plainTextOverview();
    preview.hidden = false;

    try {
        if (!navigator.clipboard || !window.isSecureContext) {
            throw new Error('Klembordtoegang is niet beschikbaar.');
        }
        await navigator.clipboard.writeText(textArea.value);
        status.textContent = 'Gekopieerd. Je kunt de tekst nu plakken in een e-mail of document.';
    } catch {
        textArea.focus();
        textArea.select();
        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch {
            copied = false;
        }
        status.textContent = copied
            ? 'Gekopieerd. Je kunt de tekst nu plakken in een e-mail of document.'
            : 'Kopiëren lukt niet automatisch. Selecteer de tekst en kies Kopieer.';
    }
    preview.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function openDocument() {
    const exportWindow = window.open('about:blank', '_blank');
    if (!exportWindow) {
        saveStatus.textContent = 'Sta pop-ups toe om het overzicht te openen';
        return;
    }
    if (!await saveCurrentDay()) {
        exportWindow.close();
        return;
    }
    const exportUrl = new URL('export.html', document.baseURI);
    exportUrl.searchParams.set('date', dateInput.value);
    exportWindow.location.href = exportUrl.href;
}

const pageQuery = new URLSearchParams(location.search);
const requestedDate = pageQuery.get('date');
dateInput.value = isValidDate(requestedDate)
    ? requestedDate
    : localDateString(new Date());

mealList.addEventListener('input', scheduleSave);
mealList.addEventListener('change', scheduleSave);
notesInput.addEventListener('input', scheduleSave);
mealList.addEventListener('click', event => {
    const button = event.target.closest('[data-meal][data-stool-type]');
    if (!button) return;
    const meal = activeDay.meals[button.dataset.meal];
    const selectedType = Number(button.dataset.stoolType);
    meal.stoolType = meal.stoolType === selectedType ? null : selectedType;
    render();
    scheduleSave();
});
dateInput.addEventListener('change', () => loadDay(dateInput.value));
historySelect.addEventListener('change', () => {
    if (!historySelect.value) return;
    dateInput.value = historySelect.value;
    loadDay(historySelect.value);
});
document.getElementById('new-day-button').addEventListener('click', createDay);
document.getElementById('reset-day-button').addEventListener('click', resetDay);
document.getElementById('copy-button').addEventListener('click', copyOverview);
document.getElementById('copy-again-button').addEventListener('click', copyOverview);
document.getElementById('close-copy-button').addEventListener('click', () => {
    document.getElementById('copy-preview').hidden = true;
});
document.getElementById('open-document-button').addEventListener('click', openDocument);
pageTabs.forEach(tab => {
    tab.addEventListener('click', () => activatePageTab(tab));
    tab.addEventListener('keydown', event => {
        const availableTabs = pageTabs.filter(item => !item.hidden);
        const index = availableTabs.indexOf(tab);
        let nextIndex = -1;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % availableTabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index + availableTabs.length - 1) % availableTabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = availableTabs.length - 1;
        if (nextIndex < 0) return;
        event.preventDefault();
        const nextTab = availableTabs[nextIndex];
        activatePageTab(nextTab);
        nextTab.focus();
    });
});
bugReportForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const titleInput = document.getElementById('bug-title');
    const descriptionInput = document.getElementById('bug-description');
    const button = bugReportForm.querySelector('button[type="submit"]');
    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    if (!title || !description) {
        bugReportStatus.textContent = 'Vul een korte samenvatting en beschrijving in.';
        (!title ? titleInput : descriptionInput).focus();
        return;
    }

    button.disabled = true;
    bugReportStatus.textContent = 'Bug wordt verstuurd…';
    try {
        if (isTestEnvironment) {
            bugReports.unshift({
                id: `test-bug-${nextTestBugNumber++}`,
                reporter_name: currentAccountName || 'Testgebruiker',
                title,
                description,
                status: 'open',
                created_at: new Date().toISOString(),
                fixed_at: null
            });
            renderBugReports();
            bugReportStatus.textContent = 'Testbug gemeld (alleen zichtbaar in deze sessie).';
        } else {
            await apiRequest('/api/bugs', {
                method: 'POST',
                body: JSON.stringify({
                    title,
                    description,
                    pageUrl: `${location.origin}${location.pathname}`,
                    userAgent: navigator.userAgent
                })
            });
            bugReportStatus.textContent = 'Bedankt! Je melding staat nu bij de beheerder.';
            if (sessionRole === 'admin') await loadBugReports();
        }
        bugReportForm.reset();
    } catch (error) {
        bugReportStatus.textContent = `Melden mislukt: ${error.message}`;
        console.error('Bug kon niet worden gemeld.', error);
    } finally {
        button.disabled = false;
    }
});

bugAdminList?.addEventListener('click', async event => {
    const button = event.target.closest('[data-fix-bug]');
    if (!button) return;
    const bugId = button.dataset.fixBug;
    button.disabled = true;
    bugAdminStatus.textContent = 'Bug wordt als gefixt gemarkeerd…';
    try {
        if (isTestEnvironment) {
            bugReports = bugReports.map(bug => bug.id === bugId
                ? { ...bug, status: 'fixed', fixed_at: new Date().toISOString() }
                : bug);
            renderBugReports();
            bugAdminStatus.textContent = 'Gemarkeerd als gefixt (testmodus).';
            return;
        }
        await apiRequest(`/api/bugs?id=${encodeURIComponent(bugId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'fixed' })
        });
        await loadBugReports();
        bugAdminStatus.textContent = 'Bug gemarkeerd als gefixt.';
    } catch (error) {
        button.disabled = false;
        bugAdminStatus.textContent = `Bijwerken mislukt: ${error.message}`;
        console.error('Bug kon niet als gefixt worden gemarkeerd.', error);
    }
});
authForm.addEventListener('submit', async event => {
    event.preventDefault();
    authStatus.textContent = '';
    const submitButton = authForm.querySelector('button[type="submit"]');
    setLoginLoading(true);
    try {
        if (isTestEnvironment) {
            await new Promise(resolve => window.setTimeout(resolve, 500));
            sessionRole = 'test';
            authPassword.value = '';
            authStatus.textContent = '';
            await showDiaryApp('Testgebruiker');
            return;
        }
        const result = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ code: authPassword.value })
        });
        sessionToken = result.token;
        sessionRole = result.role;
        localStorage.setItem(sessionStorageKey, sessionToken);
        authPassword.value = '';
        authStatus.textContent = '';
        await showDiaryApp(result.name);
    } catch (error) {
        setLoginLoading(false);
        authStatus.textContent = error.message;
        authPassword.select();
        console.error('Inloggen is mislukt.', error);
    } finally {
        submitButton.disabled = false;
    }
});

logoutButton.addEventListener('click', async () => {
    if (!await saveCurrentDay() &&
        !window.confirm('Je laatste wijzigingen zijn niet opgeslagen. Wil je toch uitloggen?')) return;
    if (!isTestEnvironment) localStorage.removeItem(sessionStorageKey);
    sessionToken = '';
    sessionRole = '';
    appStarted = false;
    editingChangeId = '';
    diaryApp.hidden = true;
    installScreen.hidden = false;
    loginLoading.hidden = true;
    logoutButton.hidden = true;
    adminPanel.hidden = true;
    generatedCodePanel.hidden = true;
    generatedUserCode.textContent = '';
    adminUserList.replaceChildren();
    savedDays = {};
    activeDate = '';
    activeDay = blankDay();
    render();
    refreshHistory();
    document.getElementById('diary-tab').hidden = false;
    activatePageTab(document.getElementById('diary-tab'));
    authStatus.textContent = isTestEnvironment
        ? 'Terug naar het testinlogscherm. Vernieuwen wist testgegevens.'
        : 'Je bent uitgelogd.';
});

async function startApp() {
    try {
        if (isTestEnvironment) {
            savedDays = {};
            await loadDay(dateInput.value);
            refreshHistory();
            saveStatus.textContent = 'Testmodus — niet opgeslagen';
            return;
        }
        const result = await apiRequest('/api/days');
        savedDays = {};
        result.entries.forEach(entry => {
            const normalized = normalizeDay(entry.data);
            if (!isDayEmpty(normalized)) {
                savedDays[entry.date] = normalized;
            }
        });
        await loadDay(dateInput.value);
        refreshHistory();
    } catch (error) {
        saveStatus.textContent = 'Dagboek laden mislukt';
        saveStatus.title = `De gegevens konden niet uit Supabase worden gelezen: ${error.message}`;
        console.error('Eetdagboek kon niet uit Supabase worden geladen.', error);
        throw error;
    }
}

async function loadAdminUsers() {
    const result = await apiRequest('/api/admin/users');
    adminUserList.replaceChildren();
    result.users.forEach(user => {
        const item = document.createElement('li');
        const details = document.createElement('span');
        details.textContent = `${user.name}${user.approved ? '' : ' — wacht op goedkeuring'}${user.active ? '' : ' — ingetrokken'}`;
        item.appendChild(details);
        const actions = document.createElement('div');
        actions.className = 'admin-user-actions';
        if (user.active && !user.approved) {
            const approveButton = document.createElement('button');
            approveButton.className = 'button button-primary';
            approveButton.type = 'button';
            approveButton.dataset.approveUser = user.id;
            approveButton.textContent = 'Goedkeuren';
            actions.appendChild(approveButton);
        }
        const renameButton = document.createElement('button');
        renameButton.className = 'button button-secondary';
        renameButton.type = 'button';
        renameButton.dataset.renameUser = user.id;
        renameButton.dataset.userName = user.name;
        renameButton.textContent = 'Naam wijzigen';
        actions.appendChild(renameButton);
        if (user.active) {
            const codeButton = document.createElement('button');
            codeButton.className = 'button button-secondary';
            codeButton.type = 'button';
            codeButton.dataset.resetUserCode = user.id;
            codeButton.textContent = 'Login code wijzigen';
            actions.appendChild(codeButton);
            const button = document.createElement('button');
            button.className = 'button button-secondary';
            button.type = 'button';
            button.dataset.revokeUser = user.id;
            button.textContent = 'Intrekken';
            actions.appendChild(button);
        } else {
            const deleteButton = document.createElement('button');
            deleteButton.className = 'button button-secondary';
            deleteButton.type = 'button';
            deleteButton.dataset.deleteUser = user.id;
            deleteButton.dataset.userName = user.name;
            deleteButton.textContent = 'Verwijderen';
            actions.appendChild(deleteButton);
        }
        item.appendChild(actions);
        adminUserList.appendChild(item);
    });
}

async function loadRegistrationAvailability() {
    const result = await apiRequest('/api/auth/register');
    if (typeof result.enabled !== 'boolean') {
        throw new Error('De registratie-instelling kon niet worden gelezen.');
    }
    setRegistrationAvailability(result.enabled);
}

function setRegistrationAvailability(enabled) {
    showRegistrationButton.hidden = !enabled;
    if (!enabled) {
        registrationForm.hidden = true;
        authForm.hidden = false;
    }
}

async function loadRegistrationSetting() {
    registrationEnabledInput.disabled = true;
    const result = await apiRequest('/api/admin/registration');
    if (typeof result.enabled !== 'boolean') {
        throw new Error('De registratie-instelling kon niet worden gelezen.');
    }
    registrationEnabledInput.checked = result.enabled;
    registrationEnabledInput.disabled = false;
}

function renderTestUsers() {
    adminUserList.replaceChildren();
    testUsers.forEach(user => {
        const item = document.createElement('li');
        const details = document.createElement('span');
        details.textContent = `${user.name} — testaccount`;
        const actions = document.createElement('div');
        actions.className = 'admin-user-actions';
        const renameButton = document.createElement('button');
        renameButton.className = 'button button-secondary';
        renameButton.type = 'button';
        renameButton.dataset.renameUser = user.id;
        renameButton.dataset.userName = user.name;
        renameButton.textContent = 'Naam wijzigen';
        actions.appendChild(renameButton);
        item.append(details, actions);
        adminUserList.appendChild(item);
    });
}

function makeChangeListItem(change) {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = change.title;
    const date = document.createElement('time');
    date.dateTime = change.created_at;
    date.textContent = new Intl.DateTimeFormat('nl-NL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(new Date(change.created_at));
    const message = document.createElement('p');
    message.textContent = change.message;
    item.append(title, date, message);
    if (sessionRole === 'admin') {
        const actions = document.createElement('div');
        actions.className = 'change-log-actions';
        const editButton = document.createElement('button');
        editButton.className = 'button button-secondary';
        editButton.type = 'button';
        editButton.dataset.editChange = change.id;
        editButton.textContent = 'Aanpassen';
        const deleteButton = document.createElement('button');
        deleteButton.className = 'button button-secondary';
        deleteButton.type = 'button';
        deleteButton.dataset.deleteChange = change.id;
        deleteButton.textContent = 'Verwijderen';
        actions.append(editButton, deleteButton);
        item.appendChild(actions);

        if (editingChangeId === change.id) {
            const form = document.createElement('form');
            form.className = 'change-log-edit-form';
            form.dataset.changeEditor = change.id;
            form.dataset.revision = change.revision;
            const titleId = `change-edit-title-${change.id}`;
            const messageId = `change-edit-message-${change.id}`;
            const titleLabel = document.createElement('label');
            titleLabel.htmlFor = titleId;
            titleLabel.textContent = 'Titel';
            const titleInput = document.createElement('input');
            titleInput.id = titleId;
            titleInput.name = 'title';
            titleInput.type = 'text';
            titleInput.maxLength = 120;
            titleInput.required = true;
            titleInput.value = change.title;
            const messageLabel = document.createElement('label');
            messageLabel.htmlFor = messageId;
            messageLabel.textContent = 'Wat is er veranderd?';
            const messageInput = document.createElement('textarea');
            messageInput.id = messageId;
            messageInput.name = 'message';
            messageInput.rows = 4;
            messageInput.maxLength = 4000;
            messageInput.required = true;
            messageInput.value = change.message;
            const formActions = document.createElement('div');
            formActions.className = 'change-log-actions';
            const saveButton = document.createElement('button');
            saveButton.className = 'button button-primary';
            saveButton.type = 'submit';
            saveButton.textContent = 'Wijzigingen opslaan';
            const cancelButton = document.createElement('button');
            cancelButton.className = 'button button-secondary';
            cancelButton.type = 'button';
            cancelButton.dataset.cancelChange = change.id;
            cancelButton.textContent = 'Annuleren';
            formActions.append(saveButton, cancelButton);
            form.append(titleLabel, titleInput, messageLabel, messageInput, formActions);
            item.appendChild(form);
        }
    }
    return item;
}

function renderChangeLog() {
    changeLogList.replaceChildren();
    changeLog.forEach(change => changeLogList.appendChild(makeChangeListItem(change)));
    changeLogStatus.textContent = changeLog.length
        ? ''
        : 'Er zijn nog geen veranderingen gepubliceerd.';
}

async function loadChangeLog() {
    const result = await apiRequest('/api/changes');
    if (!Array.isArray(result.changes)) throw new Error('De veranderingen konden niet worden gelezen.');
    changeLog = result.changes;
    renderChangeLog();
    return changeLog.filter(change => !change.seen);
}

function showNewChanges(changes) {
    unreadChanges = changes.map(change => ({ id: change.id, revision: change.revision }));
    newChangesList.replaceChildren(...changes.map(makeChangeListItem));
    newChangesStatus.textContent = '';
    newChangesDialog.showModal();
    acknowledgeChangesButton.focus();
}

async function acknowledgeNewChanges() {
    acknowledgeChangesButton.disabled = true;
    newChangesStatus.textContent = isTestEnvironment ? 'Testmelding sluiten…' : 'Wordt opgeslagen…';
    try {
        if (!isTestEnvironment) {
            await apiRequest('/api/changes/read', {
                method: 'POST',
                body: JSON.stringify({ changes: unreadChanges })
            });
        }
        const acknowledgedRevisions = new Map(unreadChanges.map(change => [change.id, change.revision]));
        changeLog = changeLog.map(change => acknowledgedRevisions.get(change.id) === change.revision
            ? { ...change, seen: true }
            : change);
        unreadChanges = [];
        renderChangeLog();
        newChangesDialog.close();
    } catch (error) {
        newChangesStatus.textContent = `De wijzigingen zijn nog niet als gelezen opgeslagen: ${error.message}`;
        console.error('De gelezen changelog-items konden niet worden opgeslagen.', error);
    } finally {
        acknowledgeChangesButton.disabled = false;
    }
}

function greetingForTime() {
    const hour = new Date().getHours();
    if (hour < 5 || hour >= 22) return 'Goedenacht';
    if (hour < 12) return 'Goedemorgen';
    if (hour < 18) return 'Goedemiddag';
    return 'Goedenavond';
}

async function showDiaryApp(name) {
    logoutButton.hidden = false;
    adminPanel.hidden = sessionRole !== 'admin';
    registrationSettingsSection.hidden = isTestEnvironment;
    personalCodeSection.hidden = sessionRole !== 'user';
    bugAdminPanel.hidden = !isTestEnvironment && sessionRole !== 'admin';
    changeLogForm.hidden = sessionRole !== 'admin';
    currentAccountName = name || '';
    document.getElementById('account-name').textContent = currentAccountName;
    accountDisplayName.textContent = currentAccountName;
    accountStorageRow.hidden = !isTestEnvironment;
    updateAccountSummary();
    document.getElementById('greeting').textContent = greetingForTime();
    document.getElementById('greeting-name').textContent = currentAccountName;
    if (appStarted) return;
    appStarted = true;
    if (isTestEnvironment) {
        document.body.classList.add('test-mode');
        document.getElementById('test-mode-banner').hidden = false;
        document.querySelector('.intro-copy').textContent =
            'In deze testmodus blijven je wijzigingen alleen tijdelijk in het geheugen.';
        document.getElementById('notification-copy').textContent =
            'Lokale testomgeving: gegevens blijven alleen tijdelijk in het geheugen en worden nergens opgeslagen.';
        document.getElementById('storage-status').textContent =
            'Testmodus — vernieuwen of sluiten wist alle ingevoerde gegevens.';
        document.getElementById('open-document-button').hidden = true;
        logoutButton.hidden = true;
        adminPanel.hidden = false;
        changeLogForm.hidden = false;
        document.getElementById('admin-description').textContent =
            'Lokale simulatie: testgebruikers en codes zijn tijdelijk en geven geen echte toegang.';
        generatedCodeHeading.textContent = 'Tijdelijke testcode';
        renderTestUsers();
        renderChangeLog();
        renderBugReports();
        changeLogStatus.textContent =
            'Testupdates blijven tijdelijk. Publiceren opent direct de melding in de app.';
        installScreen.hidden = true;
        diaryApp.hidden = false;
        document.getElementById('diary-tab').hidden = false;
        activatePageTab(document.getElementById('diary-tab'));
        await startApp();
        updateAccountSummary();
        return;
    }
    if (sessionRole === 'admin') {
        installScreen.hidden = true;
        diaryApp.hidden = false;
        document.getElementById('diary-tab').hidden = true;
        activatePageTab(document.getElementById('reminders-tab'));
        try {
            await loadAdminUsers();
        } catch (error) {
            adminStatus.textContent = `Gebruikers laden mislukt: ${error.message}`;
        }
        try {
            await loadRegistrationSetting();
        } catch (error) {
            registrationSettingStatus.textContent = `Registratie-instelling laden mislukt: ${error.message}`;
            console.error('De registratie-instelling kon niet worden geladen.', error);
        }
        try {
            await loadChangeLog();
        } catch (error) {
            changeLogStatus.textContent = `Veranderingen laden mislukt: ${error.message}`;
            console.error('De changelog kon niet worden geladen.', error);
        }
        try {
            await loadBugReports();
        } catch (error) {
            bugAdminStatus.textContent = `Bugmeldingen laden mislukt: ${error.message}`;
            console.error('De bugmeldingen konden niet worden geladen.', error);
        }
        return;
    }
    document.getElementById('diary-tab').hidden = false;
    activatePageTab(document.getElementById('diary-tab'));
    setLoginLoading(true);
    authStatus.textContent = '';
    try {
        await startApp();
        updateAccountSummary();
    } catch (error) {
        setLoginLoading(false);
        appStarted = false;
        installScreen.hidden = false;
        authStatus.textContent = `Het dagboek kon niet worden geladen. Je wijzigingen zijn nog niet geopend: ${error.message}`;
        return;
    }
    let unreadChanges = [];
    try {
        unreadChanges = await loadChangeLog();
    } catch (error) {
        changeLogStatus.textContent = `Veranderingen laden mislukt: ${error.message}`;
        console.error('De changelog kon niet worden geladen.', error);
    }
    setLoginLoading(false);
    authStatus.textContent = '';
    installScreen.hidden = true;
    diaryApp.hidden = false;
    if (unreadChanges.length) showNewChanges(unreadChanges);
}

if (!isTestEnvironment && 'serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('service-worker.js').catch(error => {
        console.error('De app-shell kon niet worden bijgewerkt.', error);
    });
}

showRegistrationButton.addEventListener('click', () => {
    authForm.hidden = true;
    registrationForm.hidden = false;
    showRegistrationButton.hidden = true;
    registrationStatus.textContent = '';
    document.getElementById('registration-name').focus();
});

document.getElementById('cancel-registration-button').addEventListener('click', () => {
    registrationForm.reset();
    registrationForm.hidden = true;
    authForm.hidden = false;
    showRegistrationButton.hidden = false;
    registrationStatus.textContent = '';
});

registrationForm.addEventListener('submit', async event => {
    event.preventDefault();
    const nameInput = document.getElementById('registration-name');
    const codeInput = document.getElementById('registration-code');
    const confirmationInput = document.getElementById('registration-code-confirmation');
    const button = registrationForm.querySelector('button[type="submit"]');
    if (codeInput.value.trim() !== confirmationInput.value.trim()) {
        registrationStatus.textContent = 'De login codes komen niet overeen.';
        return;
    }

    button.disabled = true;
    registrationStatus.textContent = 'Registratie wordt verstuurd…';
    try {
        const result = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                name: nameInput.value,
                code: codeInput.value
            })
        });
        registrationForm.reset();
        registrationForm.hidden = true;
        authForm.hidden = false;
        showRegistrationButton.hidden = false;
        registrationStatus.textContent = result.message;
    } catch (error) {
        registrationStatus.textContent = `Registreren mislukt: ${error.message}`;
        console.error('Registratie kon niet worden verstuurd.', error);
    } finally {
        button.disabled = false;
    }
});

registrationEnabledInput.addEventListener('change', async () => {
    const previousValue = !registrationEnabledInput.checked;
    registrationEnabledInput.disabled = true;
    registrationSettingStatus.textContent = 'Instelling wordt opgeslagen…';
    try {
        const result = await apiRequest('/api/admin/registration', {
            method: 'PATCH',
            body: JSON.stringify({ enabled: registrationEnabledInput.checked })
        });
        if (typeof result.enabled !== 'boolean') {
            throw new Error('De registratie-instelling kon niet worden opgeslagen.');
        }
        registrationEnabledInput.checked = result.enabled;
        registrationSettingStatus.textContent = result.enabled
            ? 'Registratie staat aan.'
            : 'Registratie staat uit.';
        setRegistrationAvailability(result.enabled);
    } catch (error) {
        registrationEnabledInput.checked = previousValue;
        registrationSettingStatus.textContent = `Instelling opslaan mislukt: ${error.message}`;
        console.error('De registratie-instelling kon niet worden opgeslagen.', error);
    } finally {
        registrationEnabledInput.disabled = false;
    }
});

document.getElementById('create-user-form').addEventListener('submit', async event => {
    event.preventDefault();
    const nameInput = document.getElementById('new-user-name');
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    adminStatus.textContent = 'Gebruiker wordt aangemaakt…';
    generatedCodePanel.hidden = true;
    try {
        if (isTestEnvironment) {
            const name = nameInput.value.trim();
            if (!name) {
                adminStatus.textContent = 'Vul een naam in voor de testgebruiker.';
                return;
            }
            const number = nextTestUserNumber++;
            testUsers.push({ id: `test-user-${number}`, name });
            generatedUserCode.textContent = `TEST-GEBRUIKER-${number}`;
            generatedCodePanel.hidden = false;
            nameInput.value = '';
            adminStatus.textContent = 'Testgebruiker aangemaakt. Dit account is alleen tijdelijk zichtbaar.';
            renderTestUsers();
            return;
        }
        const result = await apiRequest('/api/admin/users', {
            method: 'POST',
            body: JSON.stringify({ name: nameInput.value })
        });
        generatedUserCode.textContent = result.code;
        generatedCodeHeading.textContent = 'Nieuwe gebruikerscode';
        generatedCodePanel.hidden = false;
        nameInput.value = '';
        adminStatus.textContent = 'Gebruiker aangemaakt. Bewaar de code; hij wordt niet opnieuw getoond.';
        await loadAdminUsers();
    } catch (error) {
        adminStatus.textContent = `Gebruiker aanmaken mislukt: ${error.message}`;
        console.error('Gebruiker kon niet worden aangemaakt.', error);
    } finally {
        button.disabled = false;
    }
});

personalCodeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const codeInput = document.getElementById('personal-code');
    const confirmationInput = document.getElementById('personal-code-confirmation');
    const button = personalCodeForm.querySelector('button[type="submit"]');
    const code = codeInput.value.trim();
    if (code !== confirmationInput.value.trim()) {
        personalCodeStatus.textContent = 'De codes komen niet overeen.';
        return;
    }
    if (!await saveCurrentDay()) {
        personalCodeStatus.textContent = 'De login code kan pas worden gewijzigd als je dagboek is opgeslagen.';
        return;
    }

    button.disabled = true;
    personalCodeStatus.textContent = 'Login code wordt gewijzigd…';
    try {
        const result = await apiRequest('/api/auth/code', {
            method: 'PATCH',
            body: JSON.stringify({ code })
        });
        sessionToken = result.token;
        localStorage.setItem(sessionStorageKey, sessionToken);
        personalCodeForm.reset();
        personalCodeStatus.textContent =
            'Je persoonlijke login code is gewijzigd. Log op andere apparaten opnieuw in met deze code.';
    } catch (error) {
        personalCodeStatus.textContent = `Login code wijzigen mislukt: ${error.message}`;
        console.error('Persoonlijke login code kon niet worden gewijzigd.', error);
    } finally {
        button.disabled = false;
    }
});

changeLogForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!isTestEnvironment && sessionRole !== 'admin') return;
    const titleInput = document.getElementById('change-title');
    const messageInput = document.getElementById('change-message');
    const button = changeLogForm.querySelector('button[type="submit"]');
    button.disabled = true;
    changeLogStatus.textContent = 'Verandering wordt gepubliceerd…';
    try {
        if (isTestEnvironment) {
            const change = {
                id: `test-change-${nextTestChangeNumber++}`,
                title: titleInput.value.trim(),
                message: messageInput.value.trim(),
                created_at: new Date().toISOString(),
                revision: 1,
                seen: false
            };
            changeLog.unshift(change);
            renderChangeLog();
            changeLogStatus.textContent = 'Testverandering gepubliceerd; de melding is geopend.';
            showNewChanges([change]);
        } else {
            await apiRequest('/api/changes', {
                method: 'POST',
                body: JSON.stringify({ title: titleInput.value, message: messageInput.value })
            });
            await loadChangeLog();
            changeLogStatus.textContent = 'Verandering gepubliceerd.';
        }
        changeLogForm.reset();
    } catch (error) {
        changeLogStatus.textContent = `Verandering publiceren mislukt: ${error.message}`;
        console.error('De changelog kon niet worden bijgewerkt.', error);
    } finally {
        button.disabled = false;
    }
});

changeLogList.addEventListener('click', async event => {
    const cancelButton = event.target.closest('[data-cancel-change]');
    if (cancelButton) {
        editingChangeId = '';
        renderChangeLog();
        return;
    }
    const editButton = event.target.closest('[data-edit-change]');
    if (editButton) {
        editingChangeId = editButton.dataset.editChange;
        renderChangeLog();
        changeLogList.querySelector('[data-change-editor] input[name="title"]').focus();
        return;
    }
    const deleteButton = event.target.closest('[data-delete-change]');
    if (!deleteButton || !window.confirm('Wil je deze update definitief verwijderen?')) return;
    deleteButton.disabled = true;
    changeLogStatus.textContent = 'Update wordt verwijderd…';
    try {
        await apiRequest(`/api/changes?id=${encodeURIComponent(deleteButton.dataset.deleteChange)}`, {
            method: 'DELETE'
        });
    } catch (error) {
        changeLogStatus.textContent = `Update verwijderen mislukt: ${error.message}`;
        console.error('De changelog-update kon niet worden verwijderd.', error);
        deleteButton.disabled = false;
        return;
    }
    editingChangeId = '';
    try {
        await loadChangeLog();
        changeLogStatus.textContent = 'Update verwijderd.';
    } catch (error) {
        changeLogStatus.textContent = `Update verwijderd, maar de lijst kon niet worden vernieuwd: ${error.message}`;
        console.error('De changelog kon na verwijderen niet worden ververst.', error);
    }
});

changeLogList.addEventListener('submit', async event => {
    const form = event.target.closest('[data-change-editor]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    changeLogStatus.textContent = 'Wijziging wordt opgeslagen…';
    try {
        await apiRequest(`/api/changes?id=${encodeURIComponent(form.dataset.changeEditor)}`, {
            method: 'PATCH',
            body: JSON.stringify({
                title: form.elements.namedItem('title').value,
                message: form.elements.namedItem('message').value,
                revision: Number(form.dataset.revision)
            })
        });
    } catch (error) {
        if (error.message.includes('ondertussen aangepast')) {
            editingChangeId = '';
            try {
                await loadChangeLog();
            } catch (reloadError) {
                console.error('De changelog kon na een conflicterende wijziging niet worden ververst.', reloadError);
            }
        }
        changeLogStatus.textContent = `Update aanpassen mislukt: ${error.message}`;
        console.error('De changelog-update kon niet worden aangepast.', error);
        button.disabled = false;
        return;
    }
    editingChangeId = '';
    try {
        await loadChangeLog();
        changeLogStatus.textContent = 'Update aangepast. Gebruikers krijgen bij hun volgende login opnieuw een melding.';
    } catch (error) {
        changeLogStatus.textContent = `Update aangepast, maar de lijst kon niet worden vernieuwd: ${error.message}`;
        console.error('De changelog kon na aanpassen niet worden ververst.', error);
    }
});

acknowledgeChangesButton.addEventListener('click', acknowledgeNewChanges);

adminUserList.addEventListener('click', async event => {
    const deleteButton = event.target.closest('[data-delete-user]');
    if (deleteButton) {
        const name = deleteButton.dataset.userName;
        if (!window.confirm(
            `Wil je ${name} definitief verwijderen? Het dagboek van deze gebruiker wordt ook verwijderd. Dit kan niet ongedaan worden gemaakt.`
        )) return;
        deleteButton.disabled = true;
        try {
            await apiRequest(
                `/api/admin/users?id=${encodeURIComponent(deleteButton.dataset.deleteUser)}&permanent=true`,
                { method: 'DELETE' }
            );
            adminStatus.textContent = `Gebruiker ${name} en het dagboek zijn definitief verwijderd.`;
            await loadAdminUsers();
        } catch (error) {
            deleteButton.disabled = false;
            adminStatus.textContent = `Gebruiker verwijderen mislukt: ${error.message}`;
            console.error('De ingetrokken gebruiker kon niet worden verwijderd.', error);
        }
        return;
    }

    const approveButton = event.target.closest('[data-approve-user]');
    if (approveButton) {
        approveButton.disabled = true;
        try {
            await apiRequest(`/api/admin/users?id=${encodeURIComponent(approveButton.dataset.approveUser)}`, {
                method: 'PATCH',
                body: JSON.stringify({ approved: true })
            });
            adminStatus.textContent = 'Account goedgekeurd.';
            await loadAdminUsers();
        } catch (error) {
            approveButton.disabled = false;
            adminStatus.textContent = `Account goedkeuren mislukt: ${error.message}`;
            console.error('Account kon niet worden goedgekeurd.', error);
        }
        return;
    }

    const resetCodeButton = event.target.closest('[data-reset-user-code]');
    if (resetCodeButton) {
        const code = window.prompt(
            'Vul een nieuwe login code in (8 tot 80 tekens). Laat leeg voor een willekeurige code.',
            ''
        );
        if (code === null) return;
        const trimmedCode = code.trim();
        if (trimmedCode && (trimmedCode.length < 8 || trimmedCode.length > 80)) {
            adminStatus.textContent = 'De login code moet minimaal 8 en maximaal 80 tekens bevatten.';
            return;
        }
        resetCodeButton.disabled = true;
        try {
            const result = await apiRequest(
                `/api/admin/users?id=${encodeURIComponent(resetCodeButton.dataset.resetUserCode)}`,
                {
                    method: 'PATCH',
                    body: JSON.stringify(trimmedCode
                        ? { code: trimmedCode }
                        : { regenerateCode: true })
                }
            );
            generatedUserCode.textContent = result.code;
            generatedCodeHeading.textContent = 'Nieuwe login code';
            generatedCodePanel.hidden = false;
            adminStatus.textContent =
                'Login code vernieuwd. De oude code en actieve sessies zijn ingetrokken.';
            await loadAdminUsers();
        } catch (error) {
            resetCodeButton.disabled = false;
            adminStatus.textContent = `Login code wijzigen mislukt: ${error.message}`;
            console.error('Login code kon niet worden gewijzigd.', error);
        }
        return;
    }

    const renameButton = event.target.closest('[data-rename-user]');
    if (renameButton) {
        const currentName = renameButton.dataset.userName;
        const name = window.prompt('Nieuwe naam', currentName);
        if (name === null) return;
        const trimmedName = name.trim();
        if (!trimmedName) {
            adminStatus.textContent = 'Vul een naam in van maximaal 80 tekens.';
            return;
        }
        if (trimmedName.length > 80) {
            adminStatus.textContent = 'De naam mag maximaal 80 tekens bevatten.';
            return;
        }
        if (trimmedName === currentName) return;
        renameButton.disabled = true;
        try {
            if (isTestEnvironment) {
                testUsers = testUsers.map(user =>
                    user.id === renameButton.dataset.renameUser ? { ...user, name: trimmedName } : user
                );
                renderTestUsers();
                adminStatus.textContent = 'Naam gewijzigd (testmodus).';
                return;
            }
            await apiRequest(`/api/admin/users?id=${encodeURIComponent(renameButton.dataset.renameUser)}`, {
                method: 'PATCH',
                body: JSON.stringify({ name: trimmedName })
            });
            adminStatus.textContent = 'Naam gewijzigd.';
            await loadAdminUsers();
        } catch (error) {
            renameButton.disabled = false;
            adminStatus.textContent = `Naam wijzigen mislukt: ${error.message}`;
            console.error('Gebruikersnaam kon niet worden gewijzigd.', error);
        }
        return;
    }

    const button = event.target.closest('[data-revoke-user]');
    if (!button || !window.confirm('Wil je deze gebruiker intrekken? De toegang tot diens dagboek wordt direct geblokkeerd.')) return;
    button.disabled = true;
    try {
        await apiRequest(`/api/admin/users?id=${encodeURIComponent(button.dataset.revokeUser)}`, {
            method: 'DELETE'
        });
        adminStatus.textContent = 'Gebruiker ingetrokken.';
        await loadAdminUsers();
    } catch (error) {
        button.disabled = false;
        adminStatus.textContent = `Gebruiker intrekken mislukt: ${error.message}`;
        console.error('Gebruiker kon niet worden ingetrokken.', error);
    }
});

document.getElementById('copy-user-code-button').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(generatedUserCode.textContent);
        adminStatus.textContent = 'Gebruikerscode gekopieerd.';
    } catch (error) {
        adminStatus.textContent = 'Kopiëren mislukt. Selecteer de gebruikerscode en kopieer deze handmatig.';
        console.error('Gebruikerscode kon niet worden gekopieerd.', error);
    }
});

document.getElementById('refresh-admin-users').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    adminStatus.textContent = 'Gebruikers worden geladen…';
    try {
        await loadAdminUsers();
        adminStatus.textContent = 'Gebruikerslijst bijgewerkt.';
    } catch (error) {
        adminStatus.textContent = `Gebruikers laden mislukt: ${error.message}`;
        console.error('De gebruikerslijst kon niet worden vernieuwd.', error);
    } finally {
        button.disabled = false;
    }
});

async function resumeSession() {
    try {
        sessionToken = localStorage.getItem(sessionStorageKey) || '';
    } catch (error) {
        authStatus.textContent = `De blijvende sessie kan niet worden gelezen: ${error.message}`;
        return;
    }
    if (!sessionToken) return;
    setLoginLoading(true);
    authStatus.textContent = '';
    try {
        const account = await apiRequest('/api/auth/me');
        sessionRole = account.role;
        await showDiaryApp(account.name);
    } catch (error) {
        setLoginLoading(false);
        if (error.message.includes('Log opnieuw in') || error.message.includes('sessie') ||
            error.message.includes('ingetrokken')) {
            localStorage.removeItem(sessionStorageKey);
            sessionToken = '';
        }
        authStatus.textContent = `Automatisch inloggen is mislukt: ${error.message}`;
    }
}

if (isTestEnvironment) {
    sessionRole = 'test';
    showRegistrationButton.hidden = true;
    registrationSettingsSection.hidden = true;
    refreshAdminUsersButton.hidden = true;
    showDiaryApp('Testgebruiker').catch(error => {
        appStarted = false;
        diaryApp.hidden = true;
        installScreen.hidden = false;
        authStatus.textContent = `Het dagboek kon niet worden geladen. ${error.message}`;
        console.error('De lokale testomgeving kon niet worden gestart.', error);
    });
} else {
    loadRegistrationAvailability().catch(error => {
        registrationStatus.textContent = `Registratieoptie controleren mislukt: ${error.message}`;
        console.error('De registratieoptie kon niet worden gecontroleerd.', error);
    });
    resumeSession();
}