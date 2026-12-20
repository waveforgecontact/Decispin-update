// TheTVDB v4 API
// Attribution required: "Powered by TheTVDB" in footer/about
// Free for projects under $50k/year revenue

import { MOVIE_GENRE_PRESETS } from './omdbService';

const TVDB_API_KEY = '77b9e5ac-1534-42ec-b306-b8fd5d58a7c2';
const BASE_URL = 'https://api4.thetvdb.com/v4';

// ── Token cache ──────────────────────────────────────────────────
let cachedToken: string | null = null;
let tokenExpiry: number = 0;

async function getToken(): Promise<string> {
    const now = Date.now();
    // 23 günde bir yenile (1 ay geçerli, güvenli tarafta kal)
    if (cachedToken && now < tokenExpiry) {
        return cachedToken;
    }

    const res = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apikey: TVDB_API_KEY }),
    });

    if (!res.ok) throw new Error('TVDB login failed');

    const data = await res.json();
    cachedToken = data.data.token;
    tokenExpiry = now + 23 * 24 * 60 * 60 * 1000; // 23 gün
    return cachedToken!;
}

async function tvdbFetch(path: string): Promise<any> {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
    if (!res.ok) throw new Error(`TVDB fetch failed: ${path}`);
    return res.json();
}

// ── Types ────────────────────────────────────────────────────────
export type TVDBSeries = {
    id: number;
    name: string;
    slug: string;
    image?: string;
    firstAired?: string;
    lastAired?: string;
    nextAired?: string;
    score?: number;
    status?: { name: string };
    originalCountry?: string;
    originalLanguage?: string;
    overview?: string;
    genres?: { id: number; name: string }[];
    averageRuntime?: number;
    network?: string;
    year?: string;
};

export type TVDBGenre = {
    id: number;
    name: string;
    slug: string;
};

export type TVDBSearchResult = {
    objectID: string;
    name: string;
    type: string;
    year?: string;
    image_url?: string;
    overview?: string;
    genres?: string[];
    network?: string;
    status?: string;
    rating?: string;
    country?: string;
    primary_language?: string;
    tvdb_id?: string;
};

// ── Genre listesi ────────────────────────────────────────────────
let cachedGenres: TVDBGenre[] | null = null;

export async function fetchTVDBGenres(): Promise<TVDBGenre[]> {
    if (cachedGenres) return cachedGenres;
    try {
        const data = await tvdbFetch('/genres');
        cachedGenres = data.data ?? [];
        return cachedGenres!;
    } catch {
        // Fallback genre listesi
        return TVDB_GENRE_FALLBACK;
    }
}

// ── Genre bazlı seri araması ─────────────────────────────────────
// TVDB'de genre id bazlı filtreleme için search endpointini kullanıyoruz
export async function fetchSeriesByGenre(genreName: string, limit = 20): Promise<string[]> {
    try {
        // Önce genre id'sini bul
        const genres = await fetchTVDBGenres();
        const genre = genres.find(
            (g) => g.name.toLowerCase() === genreName.toLowerCase()
        );

        if (!genre) {
            // Genre bulunamazsa fallback listesine dön
            return TVDB_GENRE_SERIES[genreName] ?? [];
        }

        // TVDB search ile genre filtreli seri çek
        const data = await tvdbFetch(
            `/search?type=series&genres=${genre.id}&limit=${limit}`
        );

        const results: TVDBSearchResult[] = data.data ?? [];

        if (results.length === 0) {
            return TVDB_GENRE_SERIES[genreName] ?? [];
        }

        return results
            .filter((r) => r.name)
            .map((r) => r.name)
            .slice(0, limit);
    } catch {
        return TVDB_GENRE_SERIES[genreName] ?? [];
    }
}

// ── İsimle seri detayı getir (result ekranı için) ────────────────
export async function fetchSeriesDetailByName(name: string): Promise<TVDBSearchResult | null> {
    try {
        const data = await tvdbFetch(
            `/search?query=${encodeURIComponent(name)}&type=series&limit=1`
        );
        const results: TVDBSearchResult[] = data.data ?? [];
        return results[0] ?? null;
    } catch {
        return null;
    }
}

