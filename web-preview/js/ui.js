// UI Logic for Futbol Ver v3.5 — Dark Sports Premium

// SVG Icon library (inline Lucide-style icons)
const ICONS = {
    arrowRight: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    searchEmpty: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m11 8-3 3"/><path d="m14 11-3 3"/></svg>`,
    checkCircle: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    alertCircle: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    trash: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    info: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    users: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
};

// Gradient palette for team avatars
const TEAM_GRADIENTS = [
    'linear-gradient(135deg, #22c55e, #16a34a)',
    'linear-gradient(135deg, #f59e0b, #ea580c)',
    'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    'linear-gradient(135deg, #ef4444, #dc2626)',
    'linear-gradient(135deg, #a855f7, #7c3aed)',
    'linear-gradient(135deg, #ec4899, #be185d)',
    'linear-gradient(135deg, #14b8a6, #0d9488)',
    'linear-gradient(135deg, #64748b, #475569)',
];

function getTeamGradient(id) {
    return TEAM_GRADIENTS[id % TEAM_GRADIENTS.length];
}

function getTeamInitials(name) {
    const words = name.split(' ');
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
}

// Position badge colors
const POSITION_COLORS = {
    'Portero': { bg: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.2)' },
    'Defensa': { bg: 'rgba(59, 130, 246, 0.12)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.2)' },
    'Mediocampista': { bg: 'rgba(34, 197, 94, 0.12)', color: '#22c55e', border: 'rgba(34, 197, 94, 0.2)' },
    'Delantero': { bg: 'rgba(244, 63, 94, 0.12)', color: '#f43f5e', border: 'rgba(244, 63, 94, 0.2)' },
};

export const UI = {
    // Selectors
    views: document.querySelectorAll('.view'),
    teamsGrid: document.getElementById('teams-grid'),
    playersListBody: document.getElementById('players-list-body'),
    playersCountBadge: document.getElementById('players-count-badge'),
    displayUsername: document.getElementById('display-username'),
    
    // Auth Components
    authView: document.getElementById('auth-view'),
    dashboardView: document.getElementById('dashboard-view'),
    
    // Modal Elements
    modal: {
        overlay: document.getElementById('modal-overlay'),
        icon: document.getElementById('modal-icon'),
        title: document.getElementById('modal-title'),
        message: document.getElementById('modal-message'),
        cancelBtn: document.getElementById('modal-cancel'),
        confirmBtn: document.getElementById('modal-confirm')
    },

    // Current view tracking
    currentView: 'team-list',

    // --- View Management ---

    showView(viewId, pushHistory = true) {
        this.currentView = viewId;

        this.views.forEach(v => {
            v.setAttribute('hidden', '');
            v.classList.add('hidden');
            v.classList.remove('active', 'anim-slide-up');
        });
        
        const target = document.getElementById(`subview-${viewId}`);
        if (target) {
            target.removeAttribute('hidden');
            target.classList.remove('hidden');
            target.classList.add('active', 'anim-slide-up');
        }

        if (pushHistory) {
            history.pushState({ view: viewId }, '', `#${viewId}`);
        }
    },

    // --- Team Cards Rendering ---

    renderTeams(teams, onCardClick) {
        this.teamsGrid.innerHTML = '';
        
        if (teams.length === 0) {
            this.teamsGrid.innerHTML = `
                <div class="empty-state">
                    ${ICONS.searchEmpty}
                    <h3>No se encontraron equipos</h3>
                    <p>Crea uno usando el campo de arriba</p>
                </div>
            `;
            return;
        }

        teams.forEach((team, i) => {
            const card = document.createElement('div');
            card.className = 'team-card';
            card.style.animation = `scaleIn var(--dur-med) var(--ease-spring) both ${i * 0.06}s`;
            
            const initials = getTeamInitials(team.name);
            const gradient = getTeamGradient(team.id);
            const enrolled = team.players.length;

            card.innerHTML = `
                <div class="card-top">
                    <div class="team-avatar" style="background: ${gradient};">${initials}</div>
                    <span class="badge badge-green">
                        ${ICONS.users}
                        ${enrolled} jugador${enrolled !== 1 ? 'es' : ''}
                    </span>
                </div>
                <div class="card-body">
                    <h3>${team.name}</h3>
                </div>
                <div class="card-footer">
                    <span class="card-action">Gestionar ${ICONS.arrowRight}</span>
                </div>
            `;
            card.addEventListener('click', () => onCardClick(team));
            this.teamsGrid.appendChild(card);
        });
    },

    // --- Players Table Rendering ---

    renderPlayers(players, onRemove) {
        this.playersListBody.innerHTML = '';
        this.playersCountBadge.textContent = players.length;

        if (players.length === 0) {
            this.playersListBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; color: var(--text-tertiary); padding: 3rem; font-size: 0.9rem;">
                        No hay jugadores inscritos aún
                    </td>
                </tr>`;
            return;
        }

        players.forEach((player, index) => {
            const row = document.createElement('tr');
            row.style.animation = `fadeIn var(--dur-fast) ease both ${index * 0.04}s`;
            
            const pos = player.position || 'N/A';
            const posStyle = POSITION_COLORS[pos] || { bg: 'var(--surface-3)', color: 'var(--text-secondary)', border: 'var(--border)' };

            row.innerHTML = `
                <td style="font-weight: 800; color: var(--accent-1); font-size: 1.1rem; font-variant-numeric: tabular-nums;">#${player.number}</td>
                <td style="font-weight: 700;">${player.fullName}</td>
                <td style="color: var(--text-secondary); font-weight: 500; text-transform: uppercase; letter-spacing: 0.03em; font-size: 0.85rem;">${player.shirtName.toUpperCase()}</td>
                <td>
                    <span class="badge" style="background: ${posStyle.bg}; color: ${posStyle.color}; border: 1px solid ${posStyle.border};">
                        ${pos}
                    </span>
                </td>
                <td style="text-align: right;">
                    <button class="btn btn-danger" data-index="${index}" style="padding: 0.4rem 0.65rem; font-size: 0.75rem; gap: 0.3rem;">
                        ${ICONS.trash} Eliminar
                    </button>
                </td>
            `;
            const deleteBtn = row.querySelector('.btn-danger');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                onRemove(index);
            });
            this.playersListBody.appendChild(row);
        });
    },

    // --- Modal Logic ---

    showConfirm(options) {
        return new Promise((resolve) => {
            const { title, message, icon, confirmText, cancelText } = options;
            
            this.modal.title.textContent = title || '¿Estás seguro?';
            this.modal.message.textContent = message || 'Esta acción no se puede deshacer.';
            this.modal.icon.textContent = icon || '⚠️';
            this.modal.confirmBtn.textContent = confirmText || 'Confirmar';
            if (cancelText) this.modal.cancelBtn.textContent = cancelText;

            this.modal.overlay.classList.add('active');

            const newConfirm = this.modal.confirmBtn.cloneNode(true);
            const newCancel = this.modal.cancelBtn.cloneNode(true);
            this.modal.confirmBtn.replaceWith(newConfirm);
            this.modal.cancelBtn.replaceWith(newCancel);
            this.modal.confirmBtn = newConfirm;
            this.modal.cancelBtn = newCancel;

            newConfirm.addEventListener('click', () => {
                this.closeModal();
                resolve(true);
            });

            newCancel.addEventListener('click', () => {
                this.closeModal();
                resolve(false);
            });
        });
    },

    closeModal() {
        this.modal.overlay.classList.remove('active');
    },

    // --- Toast Notifications ---

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? ICONS.checkCircle : type === 'error' ? ICONS.alertCircle : ICONS.info;
        toast.innerHTML = `${icon}<span class="toast-msg">${message}</span>`;
        
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('leaving');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // --- Auth State ---

    setLoginState(isLoggedIn, username = '') {
        if (isLoggedIn) {
            this.displayUsername.textContent = username;
            const avatar = document.getElementById('user-avatar');
            if (avatar) avatar.textContent = username.charAt(0).toUpperCase();
            
            this.authView.setAttribute('hidden', '');
            this.dashboardView.removeAttribute('hidden');
            document.body.classList.remove('login-page');
        } else {
            this.dashboardView.setAttribute('hidden', '');
            this.authView.removeAttribute('hidden');
            document.body.classList.add('login-page');
            document.getElementById('login-form').reset();
        }
    }
};
