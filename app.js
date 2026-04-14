// Main Controller for Futbol Ver v3.5 — Dark Sports Premium
import './style.css';
import { state } from './js/state.js';
import { UI } from './js/ui.js';

// --- Initialization ---

document.addEventListener('DOMContentLoaded', () => {
    console.log('⚽ Futbol Ver v3.5 — Dark Sports Premium');
    history.replaceState({ view: 'team-list' }, '', '#team-list');
    renderCurrentTeams();
});

// --- Browser Back/Forward Button Support ---

window.addEventListener('popstate', (e) => {
    if (e.state && e.state.view) {
        const viewId = e.state.view;
        
        if (viewId === 'team-details' && e.state.teamId) {
            const team = state.teams.find(t => t.id === e.state.teamId);
            if (team) {
                state.activeTeam = team;
                UI.showView('team-details', false);
                document.getElementById('detail-team-name').textContent = team.name;
                UI.renderPlayers(team.players, handleRemovePlayer);
                return;
            }
        }

        UI.showView(viewId, false);
        if (viewId === 'team-list') renderCurrentTeams();
    }
});

// --- Core Render ---

function renderCurrentTeams() {
    const query = document.getElementById('search-teams')?.value || '';
    const teams = state.searchTeams(query);
    UI.renderTeams(teams, (team) => {
        state.activeTeam = team;
        history.pushState({ view: 'team-details', teamId: team.id }, '', `#team/${team.name.toLowerCase()}`);
        UI.showView('team-details', false);
        document.getElementById('detail-team-name').textContent = team.name;
        UI.renderPlayers(team.players, handleRemovePlayer);
    });
}

async function handleRemovePlayer(index) {
    const player = state.activeTeam.players[index];
    if (!player) return;

    const confirmed = await UI.showConfirm({
        title: '¿Dar de baja a este jugador?',
        message: `${player.fullName} (#${player.number}) será eliminado de la plantilla.`,
        icon: '🗑️',
        confirmText: 'Sí, eliminar'
    });

    if (confirmed) {
        state.removePlayer(state.activeTeam.id, index);
        UI.renderPlayers(state.activeTeam.players, handleRemovePlayer);
        UI.showToast(`${player.fullName} ha sido dado de baja`, 'success');
    }
}

// --- Auth ---

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    const auth = state.login(user, pass);

    if (auth) {
        UI.setLoginState(true, auth.username);
        UI.showView('team-list');
        renderCurrentTeams();
        UI.showToast(`¡Bienvenido, ${auth.username}!`, 'success');
    } else {
        const error = document.getElementById('login-error');
        error.classList.remove('hidden');
        setTimeout(() => error.classList.add('hidden'), 3000);
    }
});

document.getElementById('logout-btn').addEventListener('click', () => {
    state.logout();
    UI.setLoginState(false);
});

// --- Navigation ---

document.getElementById('back-to-list').addEventListener('click', () => {
    UI.showView('team-list');
    renderCurrentTeams();
});

// --- Delete Team ---

document.getElementById('delete-team-btn').addEventListener('click', async () => {
    if (!state.activeTeam) return;

    const confirmed = await UI.showConfirm({
        title: '¿Eliminar este equipo?',
        message: `${state.activeTeam.name} y todos sus jugadores serán eliminados permanentemente.`,
        icon: '🗑️',
        confirmText: 'Sí, eliminar equipo'
    });

    if (confirmed) {
        const name = state.activeTeam.name;
        state.removeTeam(state.activeTeam.id);
        state.activeTeam = null;
        UI.showView('team-list');
        renderCurrentTeams();
        UI.showToast(`${name} ha sido eliminado`, 'success');
    }
});

// --- Edit Team Name ---

const editBtn = document.getElementById('edit-team-name-btn');
const titleH2 = document.getElementById('detail-team-name');
const editInput = document.getElementById('edit-team-name-input');

editBtn.addEventListener('click', () => {
    editInput.value = titleH2.textContent;
    titleH2.classList.add('hidden');
    editBtn.classList.add('hidden');
    editInput.classList.remove('hidden');
    editInput.focus();
    editInput.select();
});

const saveNameEdit = () => {
    const newName = editInput.value.trim();
    if (newName && state.activeTeam && newName !== state.activeTeam.name) {
        state.updateTeamName(state.activeTeam.id, newName);
        state.activeTeam.name = newName.toUpperCase();
        titleH2.textContent = state.activeTeam.name;
        UI.showToast('Nombre actualizado correctamente', 'success');
    }
    
    titleH2.classList.remove('hidden');
    editBtn.classList.remove('hidden');
    editInput.classList.add('hidden');
};

editInput.addEventListener('blur', saveNameEdit);

editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        saveNameEdit();
    } else if (e.key === 'Escape') {
        titleH2.classList.remove('hidden');
        editBtn.classList.remove('hidden');
        editInput.classList.add('hidden');
    }
});

// --- Search ---

document.getElementById('search-teams')?.addEventListener('input', () => {
    renderCurrentTeams();
});

// --- Quick Team Creation (inline) ---

document.getElementById('team-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('team-name').value.trim();
    if (!name) return;

    state.addTeam(name);
    document.getElementById('team-form').reset();
    renderCurrentTeams();
    UI.showToast(`${name.toUpperCase()} registrado`, 'success');
});

// --- Player Creation ---

document.getElementById('player-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.activeTeam) return;

    const newPlayer = {
        fullName: document.getElementById('player-fullname').value,
        shirtName: document.getElementById('player-shirtname').value,
        number: document.getElementById('player-number').value,
        position: document.getElementById('player-position').value
    };

    state.addPlayer(state.activeTeam.id, newPlayer);
    document.getElementById('player-form').reset();
    UI.renderPlayers(state.activeTeam.players, handleRemovePlayer);
    UI.showToast(`${newPlayer.fullName} inscrito en la plantilla`, 'success');
});

// --- Stepper Logic ---

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('step-btn')) {
        const input = e.target.parentElement.querySelector('input');
        const step = parseInt(e.target.dataset.step);
        const min = parseInt(input.min) || 0;
        const max = parseInt(input.max) || 99;
        
        let newValue = parseInt(input.value) + step;
        if (newValue >= min && newValue <= max) {
            input.value = newValue;
        }
    }
});