// ── Fallback genre listesi (API çökmesi durumunda) ───────────────
export const TVDB_GENRE_FALLBACK: TVDBGenre[] = [
    { id: 1, name: 'Action', slug: 'action' },
    { id: 2, name: 'Adventure', slug: 'adventure' },
    { id: 3, name: 'Animation', slug: 'animation' },
    { id: 4, name: 'Comedy', slug: 'comedy' },
    { id: 5, name: 'Crime', slug: 'crime' },
    { id: 6, name: 'Documentary', slug: 'documentary' },
    { id: 7, name: 'Drama', slug: 'drama' },
    { id: 8, name: 'Fantasy', slug: 'fantasy' },
    { id: 9, name: 'Horror', slug: 'horror' },
    { id: 10, name: 'Mystery', slug: 'mystery' },
    { id: 11, name: 'Romance', slug: 'romance' },
    { id: 12, name: 'Science Fiction', slug: 'science-fiction' },
    { id: 13, name: 'Thriller', slug: 'thriller' },
    { id: 14, name: 'Western', slug: 'western' },
    { id: 15, name: 'Anime', slug: 'anime' },
    { id: 16, name: 'Family', slug: 'family' },
    { id: 17, name: 'History', slug: 'history' },
    { id: 18, name: 'Sport', slug: 'sport' },
    { id: 19, name: 'War', slug: 'war' },
    { id: 20, name: 'Supernatural', slug: 'supernatural' },
    { id: 21, name: 'Musical', slug: 'musical' },
];

