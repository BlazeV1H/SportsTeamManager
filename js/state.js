// State Management for Futbol Ver v3.0

const STORAGE_KEY = 'futbol_teams_v3_premium';

const INITIAL_DATA = {
    users: [
        { username: 'ABNER', password: 'SALCHICHA12' },
        { username: 'PICHULA', password: 'PICHULA123' }
    ],
    teams: [
        {
            id: 1,
            name: 'VACAS',
            city: 'TECUALA',
            playersCount: 22,
            date: '2019-07-15',
            players: [
                { fullName: 'Lionel Messi', shirtName: 'MESSI', number: '10', position: 'Delantero' }
            ]
        },
        {
            id: 2,
            name: 'CHARALES',
            city: 'MONTERREY',
            playersCount: 28,
            date: '2019-10-29',
            players: []
        }
    ]
};

class StateManager {
    constructor() {
        this.currentUser = null;
        this.teams = this.loadState();
        this.activeTeam = null;
    }

    loadState() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('Error loading state:', e);
                return [...INITIAL_DATA.teams];
            }
        }
        return [...INITIAL_DATA.teams];
    }

    saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.teams));
    }

    login(username, password) {
        const user = INITIAL_DATA.users.find(u => u.username === username.toUpperCase() && u.password === password);
        if (user) {
            this.currentUser = user;
            return user;
        }
        return null;
    }

    logout() {
        this.currentUser = null;
    }

    addTeam(name) {
        const newTeam = {
            id: Date.now(),
            name: name.toUpperCase(),
            players: []
        };
        this.teams.push(newTeam);
        this.saveState();
        return newTeam;
    }

    addPlayer(teamId, player) {
        const team = this.teams.find(t => t.id === teamId);
        if (team) {
            team.players.push({
                ...player,
                id: Date.now()
            });
            this.saveState();
            return true;
        }
        return false;
    }

    removePlayer(teamId, playerIndex) {
        const team = this.teams.find(t => t.id === teamId);
        if (team && team.players[playerIndex]) {
            team.players.splice(playerIndex, 1);
            this.saveState();
            return true;
        }
        return false;
    }

    removeTeam(teamId) {
        const index = this.teams.findIndex(t => t.id === teamId);
        if (index !== -1) {
            this.teams.splice(index, 1);
            this.saveState();
            return true;
        }
        return false;
    }

    updateTeamName(teamId, newName) {
        const team = this.teams.find(t => t.id === teamId);
        if (team) {
            team.name = newName.toUpperCase();
            this.saveState();
            return true;
        }
        return false;
    }

    searchTeams(query) {
        if (!query) return this.teams;
        const q = query.toLowerCase();
        return this.teams.filter(t =>
            t.name.toLowerCase().includes(q) ||
            (t.city && t.city.toLowerCase().includes(q))
        );
    }
}

export const state = new StateManager();
