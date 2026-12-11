// UI Logic for Gestor de Equipos de Fútbol — Acta de juego

const ICONS = {
    chevron: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
    edit: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>`,
    trash: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    warning: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
    check: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    alert: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    info: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    archive: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/></svg>`
};

const POSITION_CLASS = {
    'Portero': 'pos-portero',
    'Defensa': 'pos-defensa',
    'Mediocampista': 'pos-mediocampista',
    'Delantero': 'pos-delantero'
};

const POSITION_LABELS = {
    'Portero': ['portero', 'porteros'],
    'Defensa': ['defensa', 'defensas'],
    'Mediocampista': ['mediocampista', 'mediocampistas'],
    'Delantero': ['delantero', 'delanteros']
};

const SEAL_INKS = ['#1e7a4b', '#2f5d9e', '#a8761a', '#8c2f39', '#3d4a3f'];

function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function nameHash(value) {
    let hash = 0;
    const text = String(value || '');
    for (let i = 0; i < text.length; i += 1) {
        hash = ((hash * 31) + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function getSealInk(name) {
    return SEAL_INKS[nameHash(name) % SEAL_INKS.length];
}

function getInitials(name) {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '—';
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return words[0].slice(0, 2).toUpperCase();
}

function countPositions(players) {
    const counts = { Portero: 0, Defensa: 0, Mediocampista: 0, Delantero: 0 };
    players.forEach(player => {
        if (counts[player.position] != null) counts[player.position] += 1;
    });
    return counts;
}

function trapFocus(event, container) {
    const focusable = Array.from(container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )).filter(el => !el.disabled && !el.hidden && el.getClientRects().length);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

const UI = {
    views: document.querySelectorAll('.view'),
    teamsList: document.getElementById('teams-list'),
    registrySummary: document.getElementById('registry-summary'),
    playersBody: document.getElementById('players-list-body'),
    detailSeal: document.getElementById('detail-seal'),
    detailFolio: document.getElementById('detail-folio'),
    detailName: document.getElementById('detail-team-name'),
    detailMeta: document.getElementById('detail-meta'),
    detailComposition: document.getElementById('detail-composition'),
    toastContainer: document.getElementById('toast-container'),

    modal: {
        overlay: document.getElementById('modal-overlay'),
        dialog: document.querySelector('#modal-overlay .modal'),
        icon: document.getElementById('modal-icon'),
        title: document.getElementById('modal-title'),
        message: document.getElementById('modal-message'),
        cancelBtn: document.getElementById('modal-cancel'),
        confirmBtn: document.getElementById('modal-confirm')
    },

    backup: {
        overlay: document.getElementById('backup-overlay'),
        dialog: document.querySelector('#backup-overlay .modal'),
        closeBtn: document.getElementById('backup-close'),
        status: document.getElementById('backup-status')
    },

    currentView: 'team-list',
    lastFocus: null,
    _modalKeyHandler: null,
    _backupKeyHandler: null,

    // --- View management ---

    showView(viewId, pushHistory = true) {
        this.currentView = viewId;

        this.views.forEach(view => {
            view.hidden = true;
            view.classList.remove('active', 'hidden');
        });

        const target = document.getElementById(`subview-${viewId}`);
        if (target) {
            target.hidden = false;
            target.classList.remove('hidden');
            target.classList.add('active');
        }

        if (pushHistory) {
            history.pushState({ view: viewId }, '', `#${viewId}`);
        }
    },

    setDocumentTitle(teamName = '') {
        document.title = teamName
            ? `${teamName} — Gestor de Equipos de Fútbol`
            : 'Gestor de Equipos de Fútbol — Registro de plantillas';
    },

    setDate(text) {
        document.querySelectorAll('.print-foot-date').forEach(el => {
            el.textContent = text;
        });
        const today = document.getElementById('today-date');
        if (today) today.textContent = text;
    },

    setSummary(text) {
        this.registrySummary.textContent = text;
    },

    // --- Registry ---

    renderRegistry(items, onOpen, emptyMessage = 'Todavía no hay clubes en el registro.') {
        this.teamsList.innerHTML = '';

        if (!items.length) {
            this.teamsList.innerHTML = `<p class="empty-note">${escapeHtml(emptyMessage)}</p>`;
            return;
        }

        items.forEach(({ team, folio }) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'registry-row';
            row.setAttribute('aria-label', `Abrir acta de ${team.name}`);

            const count = team.players.length;
            const totalLabel = `${count} ${count === 1 ? 'jugador' : 'jugadores'}`;

            row.innerHTML = `
                <span class="folio">${escapeHtml(folio)}</span>
                <span class="club-cell">
                    <span class="seal seal-sm" style="--seal-ink: ${getSealInk(team.name)}" aria-hidden="true">${escapeHtml(getInitials(team.name))}</span>
                    <span class="club-names">
                        <span class="club-name">${escapeHtml(team.name)}</span>
                        ${team.city ? `<span class="club-city">${escapeHtml(team.city)}</span>` : ''}
                        <span class="club-count">${totalLabel}</span>
                    </span>
                </span>
                <span class="plantilla">${totalLabel}</span>
                <span class="composition">${this.buildCompositionBar(team.players)}</span>
                <span class="row-chevron" aria-hidden="true">${ICONS.chevron}</span>
            `;

            row.addEventListener('click', () => onOpen(team));
            this.teamsList.appendChild(row);
        });
    },

    buildCompositionBar(players) {
        if (!players.length) {
            return '<span class="composition-empty">Sin jugadores</span>';
        }

        const counts = countPositions(players);
        const total = players.length;

        const segments = POSITIONS.map(position => {
            const count = counts[position];
            if (!count) return '';
            const width = ((count / total) * 100).toFixed(2);
            return `<span class="${POSITION_CLASS[position]}" style="width: ${width}%"></span>`;
        }).join('');

        const summary = POSITIONS
            .filter(position => counts[position] > 0)
            .map(position => {
                const [singular, plural] = POSITION_LABELS[position];
                return `${counts[position]} ${counts[position] === 1 ? singular : plural}`;
            })
            .join(', ');

        return `
            <span class="composition-bar" aria-hidden="true">${segments}</span>
            <span class="composition-label">${escapeHtml(summary)}</span>
        `;
    },

    // --- Acta detail ---

    renderDetail(team, folio) {
        this.detailSeal.textContent = getInitials(team.name);
        this.detailSeal.style.setProperty('--seal-ink', getSealInk(team.name));
        this.detailFolio.textContent = folio;
        this.detailName.textContent = team.name;

        const count = team.players.length;
        this.detailMeta.textContent = `${team.city ? `${team.city} · ` : ''}${count} ${count === 1 ? 'jugador' : 'jugadores'}`;

        const counts = countPositions(team.players);
        this.detailComposition.innerHTML = POSITIONS.map(position => {
            const [singular, plural] = POSITION_LABELS[position];
            const amount = counts[position];
            return `
                <span class="comp-row ${amount ? '' : 'is-zero'}">
                    <span class="comp-dot ${POSITION_CLASS[position]}"></span>
                    <span>${amount} ${amount === 1 ? singular : plural}</span>
                </span>
            `;
        }).join('');

        this.setDocumentTitle(team.name);
    },

    renderPlayers(players, handlers, emptyMessage) {
        this.playersBody.innerHTML = '';

        if (!players.length) {
            this.playersBody.innerHTML = `
                <tr>
                    <td colspan="6" class="table-empty">${escapeHtml(emptyMessage)}</td>
                </tr>`;
            return;
        }

        players.forEach((player, index) => {
            const row = document.createElement('tr');

            row.innerHTML = `
                <td>${index + 1}</td>
                <td><span class="dorsal-chip">${escapeHtml(player.number)}</span></td>
                <td class="player-name">${escapeHtml(player.fullName)}</td>
                <td><span class="shirt-name">${escapeHtml(player.shirtName)}</span></td>
                <td><span class="pos-tag ${POSITION_CLASS[player.position] || ''}">${escapeHtml(player.position || 'Sin posición')}</span></td>
                <td>
                    <span class="row-actions">
                        <button type="button" class="icon-btn" data-action="edit"
                            aria-label="Editar a ${escapeHtml(player.fullName)}" title="Editar">
                            ${ICONS.edit}
                        </button>
                        <button type="button" class="icon-btn icon-btn-danger" data-action="delete"
                            aria-label="Dar de baja a ${escapeHtml(player.fullName)}" title="Eliminar">
                            ${ICONS.trash}
                        </button>
                    </span>
                </td>
            `;

            row.querySelector('[data-action="edit"]')
                .addEventListener('click', () => handlers.onEdit(player));
            row.querySelector('[data-action="delete"]')
                .addEventListener('click', () => handlers.onRemove(player));

            this.playersBody.appendChild(row);
        });
    },

    // --- Player form ---

    showPlayerError(message, fieldId) {
        const error = document.getElementById('player-error');
        error.textContent = message;
        error.hidden = false;

        document.querySelectorAll('#player-form .invalid').forEach(el => {
            el.classList.remove('invalid');
        });

        const field = fieldId ? document.getElementById(fieldId) : null;
        if (field) {
            field.classList.add('invalid');
            field.focus();
        }
    },

    clearPlayerError() {
        const error = document.getElementById('player-error');
        error.textContent = '';
        error.hidden = true;

        document.querySelectorAll('#player-form .invalid').forEach(el => {
            el.classList.remove('invalid');
        });
    },

    setPlayerFormMode(editing, playerName = '') {
        document.getElementById('player-form-title').textContent =
            editing ? 'Edición de jugador' : 'Alta de jugador';
        document.getElementById('player-form-note').textContent =
            editing
                ? `Corrige los renglones de ${playerName} y guarda los cambios.`
                : 'Completa los renglones para inscribirlo en la plantilla.';
        document.getElementById('player-submit').textContent =
            editing ? 'Guardar cambios' : 'Registrar en acta';
        document.getElementById('player-cancel-edit').hidden = !editing;
    },

    fillPlayerForm(player) {
        document.getElementById('player-id').value = player.id;
        document.getElementById('player-fullname').value = player.fullName;
        document.getElementById('player-shirtname').value = player.shirtName;
        document.getElementById('player-number').value = player.number;
        document.getElementById('player-position').value = player.position;
        this.clearPlayerError();
    },

    resetPlayerForm() {
        const form = document.getElementById('player-form');
        form.reset();
        document.getElementById('player-id').value = '';
        document.getElementById('player-number').value = '10';
        this.setPlayerFormMode(false);
        this.clearPlayerError();
    },

    // --- Confirm modal ---

    showConfirm(options = {}) {
        const {
            title = '¿Estás seguro?',
            message = 'Esta acción no se puede deshacer.',
            icon = 'warning',
            confirmText = 'Confirmar',
            cancelText = 'Cancelar'
        } = options;

        return new Promise(resolve => {
            const overlay = this.modal.overlay;
            const dialog = this.modal.dialog;

            this.modal.title.textContent = title;
            this.modal.message.textContent = message;
            this.modal.icon.innerHTML = ICONS[icon] || ICONS.warning;

            const confirmBtn = this.modal.confirmBtn.cloneNode(true);
            const cancelBtn = this.modal.cancelBtn.cloneNode(true);
            confirmBtn.textContent = confirmText;
            cancelBtn.textContent = cancelText;
            confirmBtn.className = 'stamp-btn stamp-btn-danger';

            this.modal.confirmBtn.replaceWith(confirmBtn);
            this.modal.cancelBtn.replaceWith(cancelBtn);
            this.modal.confirmBtn = confirmBtn;
            this.modal.cancelBtn = cancelBtn;

            overlay.hidden = false;
            this.lastFocus = document.activeElement;

            let closed = false;
            const close = result => {
                if (closed) return;
                closed = true;
                overlay.hidden = true;
                document.removeEventListener('keydown', onKey);
                overlay.removeEventListener('click', onOverlay);
                if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
                resolve(result);
            };

            const onKey = event => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    close(false);
                } else if (event.key === 'Tab') {
                    trapFocus(event, dialog);
                }
            };

            const onOverlay = event => {
                if (event.target === overlay) close(false);
            };

            confirmBtn.addEventListener('click', () => close(true));
            cancelBtn.addEventListener('click', () => close(false));
            document.addEventListener('keydown', onKey);
            overlay.addEventListener('click', onOverlay);

            cancelBtn.focus();
        });
    },

    // --- Backup modal ---

    openBackup() {
        this.lastFocus = document.activeElement;
        this.backup.overlay.hidden = false;
        this.setBackupStatus('');
        this.backup.closeBtn.focus();

        this._backupKeyHandler = event => {
            if (!this.modal.overlay.hidden) return;
            if (event.key === 'Tab') {
                trapFocus(event, this.backup.dialog);
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                this.closeBackup();
            }
        };

        document.addEventListener('keydown', this._backupKeyHandler);
    },

    closeBackup() {
        this.backup.overlay.hidden = true;
        if (this._backupKeyHandler) {
            document.removeEventListener('keydown', this._backupKeyHandler);
            this._backupKeyHandler = null;
        }
        if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
    },

    setBackupStatus(message, isError = false) {
        this.backup.status.textContent = message;
        this.backup.status.classList.toggle('is-error', Boolean(isError));
    },

    // --- Toasts ---

    showToast(message, type = 'success') {
        const icons = {
            success: ICONS.check,
            error: ICONS.alert,
            info: ICONS.info
        };

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `${icons[type] || ICONS.info}<span>${escapeHtml(message)}</span>`;
        this.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('leaving');
            setTimeout(() => toast.remove(), 200);
        }, 3200);
    }
};