// ── Fallback seri listeleri (API çökmesi durumunda) ──────────────
export const TVDB_GENRE_SERIES: Record<string, string[]> = {
    Action: [
        '24', 'Jack Ryan', 'Strike Back', 'The Unit', 'Alias',
        'Prison Break', 'MacGyver', 'Agents of SHIELD', 'Arrow',
        'The Punisher', 'Daredevil', 'Reacher', 'The Boys',
        'Banshee', 'Burn Notice', 'Chuck', 'Person of Interest',
        'Nikita', 'Warrior', 'The Mandalorian',
    ],
    Adventure: [
        'Lost', 'The Walking Dead', 'Stranger Things', 'Dark',
        'Into the Badlands', 'Outlander', 'The Last Kingdom',
        'Frontier', 'Marco Polo', 'Stargate SG-1',
        'Battlestar Galactica', 'Firefly', 'Farscape',
        'The Expanse', 'Star Trek: The Next Generation',
        'Doctor Who', 'Merlin', 'Legend of the Seeker',
        'Spartacus', 'Black Sails',
    ],
    Animation: [
        'Rick and Morty', 'Arcane', 'Avatar: The Last Airbender',
        'Bojack Horseman', 'Futurama', 'Archer', 'Family Guy',
        'South Park', 'The Simpsons', 'Bob\'s Burgers',
        'Gravity Falls', 'Steven Universe', 'Over the Garden Wall',
        'Invincible', 'The Legend of Korra', 'Final Space',
        'Disenchantment', 'Castlevania', 'Primal', 'Clone Wars',
    ],
    Comedy: [
        'Seinfeld', 'Friends', 'The Office', 'Parks and Recreation',
        'Brooklyn Nine-Nine', 'Arrested Development', 'It\'s Always Sunny',
        'Curb Your Enthusiasm', 'Veep', 'Silicon Valley',
        'Schitt\'s Creek', 'What We Do in the Shadows',
        'Abbott Elementary', 'Ted Lasso', 'Fleabag',
        'Succession', 'Barry', 'Atlanta', 'Reservation Dogs',
        'Ghosts',
    ],
    Crime: [
        'The Wire', 'The Sopranos', 'Breaking Bad', 'Better Call Saul',
        'True Detective', 'Mindhunter', 'Ozark', 'Narcos',
        'Peaky Blinders', 'Boardwalk Empire', 'The Americans',
        'Fargo', 'Luther', 'The Shield', 'The Fall',
        'Mare of Easttown', 'Sharp Objects', 'Big Little Lies',
        'Top Boy', 'Snowfall',
    ],
    Documentary: [
        'Planet Earth', 'Blue Planet', 'Our Planet',
        'Making a Murderer', 'The Jinx', 'Wild Wild Country',
        'Tiger King', 'The Last Dance', 'Allen v. Farrow',
        'The Keepers', 'I Am a Killer', 'Don\'t F**k with Cats',
        'Conversations with a Killer', 'The Vow', 'Dirty Money',
        'Abstract', 'Chef\'s Table', 'Jiro Dreams of Sushi',
        'Inside Bill\'s Brain', 'The Defiant Ones',
    ],
    Drama: [
        'Breaking Bad', 'Game of Thrones', 'The Wire',
        'The Sopranos', 'Mad Men', 'Succession', 'Ozark',
        'The Crown', 'Chernobyl', 'Band of Brothers',
        'The Leftovers', 'Six Feet Under', 'Deadwood',
        'Rome', 'Halt and Catch Fire', 'Rectify',
        'The Americans', 'Justified', 'Homeland', 'Damages',
    ],
    Fantasy: [
        'Game of Thrones', 'House of the Dragon', 'The Witcher',
        'Lord of the Rings: The Rings of Power', 'The Wheel of Time',
        'Shadow and Bone', 'Merlin', 'Once Upon a Time',
        'American Gods', 'Carnival Row', 'His Dark Materials',
        'The Magicians', 'Jonathan Strange & Mr Norrell',
        'Legend of the Seeker', 'Camelot', 'Shannara Chronicles',
        'Into the Badlands', 'Cursed', 'The Sword in the Stone',
        'Reign',
    ],
    Horror: [
        'The Haunting of Hill House', 'American Horror Story',
        'Midnight Mass', 'Ratched', 'Bates Motel', 'Hannibal',
        'Penny Dreadful', 'Channel Zero', 'Marianne',
        'The Haunting of Bly Manor', 'Archive 81',
        'Slasher', 'Hemlock Grove', 'Salem',
        'The Terror', 'Lovecraft Country', 'Cruel Summer',
        'The Fall of the House of Usher', 'Servant', 'Brand New Cherry Flavor',
    ],
    Mystery: [
        'True Detective', 'Sharp Objects', 'The Sinner',
        'Mindhunter', 'Twin Peaks', 'The Killing', 'Broadchurch',
        'Sherlock', 'Monk', 'Psych', 'Columbo',
        'Castle', 'Elementary', 'Endeavour', 'Inspector Morse',
        'Midsomer Murders', 'Vera', 'Marcella', 'Happy Valley',
        'The Bay',
    ],
    Romance: [
        'Bridgerton', 'Outlander', 'Downton Abbey', 'Normal People',
        'Fleabag', 'Jane the Virgin', 'Virgin River', 'Sweet Magnolias',
        'The Kissing Booth', 'Emily in Paris', 'Ginny & Georgia',
        'Sex/Life', 'Fate: The Winx Saga', 'Anne with an E',
        'Call the Midwife', 'Poldark', 'Victoria', 'The Spanish Princess',
        'Sanditon', 'North & South',
    ],
    'Science Fiction': [
        'The Expanse', 'Battlestar Galactica', 'Black Mirror',
        'Westworld', 'Severance', 'Fringe', 'Firefly',
        'Altered Carbon', 'Humans', 'Orphan Black',
        'Star Trek: Discovery', 'For All Mankind', 'Foundation',
        'Raised by Wolves', 'See', 'Station Eleven',
        'Devs', '3 Body Problem', 'Pantheon', 'Counterpart',
    ],
    Thriller: [
        'Killing Eve', 'The Americans', 'Homeland', 'Ozark',
        'You', 'Mindhunter', 'Bodyguard', 'Peaky Blinders',
        'Paranoid', 'Behind Her Eyes', 'The Undoing',
        'Nine Perfect Strangers', 'The Diplomat',
        'Slow Horses', 'Jack Ryan', 'Quantico',
        'Designated Survivor', 'Nikita', 'Mr Robot', '24',
    ],
    Western: [
        'Yellowstone', 'Deadwood', '1883', '1923',
        'Justified', 'Longmire', 'Hell on Wheels',
        'The Son', 'Godless', 'Westworld',
        'The Terror', 'Into the West', 'Dr Quinn Medicine Woman',
        'Rawhide', 'Gunsmoke', 'Bonanza',
        'Big Sky', 'Walker', 'The Virginian', 'The Rifleman',
    ],
    Anime: [
        'Attack on Titan', 'Death Note', 'Fullmetal Alchemist',
        'Naruto', 'One Piece', 'Demon Slayer', 'Jujutsu Kaisen',
        'My Hero Academia', 'Sword Art Online', 'Dragon Ball Z',
        'Hunter x Hunter', 'Vinland Saga', 'Mob Psycho 100',
        'Cowboy Bebop', 'Neon Genesis Evangelion', 'Steins;Gate',
        'Your Lie in April', 'Violet Evergarden', 'Made in Abyss',
        'Spy x Family',
    ],
    Family: [
        'Stranger Things', 'The Umbrella Academy', 'Lost in Space',
        'Anne with an E', 'Avatar: The Last Airbender', 'Gravity Falls',
        'Bluey', 'Miraculous Ladybug', 'Dark Crystal',
        'The Baby-Sitters Club', 'Julie and the Phantoms',
        'On My Block', 'The Haunting of Bly Manor',
        'Milo Murphy\'s Law', 'The Owl House', 'She-Ra',
        'Hilda', 'Kipo', 'Carmen Sandiego', 'Disenchantment',
    ],
    History: [
        'Vikings', 'Rome', 'Spartacus', 'Band of Brothers',
        'The Pacific', 'Generation Kill', 'Chernobyl',
        'Versailles', 'The Last Kingdom', 'Marco Polo',
        'Barbarians', 'The Tudors', 'The Borgias',
        'Medici', 'Reign', 'Black Sails', 'Turn: Washington\'s Spies',
        'Hell on Wheels', 'The Terror', 'Taboo',
    ],
    Supernatural: [
        'Supernatural', 'The X-Files', 'Buffy the Vampire Slayer',
        'Angel', 'Charmed', 'Being Human', 'The Originals',
        'Legacies', 'The Vampire Diaries', 'Grimm',
        'Once Upon a Time', 'Sleepy Hollow', 'Teen Wolf',
        'Lucifer', 'iZombie', 'Dead Like Me',
        'Pushing Daisies', 'Constantine', 'Wynonna Earp', 'Reaper',
    ],
};

