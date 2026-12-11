// Main Controller for Gestor de Equipos de Fútbol — Acta de juego

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function formatDate(date = new Date()) {
    return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function slugify(value) {
    return String(value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'club';
}

function folioFor(team) {
    return String(state.getTeamIndex(team.id) + 1).padStart(3, '0');
}

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// --- Initialization ---

document.addEventListener('DOMContentLoaded', () => {
    const date = formatDate();
    UI.setDate(date);

    bindEvents();

    const team = teamFromHash();
    if (team) {
        history.replaceState(
            { view: 'team-details', teamId: team.id },
            '',
            `#club/${slugify(team.name)}`
        );
        openTeam(team, false);
    } else {
        history.replaceState({ view: 'team-list' }, '', '#team-list');
        UI.showView('team-list', false);
        renderRegistry();
    }
});

function teamFromHash() {
    try {
        const hash = decodeURIComponent(window.location.hash || '');
        if (!hash.startsWith('#club/')) return null;
        const slug = hash.slice('#club/'.length);
        return state.teams.find(team => slugify(team.name) === slug) || null;
    } catch (error) {
        return null;
    }
}

function bindEvents() {
    document.getElementById('search-teams').addEventListener('input', renderRegistry);
    document.getElementById('team-name').addEventListener('input', event => {
        event.target.classList.remove('invalid');
    });
    document.getElementById('team-form').addEventListener('submit', handleCreateTeam);

    document.getElementById('back-to-list').addEventListener('click', () => goToList());
    document.getElementById('delete-team-btn').addEventListener('click', handleDeleteTeam);
    document.getElementById('print-acta').addEventListener('click', () => window.print());

    document.getElementById('search-players').addEventListener('input', renderPlayers);
    document.getElementById('sort-players').addEventListener('change', renderPlayers);

    document.getElementById('player-form').addEventListener('submit', handlePlayerSubmit);
    document.getElementById('player-cancel-edit').addEventListener('click', () => {
        UI.resetPlayerForm();
    });
    document.getElementById('player-number').addEventListener('input', () => {
        UI.clearPlayerError();
    });
    document.getElementById('player-fullname').addEventListener('input', () => {
        UI.clearPlayerError();
    });
    document.getElementById('player-shirtname').addEventListener('input', () => {
        UI.clearPlayerError();
    });

    bindTeamNameEditing();
    bindBackup();
    window.addEventListener('popstate', handlePopState);
}

// --- Registry ---

function renderRegistry() {
    const query = document.getElementById('search-teams').value.trim();
    const teams = state.searchTeams(query);
    const items = teams.map(team => ({ team, folio: folioFor(team) }));

    const emptyMessage = query
        ? 'No hay clubes que coincidan con la búsqueda. Borra el filtro o registra uno nuevo.'
        : 'Todavía no hay clubes en el registro. Registra el primero en la barra de arriba.';

    UI.renderRegistry(items, openTeam, emptyMessage);

    const totalTeams = state.teams.length;
    const totalPlayers = state.getPlayerCount();
    const teamLabel = `${totalTeams} ${totalTeams === 1 ? 'club' : 'clubes'}`;
    const playerLabel = `${totalPlayers} ${totalPlayers === 1 ? 'jugador inscrito' : 'jugadores inscritos'}`;

    UI.setSummary(
        query
            ? `${teams.length} de ${totalTeams} clubes · ${playerLabel}`
            : `${teamLabel} · ${playerLabel}`
    );
}

function handleCreateTeam(event) {
    event.preventDefault();

    const nameInput = document.getElementById('team-name');
    const cityInput = document.getElementById('team-city');
    const name = nameInput.value.trim();

    if (!name) {
        UI.showToast('Escribe el nombre del club.', 'error');
        nameInput.classList.add('invalid');
        nameInput.focus();
        return;
    }

    if (state.findTeamByName(name)) {
        UI.showToast('Ya existe un club con ese nombre.', 'error');
        nameInput.classList.add('invalid');
        nameInput.focus();
        return;
    }

    nameInput.classList.remove('invalid');
    const team = state.addTeam(name, cityInput.value);
    event.target.reset();
    renderRegistry();
    UI.showToast(`${team.name} registrado en el acta.`, 'success');
}

function goToList(pushHistory = true) {
    state.activeTeam = null;
    UI.setDocumentTitle();
    UI.showView('team-list', pushHistory);
    renderRegistry();
}

// --- Acta ---

function openTeam(team, pushHistory = true) {
    state.activeTeam = team;

    if (pushHistory) {
        history.pushState(
            { view: 'team-details', teamId: team.id },
            '',
            `#club/${slugify(team.name)}`
        );
    }

    UI.showView('team-details', false);
    document.getElementById('search-players').value = '';
    document.getElementById('sort-players').value = 'number';
    UI.resetPlayerForm();
    refreshDetail();
}

function refreshDetail() {
    if (!state.activeTeam) return;
    UI.renderDetail(state.activeTeam, folioFor(state.activeTeam));
    renderPlayers();
}

function renderPlayers() {
    const team = state.activeTeam;
    if (!team) return;

    const query = document.getElementById('search-players').value.trim().toLowerCase();
    const sort = document.getElementById('sort-players').value;

    let players = team.players.slice();

    if (query) {
        players = players.filter(player =>
            `${player.fullName} ${player.shirtName} ${player.number}`.toLowerCase().includes(query)
        );
    }

    const numberValue = player => Number(player.number) || 999;
    const sorters = {
        number: (a, b) => numberValue(a) - numberValue(b),
        name: (a, b) => a.fullName.localeCompare(b.fullName, 'es', { sensitivity: 'base' }),
        position: (a, b) =>
            POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position) ||
            numberValue(a) - numberValue(b)
    };

    players.sort(sorters[sort] || sorters.number);

    const emptyMessage = query
        ? 'No hay jugadores que coincidan con la búsqueda.'
        : 'Este club aún no tiene jugadores inscritos. Usa el margen para dar de alta al primero.';

    UI.renderPlayers(players, {
        onEdit: startEditPlayer,
        onRemove: confirmRemovePlayer
    }, emptyMessage);
}

function handlePlayerSubmit(event) {
    event.preventDefault();

    const team = state.activeTeam;
    if (!team) return;

    const editingId = document.getElementById('player-id').value || null;
    const number = Number(document.getElementById('player-number').value);

    const data = {
        fullName: document.getElementById('player-fullname').value.trim(),
        shirtName: document.getElementById('player-shirtname').value.trim(),
        number: String(number),
        position: document.getElementById('player-position').value
    };

    const error = validatePlayer(team, data, editingId);
    if (error) {
        UI.showPlayerError(error.message, error.field);
        return;
    }

    UI.clearPlayerError();

    if (editingId) {
        state.updatePlayer(team.id, editingId, data);
        UI.showToast(`${data.fullName} actualizado en el acta.`, 'success');
    } else {
        state.addPlayer(team.id, data);
        UI.showToast(`${data.fullName} inscrito en la plantilla.`, 'success');
    }

    UI.resetPlayerForm();
    refreshDetail();
}

function validatePlayer(team, data, editingId) {
    if (!data.fullName) {
        return { field: 'player-fullname', message: 'Escribe el nombre completo del jugador.' };
    }

    if (!data.shirtName) {
        return { field: 'player-shirtname', message: 'Escribe el nombre que llevará en la camiseta.' };
    }

    const number = Number(data.number);
    if (!Number.isInteger(number) || number < 1 || number > 99) {
        return { field: 'player-number', message: 'El dorsal debe ser un número entre 1 y 99.' };
    }

    const taken = state.findPlayerByNumber(team.id, String(number), editingId);
    if (taken) {
        return {
            field: 'player-number',
            message: `El dorsal ${number} ya lo usa ${taken.fullName}.`
        };
    }

    return null;
}

function startEditPlayer(player) {
    UI.fillPlayerForm(player);
    UI.setPlayerFormMode(true, player.fullName);

    const panel = document.getElementById('player-form-panel');
    panel.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    document.getElementById('player-fullname').focus();
}

async function confirmRemovePlayer(player) {
    const team = state.activeTeam;
    if (!team) return;

    const editingId = document.getElementById('player-id').value;

    const confirmed = await UI.showConfirm({
        title: 'Dar de baja al jugador',
        message: `${player.fullName} (#${player.number}) saldrá de la plantilla de ${team.name}.`,
        icon: 'trash',
        confirmText: 'Dar de baja'
    });

    if (!confirmed) return;

    state.removePlayer(team.id, player.id);
    if (editingId === player.id) UI.resetPlayerForm();
    UI.showToast(`${player.fullName} dado de baja.`, 'success');
    refreshDetail();
}

async function handleDeleteTeam() {
    const team = state.activeTeam;
    if (!team) return;

    const count = team.players.length;
    const playersLabel = `${count} ${count === 1 ? 'jugador' : 'jugadores'}`;

    const confirmed = await UI.showConfirm({
        title: 'Eliminar club del registro',
        message: `${team.name} y sus ${playersLabel} se eliminarán de forma permanente.`,
        icon: 'trash',
        confirmText: 'Eliminar club'
    });

    if (!confirmed) return;

    state.removeTeam(team.id);
    UI.showToast(`${team.name} eliminado del registro.`, 'success');
    goToList();
}

// --- Club name editing ---

function bindTeamNameEditing() {
    const editBtn = document.getElementById('edit-team-name-btn');
    const title = document.getElementById('detail-team-name');
    const input = document.getElementById('edit-team-name-input');

    const startEdit = () => {
        input.value = title.textContent;
        title.classList.add('hidden');
        editBtn.classList.add('hidden');
        input.classList.remove('hidden');
        input.focus();
        input.select();
    };

    const finishEdit = (save = true) => {
        if (input.classList.contains('hidden')) return;

        const newName = input.value.trim();
        input.classList.add('hidden');
        title.classList.remove('hidden');
        editBtn.classList.remove('hidden');

        if (!save || !newName) return;

        const team = state.activeTeam;
        if (!team) return;

        if (state.findTeamByName(newName, team.id)) {
            UI.showToast('Ya existe un club con ese nombre.', 'error');
            return;
        }

        if (newName.toUpperCase() !== team.name) {
            state.updateTeamName(team.id, newName);
            UI.showToast('Nombre del club actualizado.', 'success');
            refreshDetail();
            history.replaceState(
                { view: 'team-details', teamId: team.id },
                '',
                `#club/${slugify(team.name)}`
            );
        }
    };

    editBtn.addEventListener('click', startEdit);
    input.addEventListener('blur', () => finishEdit(true));
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            finishEdit(true);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            finishEdit(false);
        }
    });
}

