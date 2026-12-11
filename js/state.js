// State Management for Gestor de Equipos de Fútbol — Registro de plantillas

const STORAGE_KEY = 'futbol_teams_v3_premium';

const POSITIONS = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

const INITIAL_DATA = {
    teams: [
        {
            id: 1,
            name: 'VACAS',
            city: 'TECUALA',
            players: [
                { fullName: 'Lionel Messi', shirtName: 'MESSI', number: '10', position: 'Delantero' }
            ]
        },
        {
            id: 2,
            name: 'CHARALES',
            city: 'MONTERREY',
            players: []
        }
    ]
};

function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function normalizeTeam(team) {
    const name = String(team && team.name || '').trim().toUpperCase();
    if (!name) return null;

    const players = Array.isArray(team.players) ? team.players : [];

    return {
        id: team.id != null ? team.id : makeId(),
        name,
        city: String(team.city || '').trim(),
        players: players
            .filter(player => player && String(player.fullName || '').trim())
            .map(player => ({
                id: player.id != null ? player.id : makeId(),
                fullName: String(player.fullName).trim(),
                shirtName: String(player.shirtName || '').trim().toUpperCase(),
                number: String(player.number == null ? '' : player.number).trim(),
                position: POSITIONS.includes(player.position) ? player.position : 'Mediocampista'
            }))
    };
}

class StateManager {
    constructor() {
        this.teams = this.loadState();
        this.activeTeam = null;
    }

    loadState() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed)) {
                    return this.normalizeTeams(parsed);
                }
            } catch (e) {
                console.error('Error loading state:', e);
            }
        }
        return this.normalizeTeams(INITIAL_DATA.teams);
    }

    saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.teams));
    }

    normalizeTeams(rawTeams) {
        if (!Array.isArray(rawTeams)) return [];

        const seenIds = new Set();

        return rawTeams
            .map(normalizeTeam)
            .filter(Boolean)
            .map(team => {
                if (seenIds.has(team.id)) {
                    team.id = makeId();
                }
                seenIds.add(team.id);
                return team;
            });
    }

    getTeam(teamId) {
        return this.teams.find(team => team.id === teamId) || null;
    }

    getTeamIndex(teamId) {
        return this.teams.findIndex(team => team.id === teamId);
    }

    addTeam(name, city = '') {
        const newTeam = {
            id: makeId(),
            name: String(name).trim().toUpperCase(),
            city: String(city).trim(),
            players: []
        };
        this.teams.push(newTeam);
        this.saveState();
        return newTeam;
    }

    removeTeam(teamId) {
        const index = this.getTeamIndex(teamId);
        if (index === -1) return false;
        this.teams.splice(index, 1);
        this.saveState();
        return true;
    }

    updateTeamName(teamId, newName) {
        const team = this.getTeam(teamId);
        if (!team) return false;
        team.name = String(newName).trim().toUpperCase();
        this.saveState();
        return true;
    }

    findTeamByName(name, exceptId = null) {
        const target = String(name).trim().toUpperCase();
        return this.teams.find(team => team.id !== exceptId && team.name === target) || null;
    }

    addPlayer(teamId, player) {
        const team = this.getTeam(teamId);
        if (!team) return null;

        const newPlayer = {
            id: makeId(),
            fullName: String(player.fullName).trim(),
            shirtName: String(player.shirtName).trim().toUpperCase(),
            number: String(player.number),
            position: player.position
        };
        team.players.push(newPlayer);
        this.saveState();
        return newPlayer;
    }

    updatePlayer(teamId, playerId, data) {
        const team = this.getTeam(teamId);
        if (!team) return false;

        const player = team.players.find(item => item.id === playerId);
        if (!player) return false;

        Object.assign(player, {
            fullName: String(data.fullName).trim(),
            shirtName: String(data.shirtName).trim().toUpperCase(),
            number: String(data.number),
            position: data.position
        });
        this.saveState();
        return true;
    }

    removePlayer(teamId, playerId) {
        const team = this.getTeam(teamId);
        if (!team) return false;

        const index = team.players.findIndex(item => item.id === playerId);
        if (index === -1) return false;

        team.players.splice(index, 1);
        this.saveState();
        return true;
    }

    findPlayerByNumber(teamId, number, exceptPlayerId = null) {
        const team = this.getTeam(teamId);
        if (!team) return null;

        const target = String(number).trim();
        return team.players.find(
            player => player.id !== exceptPlayerId && player.number === target
        ) || null;
    }

    getPlayerCount() {
        return this.teams.reduce((total, team) => total + team.players.length, 0);
    }

    searchTeams(query) {
        const q = String(query).trim().toLowerCase();
        if (!q) return this.teams;

        return this.teams.filter(team =>
            team.name.toLowerCase().includes(q) ||
            team.city.toLowerCase().includes(q)
        );
    }

    exportData() {
        return JSON.stringify({
            app: 'futbol-ver',
            version: 1,
            exportedAt: new Date().toISOString(),
            teams: this.teams
        }, null, 2);
    }

    importData(payload) {
        if (!payload || !Array.isArray(payload.teams)) {
            throw new Error('El archivo no contiene una lista de clubes.');
        }

        const teams = this.normalizeTeams(payload.teams);
        if (!teams.length) {
            throw new Error('El archivo no tiene clubes legibles.');
        }

        this.teams = teams;
        this.activeTeam = null;
        this.saveState();
        return teams.length;
    }
}

const state = new StateManager();