// Category ekranı için görüntülenecek genre listesi
export const TVDB_DISPLAY_GENRES = [
    'Drama', 'Comedy', 'Crime', 'Thriller', 'Action',
    'Adventure', 'Science Fiction', 'Fantasy', 'Horror',
    'Mystery', 'Anime', 'Documentary', 'History',
    'Supernatural', 'Romance', 'Animation', 'Family',
    'Western',
] as const;

export type TVDBGenreName = (typeof TVDB_DISPLAY_GENRES)[number];

export type TVDBContentType = 'series' | 'movie';

export type TVDBTitleSummary = {
    id: string;
    name: string;
    type: 'series' | 'movie';
    image?: string;
    overview?: string;
    genres: string[];
    year?: string;
    status?: string;
    rating?: string;
    network?: string;
    country?: string;
    language?: string;
};

function normalizeGenreName(name: string): string {
    const normalized = name.trim().toLowerCase();
    const map: Record<string, string> = {
        'sci-fi': 'science fiction',
        'science-fiction': 'science fiction',
        'scifi': 'science fiction',
    };
    return map[normalized] ?? normalized;
}

function mapSearchResultToSummary(item: TVDBSearchResult, fallbackType: TVDBContentType): TVDBTitleSummary {
    return {
        id: item.tvdb_id ?? item.objectID ?? item.name,
        name: item.name,
        type: (item.type === 'movie' ? 'movie' : 'series'),
        image: item.image_url,
        overview: item.overview,
        genres: item.genres ?? [],
        year: item.year,
        status: item.status,
        rating: item.rating,
        network: item.network,
        country: item.country,
        language: item.primary_language,
    };
}

