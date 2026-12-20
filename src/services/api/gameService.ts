const BASE_URL = 'https://www.freetogame.com/api';

export type Game = {
    id: number;
    title: string;
    genre: string;
    platform: string;
    short_description: string;
    thumbnail: string;
    game_url: string;
};

export type GameDetail = {
    id: number;
    title: string;
    thumbnail: string;
    description: string;
    genre: string;
    platform: string;
    publisher: string;
    developer: string;
    release_date: string;
    game_url: string;
    freetogame_profile_url: string;
};

export const GAME_GENRES = [
    'mmorpg',
    'shooter',
    'strategy',
    'moba',
    'racing',
    'sports',
    'social',
    'sandbox',
    'open-world',
    'survival',
    'pvp',
    'pve',
    'pixel',
    'voxel',
    'zombie',
    'turn-based',
    'first-person',
    'third-Person',
    'top-down',
    'tank',
    'space',
    'sailing',
    'side-scroller',
    'superhero',
    'permadeath',
    'card',
    'battle-royale',
    'mmo',
    'mmofps',
    'mmotps',
    'fighting',
    'action-rpg',
    'action',
    'military',
    'martial-arts',
    'flight',
    'low-spec',
    'tower-defense',
    'horror',
    'mmorts',
];

// İnsan okunabilir format
export const GAME_GENRE_LABELS: Record<string, string> = {
    'mmorpg': 'MMORPG',
    'shooter': 'Shooter',
    'strategy': 'Strategy',
    'moba': 'MOBA',
    'racing': 'Racing',
    'sports': 'Sports',
    'social': 'Social',
    'sandbox': 'Sandbox',
    'open-world': 'Open World',
    'survival': 'Survival',
    'pvp': 'PvP',
    'pve': 'PvE',
    'pixel': 'Pixel',
    'voxel': 'Voxel',
    'zombie': 'Zombie',
    'turn-based': 'Turn-Based',
    'first-person': 'First Person',
    'third-Person': 'Third Person',
    'top-down': 'Top-Down',
    'tank': 'Tank',
    'space': 'Space',
    'sailing': 'Sailing',
    'side-scroller': 'Side-Scroller',
    'superhero': 'Superhero',
    'permadeath': 'Permadeath',
    'card': 'Card Games',
    'battle-royale': 'Battle Royale',
    'mmo': 'MMO',
    'mmofps': 'MMOFPS',
    'mmotps': 'MMOTPS',
    'fighting': 'Fighting',
    'action-rpg': 'Action RPG',
    'action': 'Action',
    'military': 'Military',
    'martial-arts': 'Martial Arts',
    'flight': 'Flight',
    'low-spec': 'Low Spec',
    'tower-defense': 'Tower Defense',
    'horror': 'Horror',
    'mmorts': 'MMORTS',
};

export async function fetchGamesByGenre(genre: string, limit?: number): Promise<Game[]> {
    const res = await fetch(`${BASE_URL}/games?category=${genre}&sort-by=popularity`);
    if (!res.ok) throw new Error('Failed to fetch games');
    const games: Game[] = await res.json();
    return limit ? games.slice(0, limit) : games;
}

// Tekil oyun için tam detay: publisher, developer, release_date, tam description vb.
export async function fetchGameDetail(id: number): Promise<GameDetail | null> {
    try {
        const res = await fetch(`${BASE_URL}/game?id=${id}`);
        if (!res.ok) return null;
        const data = await res.json();
        if (!data || !data.id) return null;
        return data as GameDetail;
    } catch {
        return null;
    }
}