// --- Backup ---

function bindBackup() {
    const fileInput = document.getElementById('backup-import');

    document.getElementById('backup-btn').addEventListener('click', () => UI.openBackup());
    document.getElementById('backup-close').addEventListener('click', () => UI.closeBackup());
    document.getElementById('backup-export').addEventListener('click', exportBackup);
    document.getElementById('backup-import-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', importBackup);
}

function exportBackup() {
    const json = state.exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `futbol-ver-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    UI.setBackupStatus(`Respaldo descargado con ${state.teams.length} clubes.`);
}

async function importBackup(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;

    try {
        const text = await file.text();

        let payload;
        try {
            payload = JSON.parse(text);
        } catch (error) {
            throw new Error('El archivo no es JSON válido.');
        }

        if (!payload || !Array.isArray(payload.teams)) {
            throw new Error('El archivo no contiene una lista de clubes.');
        }

        const incoming = payload.teams.length;
        const current = state.teams.length;

        const confirmed = await UI.showConfirm({
            title: 'Cargar respaldo',
            message: `Se reemplazarán los ${current} clubes actuales por los ${incoming} del archivo.`,
            icon: 'archive',
            confirmText: 'Cargar respaldo'
        });

        if (!confirmed) return;

        const imported = state.importData(payload);
        document.getElementById('search-teams').value = '';
        UI.closeBackup();
        goToList();
        UI.showToast(`Respaldo cargado: ${imported} ${imported === 1 ? 'club' : 'clubes'}.`, 'success');
    } catch (error) {
        UI.setBackupStatus(error.message || 'No se pudo cargar el respaldo.', true);
        UI.showToast('No se pudo cargar el respaldo.', 'error');
    } finally {
        input.value = '';
    }
}

// --- History ---

function handlePopState(event) {
    const view = event.state && event.state.view;

    if (view === 'team-details' && event.state.teamId != null) {
        const team = state.getTeam(event.state.teamId);
        if (team) {
            openTeam(team, false);
            return;
        }
    }

    goToList(false);
}