async function fetchTitlesByGenre(genreName: string, type: TVDBContentType, limit = 20): Promise<TVDBTitleSummary[]> {
    try {
        const genres = await fetchTVDBGenres();
        const normalizedGenre = normalizeGenreName(genreName);
        const genre = genres.find((g) => normalizeGenreName(g.name) === normalizedGenre);

        if (!genre) return [];

        // /movies/filter veya /series/filter endpointini genre ID filtresiyle kullan.
        // Düz /movies veya /series listesi genre parametresini yok sayar ve
        // filtrelenmemiş sonuç döner — bu yüzden /filter endpointi şart.
        const endpoint = type === 'movie' ? 'movies' : 'series';
        const allResults: any[] = [];
        let page = 0;

        while (allResults.length < limit * 3 && page < 5) {
            try {
                const data = await tvdbFetch(
                    `/${endpoint}/filter?genre=${genre.id}&page=${page}`
                );
                const pageResults: any[] = data.data ?? [];
                if (pageResults.length === 0) break;
                allResults.push(...pageResults);
                if (pageResults.length < 100) break;
                page++;
            } catch {
                break;
            }
        }

        if (allResults.length === 0) return [];

        // score (popularite) gore sirala
        const sorted = allResults
            .filter((item) => item.name)
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

        const mapped: TVDBTitleSummary[] = sorted.map((item) => ({
            id: String(item.id),
            name: item.name ?? '',
            type,
            image: item.image ?? item.thumbnail ?? undefined,
            overview: item.overview ?? undefined,
            genres: (item.genres ?? []).map((g: any) => (typeof g === 'string' ? g : g.name ?? '')),
            year: item.year ?? (item.firstAired ? item.firstAired.split('-')[0] : undefined),
            status: item.status?.name ?? undefined,
        }));

        const unique = mapped
            .filter((item) => item.name.trim().length > 0)
            .filter((item, index, arr) => arr.findIndex((x) => x.name === item.name) === index);

        return unique.slice(0, limit);
    } catch {
        return [];
    }
}

export async function fetchTVDBSeriesByGenre(genreName: string, limit = 50): Promise<TVDBTitleSummary[]> {
    const tvdbResults = await fetchTitlesByGenre(genreName, 'series', limit);

    // Kült/bilindik dizileri garantilemek için preset listeyle birleştir
    const presetNames = TVDB_GENRE_SERIES[genreName] ?? [];
    const presetItems: TVDBTitleSummary[] = presetNames.map((name, index) => ({
        id: `preset-series-${genreName}-${index}`,
        name,
        type: 'series' as TVDBContentType,
        genres: [genreName],
    }));

    // Preset'ler (genre'ye özgü, doğrulanmış) önce gelsin; TVDB sonuçları
    // yalnızca preset'lerde olmayan ek diziler olarak sona eklenir. Böylece
    // TVDB filtresi beklenmedik/alakasız sonuç döndürse bile kullanıcı önce
    // doğru genre'ye ait dizileri görür.
    const presetNameSet = new Set(presetItems.map((p) => p.name.toLowerCase()));
    const tvdbExtra = tvdbResults.filter((r) => !presetNameSet.has(r.name.toLowerCase()));

    const combined = [...presetItems, ...tvdbExtra];
    return combined.slice(0, limit);
}

