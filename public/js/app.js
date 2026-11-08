const state = {
    user: null,
    dashboard: null,
    currentGroup: null,
    currentMembers: [],
    currentGroupBalances: null,
    currentGroupExpenses: null,
    currentSuggestedSettlements: [],
    pendingInvites: [],
    activeGroupTab: 'expenses',
    expenseModalMode: 'create',
    editingExpenseId: null,
    expenseSplitMode: 'EQUAL',
    exactSplits: {}
};

window.state = state;

const ICONS = {
    eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    user: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    arrowRight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
};

window.ICONS = ICONS;

const API_BASE = '/api';

const api = {
    async request(endpoint, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const headers = {
            'Accept': 'application/json',
            ...(options.headers || {})
        };

        if (options.body !== undefined && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const config = {
            ...options,
            method,
            headers,
            credentials: 'same-origin'
        };

        if (options.body instanceof FormData) {
            config.body = options.body;
        } else if (options.body && typeof options.body === 'object') {
            config.body = JSON.stringify(options.body);
        }

        const response = await fetch(`${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`, config);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(data.error || `Request failed with status ${response.status}`);
            error.status = response.status;
            throw error;
        }

        return data;
    },

    get(endpoint) {
        return this.request(endpoint);
    },

    post(endpoint, body) {
        return this.request(endpoint, { method: 'POST', body });
    },

    put(endpoint, body) {
        return this.request(endpoint, { method: 'PUT', body });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};

window.api = api;

function setupPasswordToggles(container = document) {
    container.querySelectorAll('.password-toggle-btn').forEach(btn => {
        const input = btn.closest('.password-input-wrapper')?.querySelector('input');
        if (!input) return;

        const updateIcon = () => {
            const visible = input.type === 'text';
            btn.innerHTML = visible ? ICONS.eyeOff : ICONS.eye;
            btn.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
            btn.setAttribute('title', visible ? 'Hide password' : 'Show password');
        };

        updateIcon();
        btn.onclick = () => {
            input.type = input.type === 'password' ? 'text' : 'password';
            updateIcon();
        };
    });
}


function scrollToLandingSection(id, event) {
    if (event) event.preventDefault();
    if (document.body.dataset.page !== 'landing') {
        window.location.href = `index.html#${encodeURIComponent(id)}`;
        return;
    }
    const section = document.getElementById(id);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
        history.replaceState(null, '', `#${id}`);
    }
}

function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 300);
    }, 3000);
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatMoney(amount, showSign = false) {
    const num = parseFloat(amount) || 0;
    const formatted = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (showSign) {
        if (num > 0.005) return `+${formatted}`;
        if (num < -0.005) return `-${formatted}`;
        return formatted;
    }
    return (num < -0.005 ? `-${formatted}` : formatted);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

window.setupPasswordToggles = setupPasswordToggles;
window.scrollToLandingSection = scrollToLandingSection;
window.showToast = showToast;
window.escapeHtml = escapeHtml;
window.formatMoney = formatMoney;
window.formatDate = formatDate;

async function checkAuth() {
    try {
        const response = await api.get('/auth/me');
        state.user = response.user;
    } catch (error) {
        state.user = null;
    }
    updateNavUser();
}

function updateNavUser() {
    const navActions = document.getElementById('nav-actions');
    const brandLink = document.getElementById('brand-link');
    const page = document.body.dataset.page || 'landing';
    const isLanding = page === 'landing';

    if (brandLink) brandLink.href = state.user ? 'dashboard.html' : 'index.html';
    if (!navActions) return;

    if (state.user) {
        const inviteCount = state.pendingInvites?.length || 0;
        navActions.innerHTML = `
            <a href="dashboard.html" class="nav-link">Dashboard</a>
            ${inviteCount ? `
                <button class="btn btn-secondary btn-sm nav-invites-btn" onclick="showInvitesModal()" title="Pending Invitations">
                    <span class="badge-count">${inviteCount}</span><span class="nav-invites-text">Invites</span>
                </button>
            ` : ''}
            <button id="profile-nav-btn" class="btn btn-secondary btn-sm nav-profile-btn" onclick="showProfileModal()" title="Profile Settings">
                ${ICONS.user}<span class="nav-username">${escapeHtml(state.user.username)}</span>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="logout()">Log Out</button>
        `;
    } else {
        const sectionLink = (id, label) => `<a href="${isLanding ? `#${id}` : `index.html#${id}`}" class="nav-link nav-section-link" ${isLanding ? `onclick="scrollToLandingSection('${id}', event)"` : ''}>${label}</a>`;
        navActions.innerHTML = `
            ${sectionLink('features', 'Features')}
            ${sectionLink('how-it-works', 'How It Works')}
            ${sectionLink('about', 'About')}
            <a href="login.html" class="nav-link nav-auth-link">Log In</a>
            <a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>
        `;
    }
}

async function logout() {
    try { await api.post('/auth/logout'); } catch (error) { /* session may already be expired */ }
    state.user = null;
    state.pendingInvites = [];
    window.location.href = 'login.html';
}

async function initializeApp() {
    setupPasswordToggles();
    await checkAuth();

    if (state.user && typeof loadPendingInvites === 'function') {
        await loadPendingInvites();
    }

    const page = document.body.dataset.page || 'landing';
    const hash = window.location.hash || '';

    if (page === 'landing' && hash.startsWith('#group/')) {
        window.location.href = `group.html?id=${encodeURIComponent(hash.slice('#group/'.length))}`;
        return;
    }

    const protectedPages = ['dashboard', 'group'];
    if (page === 'landing' && state.user) {
        window.location.href = 'dashboard.html';
        return;
    }
    if (protectedPages.includes(page) && !state.user) {
        const next = window.location.hash || '';
        window.location.href = `login.html${next}`;
        return;
    }

    if (state.user && ['login', 'signup', 'forgot', 'reset'].includes(page)) {
        window.location.href = 'dashboard.html';
        return;
    }

}

window.checkAuth = checkAuth;
window.updateNavUser = updateNavUser;
window.logout = logout;
window.appReady = initializeApp();