export async function fetchTVDBMoviesByGenre(
    genreName: string,
    limit = 50,
    fallbackTitles: string[] = []
): Promise<TVDBTitleSummary[]> {
    const tvdbResults = await fetchTitlesByGenre(genreName, 'movie', limit);

    // Kült/bilindik filmleri garantilemek için kapsamlı preset listeyle birleştir
    const presetNames = fallbackTitles.length > 0
        ? fallbackTitles
        : (MOVIE_GENRE_PRESETS[genreName] ?? TVDB_GENRE_MOVIE_FALLBACK[genreName] ?? []);

    const presetItems: TVDBTitleSummary[] = presetNames.map((name, index) => ({
        id: `preset-movie-${genreName}-${index}`,
        name,
        type: 'movie' as TVDBContentType,
        genres: [genreName],
    }));

    // Preset'ler (genre'ye özgü) önce gelsin; TVDB'nin genre filtresi güvenilir olmadığından
    // TVDB sonuçları yalnızca preset'lerde olmayan ek filmler olarak sona eklenir.
    const presetNameSet = new Set(presetItems.map((p) => p.name.toLowerCase()));
    const tvdbExtra = tvdbResults.filter((r) => !presetNameSet.has(r.name.toLowerCase()));

    const combined = [...presetItems, ...tvdbExtra];
    return combined.slice(0, limit);
}

export async function fetchTVDBTitleByName(
    name: string,
    preferredType?: TVDBContentType
): Promise<TVDBTitleSummary | null> {
    try {
        const typeQuery = preferredType ? `&type=${preferredType}` : '';
        const data = await tvdbFetch(`/search?query=${encodeURIComponent(name)}${typeQuery}&limit=6`);
        const results: TVDBSearchResult[] = data.data ?? [];
        if (results.length === 0) return null;

        const bestMatch = results.find((item) => item.name?.toLowerCase() === name.toLowerCase())
            ?? results.find((item) => item.name?.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(item.name?.toLowerCase() ?? ''))
            ?? results[0];

        return mapSearchResultToSummary(bestMatch, preferredType ?? 'series');
    } catch {
        return null;
    }
}

// ── Movie fallback listeleri (TVDB boş dönerse) ──────────────────
export const TVDB_GENRE_MOVIE_FALLBACK: Record<string, string[]> = {
    Action: [
        'John Wick', 'Mad Max: Fury Road', 'The Dark Knight', 'Gladiator', 'Die Hard',
        'Top Gun: Maverick', 'The Matrix', 'Terminator 2: Judgment Day', 'Heat',
        'Mission: Impossible', 'The Raid', 'Edge of Tomorrow', 'Atomic Blonde',
        'Nobody', 'Extraction', 'Sicario', 'Collateral', 'Kill Bill: Volume 1',
        'The Bourne Identity', 'Black Hawk Down', 'The Equalizer', 'Fast Five',
    ],
    Adventure: [
        'Raiders of the Lost Ark', 'Jurassic Park', 'The Revenant', 'Interstellar',
        'Cast Away', 'The Martian', 'Into the Wild', 'Life of Pi', 'Everest',
        '127 Hours', 'Apocalypse Now', 'Master and Commander', 'Free Solo',
        'Alive', 'Deliverance', 'The Way Back', 'Kon-Tiki', 'Touching the Void',
    ],
    Animation: [
        'Spider-Man: Into the Spider-Verse', 'Spirited Away', 'The Lion King',
        'Toy Story', 'Up', 'WALL-E', 'Coco', 'Soul', 'Inside Out',
        'Princess Mononoke', 'Howls Moving Castle', 'Akira', 'The Incredibles',
        'Ratatouille', 'Finding Nemo', 'Kubo and the Two Strings', 'Persepolis',
    ],
    Biography: [
        'The Social Network', 'Oppenheimer', 'Ford v Ferrari', 'Bohemian Rhapsody',
        'The Imitation Game', 'Selma', 'Ray', 'Walk the Line', 'Lincoln',
        'Moneyball', 'The Big Short', 'Catch Me If You Can', 'A Beautiful Mind',
        'Malcolm X', 'Gandhi', 'BlacKkKlansman', 'The Aviator', 'Darkest Hour',
    ],
    Comedy: [
        'Superbad', 'The Hangover', 'Game Night', 'The Grand Budapest Hotel',
        'Knives Out', 'Bridesmaids', 'Groundhog Day', 'The Big Lebowski',
        'Office Space', 'Idiocracy', 'In Bruges', 'Hot Fuzz', 'Shaun of the Dead',
        'Airplane!', 'Ferris Buellers Day Off', 'Mean Girls', 'Little Miss Sunshine',
    ],
    Crime: [
        'The Godfather', 'Pulp Fiction', 'Goodfellas', 'Heat', 'Zodiac',
        'No Country for Old Men', 'Prisoners', 'Fargo', 'The Departed',
        'Chinatown', 'Scarface', 'The Usual Suspects', 'Reservoir Dogs',
        'City of God', 'Drive', 'Se7en', 'Nightcrawler', 'Mystic River',
    ],
    Documentary: [
        'Free Solo', 'The Last Dance', 'Amy', 'Searching for Sugar Man',
        'I Am Not Your Negro', 'The Act of Killing', 'Icarus', 'Citizenfour',
        'Man on Wire', 'Jiro Dreams of Sushi', '13th', 'Blackfish', 'Senna',
        'Exit Through the Gift Shop', 'Hoop Dreams', 'When We Were Kings',
    ],
    Drama: [
        'The Shawshank Redemption', 'Forrest Gump', 'Schindlers List',
        'Good Will Hunting', 'Manchester by the Sea', 'Moonlight', 'Nomadland',
        'Marriage Story', 'Roma', 'There Will Be Blood', 'Boyhood', 'Joker',
        'Parasite', 'The Father', 'Whiplash', 'Black Swan', 'Requiem for a Dream',
    ],
    Fantasy: [
        'The Lord of the Rings: The Fellowship of the Ring',
        'The Lord of the Rings: The Two Towers',
        'The Lord of the Rings: The Return of the King',
        'Pans Labyrinth', 'The Princess Bride', 'Big Fish', 'Stardust',
        'The Shape of Water', 'Amelie', 'Midnight in Paris', 'A Monster Calls',
        'Spirited Away', 'Princess Mononoke', 'Edward Scissorhands',
    ],
    History: [
        'Braveheart', 'Lincoln', 'Lawrence of Arabia', 'Dunkirk', 'Hacksaw Ridge',
        '12 Years a Slave', 'Schindlers List', 'The Pianist', 'The Kings Speech',
        'Darkest Hour', 'Saving Private Ryan', '1917', 'Fury', 'Apocalypse Now',
        'Gandhi', 'Selma', 'BlacKkKlansman', 'Dances with Wolves',
    ],
    Horror: [
        'Get Out', 'Hereditary', 'The Shining', 'A Quiet Place', 'Midsommar',
        'The Conjuring', 'Us', 'The Witch', 'Annihilation', 'Halloween',
        'The Exorcist', 'Alien', 'The Thing', 'Jaws', 'Psycho',
        'It Follows', 'The Lighthouse', 'Mandy', 'Possessor', 'Raw',
    ],
    Mystery: [
        'Gone Girl', 'Knives Out', 'Se7en', 'Shutter Island', 'Memento',
        'The Prestige', 'Rear Window', 'Zodiac', 'Prisoners', 'Chinatown',
        'Mulholland Drive', 'The Girl with the Dragon Tattoo', 'Vertigo',
        'The Third Man', 'The Maltese Falcon', 'Brick', 'Glass Onion',
    ],
    Romance: [
        'The Notebook', 'La La Land', 'Before Sunrise', 'Before Sunset',
        'Eternal Sunshine of the Spotless Mind', 'About Time', '500 Days of Summer',
        'When Harry Met Sally', 'Titanic', 'Casablanca', 'Pride and Prejudice',
        'Call Me by Your Name', 'Her', 'Lost in Translation', 'In the Mood for Love',
    ],
    'Science Fiction': [
        'Interstellar', 'Blade Runner 2049', 'The Matrix', 'Dune', 'Arrival',
        'Ex Machina', 'Inception', 'Annihilation', 'Her', 'Moon', 'Gravity',
        '2001: A Space Odyssey', 'Alien', 'District 9', 'Children of Men',
        'Minority Report', 'Brazil', 'Twelve Monkeys', 'Primer', 'Under the Skin',
    ],
    Thriller: [
        'Parasite', 'Gone Girl', 'Oldboy', 'The Silence of the Lambs', 'Se7en',
        'Zodiac', 'Nightcrawler', 'Prisoners', 'No Country for Old Men',
        'Sicario', 'Hell or High Water', 'Fargo', 'The Game', 'Rear Window',
        'Vertigo', 'Psycho', 'The Conversation', 'All the Presidents Men',
    ],
    War: [
        'Saving Private Ryan', 'Dunkirk', 'Apocalypse Now', 'Full Metal Jacket',
        'Hacksaw Ridge', '1917', 'Fury', 'The Thin Red Line', 'Platoon',
        'Das Boot', 'The Pianist', 'Life Is Beautiful', 'Come and See',
        'Schindlers List', 'The Hurt Locker', 'Zero Dark Thirty', 'American Sniper',
    ],
    Western: [
        'Once Upon a Time in the West', 'The Good, the Bad and the Ugly',
        'True Grit', 'Django Unchained', 'Unforgiven', 'Tombstone',
        'Butch Cassidy and the Sundance Kid', 'The Wild Bunch', 'High Noon',
        'The Magnificent Seven', '3:10 to Yuma', 'Dances with Wolves',
        'The Hateful Eight', 'Bone Tomahawk', 'News of the World',
    ],
    Anime: [
        'Spirited Away', 'Princess Mononoke', 'Akira', 'Ghost in the Shell',
        'Howls Moving Castle', 'The Tale of Princess Kaguya', 'Your Name',
        'A Silent Voice', 'Grave of the Fireflies', 'Wolf Children',
        'The Wind Rises', 'Nausicaa of the Valley of the Wind',
    ],
    Family: [
        'The Lion King', 'Toy Story', 'Finding Nemo', 'Up', 'Coco',
        'The Incredibles', 'Spirited Away', 'E.T. the Extra-Terrestrial',
        'Home Alone', 'Matilda', 'The Princess Bride', 'Babe',
        'My Neighbor Totoro', 'Paddington 2', 'Fantastic Mr. Fox',
    ],
    Supernatural: [
        'The Shining', 'Hereditary', 'The Witch', 'Midsommar',
        'The Conjuring', 'A Ghost Story', 'The Others', 'Sinister',
        'Insidious', 'Get Out', 'Us', 'Doctor Strange',
    ],
    'Sci-Fi': [
        'Interstellar', 'Blade Runner 2049', 'The Matrix', 'Dune',
        'Arrival', 'Ex Machina', 'Inception', 'Annihilation',
        'Her', 'Moon', 'Gravity', 'The Martian', 'Contact',
        '2001: A Space Odyssey', 'Alien', 'District 9', 'Children of Men',
        'Minority Report', 'Brazil', 'Twelve Monkeys', 'Primer', 'Under the Skin',
        'Edge of Tomorrow', 'Terminator 2: Judgment Day', 'RoboCop',
    ],
    Musical: [
        'La La Land', 'The Greatest Showman', 'Mamma Mia', 'Chicago',
        'Grease', 'Moulin Rouge!', 'Bohemian Rhapsody', 'Rocketman',
        'Yesterday', 'Walk the Line', 'Ray', 'Dreamgirls', 'Hairspray',
        'Little Shop of Horrors', 'Sweeney Todd: The Demon Barber of Fleet Street',
        'Cabaret', 'West Side Story', 'Singin\' in the Rain', 'The Sound of Music',
        'Mary Poppins', 'Once', 'Inside Llewyn Davis', 'Whiplash',
    ],
    Sport: [
        'Rocky', 'Moneyball', 'Rush', 'The Fighter', 'Ford v Ferrari',
        'I Tonya', 'Creed', 'Raging Bull', 'Ali', 'Million Dollar Baby',
        'Cinderella Man', 'Eddie the Eagle', 'Cool Runnings', 'Rudy',
        'Remember the Titans', 'Coach Carter', 'Miracle', 'The Blind Side',
        'Invictus', 'The Damned United', 'Senna', 'Warrior', 'Southpaw',
        'Foxcatcher', 'Battle of the Sexes', 'Hoop Dreams', 'When We Were Kings',
    ],
};