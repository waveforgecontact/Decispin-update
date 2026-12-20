const RAWG_BASE_URL = 'https://api.rawg.io/api';

// NOT: EXPO_PUBLIC_ ile başlayan değişkenler build'e gömülür, yani gerçek bir gizlilik sağlamaz.
// Yine de key'i koddan çıkarıp .env'e taşımak iyi bir pratik:
// EXPO_PUBLIC_RAWG_API_KEY=230a315b522648998bf52fd6d82a4670
const RAWG_API_KEY = process.env.EXPO_PUBLIC_RAWG_API_KEY ?? '230a315b522648998bf52fd6d82a4670';

export type RawgGame = {
    id: number;
    name: string;
    background_image: string | null;
};

type RawgFilter =
    | { type: 'genre'; value: string }
    | { type: 'tag'; value: string };

// Tamamlama (fallback) için kullanılan RAWG filtreleri.
// Ana kaynak aşağıdaki CURATED_GAMES listesidir.
// 'all-time' için bilerek filtre YOK: bu kategori sadece elle seçilmiş adaylardan oluşur,
// API ile "rastgele popüler oyun" eklenmesini istemiyoruz.
export const RAWG_GENRE_FILTERS: Record<string, RawgFilter> = {
    'mmorpg': { type: 'genre', value: 'massively-multiplayer' },
    'shooter': { type: 'genre', value: 'shooter' },
    'battle-royale': { type: 'tag', value: 'battle-royale' },
    'racing': { type: 'genre', value: 'racing' },
    'strategy': { type: 'genre', value: 'strategy' },
    'fighting': { type: 'genre', value: 'fighting' },
    'action-rpg': { type: 'tag', value: 'action-rpg' },
    'sandbox': { type: 'tag', value: 'sandbox' },
};

// Her kategori için elle seçilmiş, herkesin bildiği oyunlar.
// RAWG'ın tag/genre verisi tutarsız olduğu için turnuvaya asıl bu liste girer.
// Sıra önemli: limit küçükse (örn. kapak için 5) baştaki oyunlar kullanılır,
// bu yüzden en ikonik oyunlar başta durur.
// İsim eşleşmezse oyun sessizce atlanır ve eksik kısım API ile tamamlanır.
export const CURATED_GAMES: Record<string, string[]> = {
    // Tüm zamanların en iyisi (64'lük bracket). Listede bilerek 64'ten fazla aday var:
    // bazı isimler RAWG'da bulunamazsa bile 64'ü doldurabilelim. Sıra ikonikten adaya doğru.
    // Hepsi "tüm zamanların en iyisi" tartışmalarında gerçekten adı geçen oyunlar;
    // farklı dönem ve türlerden dengeli dağıtıldı.
    'all-time': [
        'The Legend of Zelda: Ocarina of Time', 'The Legend of Zelda: Breath of the Wild', 'The Witcher 3: Wild Hunt', 'Red Dead Redemption 2',
        'Grand Theft Auto V', 'Elden Ring', 'Minecraft', 'Half-Life 2',
        'Portal 2', 'The Elder Scrolls V: Skyrim', 'Super Mario Bros.', 'Super Mario 64',
        'Tetris', 'God of War (2018)', 'The Last of Us', 'Dark Souls',
        'Mass Effect 2', "Baldur's Gate 3", 'Bloodborne', 'Fallout: New Vegas',
        'Resident Evil 4', 'Metal Gear Solid 3: Snake Eater', 'Final Fantasy VII', 'Chrono Trigger',
        'Pokémon Red and Blue', 'Super Metroid', 'DOOM (1993)', 'Counter-Strike: Global Offensive',
        'World of Warcraft', 'StarCraft', 'Sid Meier’s Civilization VI', 'Age of Empires II: Definitive Edition',
        'Diablo II', 'Warcraft III: Reign of Chaos', 'Half-Life', 'BioShock',
        'Grand Theft Auto: San Andreas', 'Uncharted 2: Among Thieves', 'Hollow Knight', 'Celeste',
        'Stardew Valley', 'Hades', 'Undertale', 'Portal',
        'Disco Elysium', 'Sekiro: Shadows Die Twice', 'NieR: Automata', 'Persona 5 Royal',
        'Final Fantasy X', 'Shadow of the Colossus', 'Metroid Prime', 'Super Smash Bros. Ultimate',
        'Mario Kart 8 Deluxe', 'Street Fighter II', 'Overwatch', 'League of Legends',
        'Dota 2', 'Rocket League', 'Fortnite', 'PUBG: BATTLEGROUNDS',
        'Left 4 Dead 2', 'Team Fortress 2', 'Call of Duty 4: Modern Warfare', 'Halo: Combat Evolved',
        'Gears of War', 'Fallout 3', 'Deus Ex', 'System Shock 2',
        'Silent Hill 2', 'Metal Gear Solid', "Assassin's Creed II", 'Batman: Arkham City',
        'Dishonored', 'Red Dead Redemption', 'Terraria', 'Animal Crossing: New Horizons',
        'The Legend of Zelda: A Link to the Past', 'Grand Theft Auto: Vice City', "The Legend of Zelda: Majora's Mask", 'Outer Wilds',
    ],
    'battle-royale': [
        'Fortnite', 'PUBG: BATTLEGROUNDS', 'Apex Legends', 'Call of Duty: Warzone',
        'Fall Guys', 'Garena Free Fire', 'PUBG Mobile', 'Call of Duty: Mobile',
        'Naraka: Bladepoint', 'H1Z1', 'Realm Royale', 'Hyper Scape',
        'Super Animal Royale', 'Tetris 99', 'Spellbreak', 'Ring of Elysium',
        'Call of Duty: Black Ops 4', 'Population: ONE', 'Rules of Survival', 'Knives Out',
        'Radical Heights', 'Darwin Project', 'Super People', 'Cuisine Royale',
        'Islands of Nyne', 'Apex Legends Mobile', 'Farlight 84', 'Totally Accurate Battlegrounds',
        'Bloodhunt', 'The Hunger Games: Survival', 'Auto Chess', 'Forza Horizon 4',
    ],
    'mmorpg': [
        'World of Warcraft', 'Final Fantasy XIV Online', 'The Elder Scrolls Online', 'Guild Wars 2',
        'RuneScape', 'Old School RuneScape', 'Lost Ark', 'Black Desert Online',
        'New World', 'Albion Online', 'Star Wars: The Old Republic', 'Lineage II',
        'Ragnarok Online', 'EVE Online', 'Blade & Soul', 'Aion',
        'MapleStory', 'Neverwinter', 'Dungeons & Dragons Online', 'The Lord of the Rings Online',
        'Star Trek Online', 'Destiny 2', 'Throne and Liberty', 'Guild Wars',
        'EverQuest', 'Ultima Online', 'Dark Age of Camelot', 'ArcheAge',
        'Dofus', 'Tibia', 'Rift', 'TERA',
    ],
    'shooter': [
        'Counter-Strike: Global Offensive', 'Counter-Strike 2', 'Call of Duty: Modern Warfare', 'Overwatch',
        'VALORANT', 'Apex Legends', 'Fortnite', "Tom Clancy's Rainbow Six Siege",
        'DOOM Eternal', 'Halo Infinite', 'Battlefield 1', 'Battlefield 4',
        'Borderlands 2', 'Team Fortress 2', 'Half-Life 2', 'Left 4 Dead 2',
        'Destiny 2', 'Titanfall 2', 'Far Cry 3', 'BioShock Infinite',
        'Gears 5', 'Crysis', 'Call of Duty: Black Ops', 'Call of Duty: Modern Warfare 2',
        'Quake III Arena', 'Unreal Tournament', 'Halo 3', 'Metro 2033',
        'Wolfenstein II: The New Colossus', 'Battlefield 3', 'DOOM', 'PUBG: BATTLEGROUNDS',
    ],
    'racing': [
        'Forza Horizon 5', 'Forza Horizon 4', 'Need for Speed: Most Wanted', 'Need for Speed: Underground 2',
        'Need for Speed: Heat', 'Need for Speed: Hot Pursuit', 'Gran Turismo 7', 'Gran Turismo Sport',
        'Mario Kart 8 Deluxe', 'Burnout Paradise', 'The Crew 2', 'Assetto Corsa',
        'DiRT Rally 2.0', 'F1 2021', 'Project CARS 2', 'Trackmania',
        'Rocket League', 'Asphalt 9: Legends', 'Split/Second', 'Forza Motorsport 7',
        'Need for Speed: Carbon', 'Midnight Club: Los Angeles', 'Test Drive Unlimited 2', 'Wreckfest',
        'Horizon Chase Turbo', 'Colin McRae Rally', 'Ridge Racer', 'Crash Team Racing Nitro-Fueled',
        'Need for Speed Payback', 'Gran Turismo 4', 'Burnout 3: Takedown', 'Mario Kart Wii',
    ],
    'strategy': [
        'Sid Meier’s Civilization VI', 'StarCraft II: Wings of Liberty', 'Age of Empires II: Definitive Edition', 'Age of Empires IV',
        'Warcraft III: Reign of Chaos', 'Total War: WARHAMMER III', 'XCOM 2', 'Command & Conquer: Red Alert 2',
        'Stellaris', 'Crusader Kings III', 'Europa Universalis IV', 'Hearts of Iron IV',
        'Company of Heroes 2', 'Anno 1800', 'Cities: Skylines', 'Humankind',
        'Sid Meier’s Civilization V', 'Rise of Nations', 'Dota 2', 'League of Legends',
        'Clash Royale', 'Clash of Clans', 'Northgard', 'Frostpunk',
        'They Are Billions', 'Total War: THREE KINGDOMS', 'Halo Wars 2', 'Plants vs. Zombies',
        'Heroes of Might and Magic III', 'Supreme Commander', 'Total War: Shogun 2', 'Banished',
    ],
    'fighting': [
        'Street Fighter V', 'Street Fighter 6', 'Tekken 7', 'Tekken 8',
        'Mortal Kombat 11', 'Mortal Kombat X', 'Super Smash Bros. Ultimate', 'DRAGON BALL FighterZ',
        'SoulCalibur VI', 'Injustice 2', 'Guilty Gear -Strive-', 'Killer Instinct',
        'Brawlhalla', 'Virtua Fighter 5', 'Super Street Fighter IV', 'Street Fighter II',
        'Mortal Kombat (2011)', 'Tekken 3', 'Marvel vs. Capcom 3', 'BlazBlue: Central Fiction',
        'Skullgirls', 'Naruto Shippuden: Ultimate Ninja Storm 4', 'Dead or Alive 6', 'SAMURAI SHODOWN',
        'The King of Fighters XV', 'Mortal Kombat 1', 'Injustice: Gods Among Us', 'SoulCalibur II',
        'Super Smash Bros. Brawl', 'Power Stone', 'UFC 4', 'Garou: Mark of the Wolves',
    ],
    'action-rpg': [
        'Diablo III', 'Diablo IV', 'Path of Exile', 'Diablo II',
        'Elden Ring', 'Dark Souls III', 'The Witcher 3: Wild Hunt', 'Genshin Impact',
        'Grim Dawn', 'Torchlight II', 'Titan Quest', 'Last Epoch',
        'Hades', 'Dark Souls', 'Bloodborne', 'Sekiro: Shadows Die Twice',
        'Monster Hunter: World', 'Cyberpunk 2077', 'Horizon Zero Dawn', 'Fallout 4',
        'The Elder Scrolls V: Skyrim', 'Nioh 2', 'Lies of P', 'God of War (2018)',
        'Kingdom Come: Deliverance', 'Dragon Age: Inquisition', 'Mass Effect 2', 'Kingdoms of Amalur: Reckoning',
        "Dragon's Dogma: Dark Arisen", 'Diablo Immortal', "Baldur's Gate 3", 'Dragon Age: Origins',
    ],
    'sandbox': [
        'Minecraft', 'Terraria', "Garry's Mod", 'Roblox',
        'Grand Theft Auto V', 'Grand Theft Auto: San Andreas', 'Rust', 'ARK: Survival Evolved',
        "Don't Starve", 'Stardew Valley', 'Space Engineers', 'Starbound',
        'The Sims 4', 'Red Dead Redemption 2', 'Kerbal Space Program', 'Subnautica',
        "No Man's Sky", 'Valheim', '7 Days to Die', 'Satisfactory',
        'Factorio', 'Fortnite', 'Teardown', 'Cube World',
        'Besiege', 'Planet Coaster', 'Scrap Mechanic', 'Grand Theft Auto IV',
        'Just Cause 3', 'Saints Row IV', 'The Forest', 'Raft',
    ],
};

const normalize = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// İsim → sonuç cache'i. Kapak (5 oyun) ve turnuva (32/64 oyun) aynı oyunları tekrar aratmasın.
const nameCache = new Map<string, Promise<RawgGame | null>>();

async function resolveGameByName(name: string): Promise<RawgGame | null> {
    const key = normalize(name);
    const cached = nameCache.get(key);
    if (cached) return cached;

    const promise = (async (): Promise<RawgGame | null> => {
        try {
            const params = new URLSearchParams({
                key: RAWG_API_KEY,
                search: name,
                search_precise: 'true',
                page_size: '5',
            });
            const res = await fetch(`${RAWG_BASE_URL}/games?${params.toString()}`);
            if (!res.ok) return null;

            const data = await res.json();
            const results = ((data.results ?? []) as RawgGame[]).filter((g) => !!g.background_image);
            if (results.length === 0) return null;

            // Tam isim eşleşmesi varsa onu al, yoksa en alakalı (ilk) sonucu.
            const exact = results.find((g) => normalize(g.name) === key);
            const best = exact ?? results[0];
            return { id: best.id, name: best.name, background_image: best.background_image };
        } catch {
            return null;
        }
    })();

    nameCache.set(key, promise);
    // Başarısız sonuç cache'te kalmasın, bir sonraki denemede tekrar denensin.
    promise.then((r) => {
        if (r === null) nameCache.delete(key);
    });
    return promise;
}

// Curated liste yetmezse eski yöntemle (kütüphaneye eklenme sayısı) tamamlamak için.
async function fetchRawgFallback(genreKey: string, pageSize: number): Promise<RawgGame[]> {
    const filter = RAWG_GENRE_FILTERS[genreKey];
    if (!filter) return [];

    const params = new URLSearchParams({
        key: RAWG_API_KEY,
        ordering: '-added',
        page_size: String(Math.min(40, Math.max(pageSize, 10))),
    });
    params.set(filter.type === 'genre' ? 'genres' : 'tags', filter.value);

    const res = await fetch(`${RAWG_BASE_URL}/games?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch RAWG games');

    const data = await res.json();
    return (data.results ?? []) as RawgGame[];
}

export async function fetchRawgGamesByGenre(genreKey: string, limit = 32): Promise<RawgGame[]> {
    const curatedNames = CURATED_GAMES[genreKey] ?? [];

    // 1) Önce bilindik oyunlar: sadece ihtiyaç kadarını (limit) aratıyoruz.
    //    Bazıları bulunamayabilir diye fazladan istiyoruz (büyük bracket'ta kayıp payı daha yüksek).
    const extra = limit >= 64 ? 12 : 6;
    const namesToResolve = curatedNames.slice(0, Math.min(curatedNames.length, limit + extra));
    const resolved = await Promise.all(namesToResolve.map(resolveGameByName));

    const result: RawgGame[] = [];
    const seenIds = new Set<number>();
    const seenNames = new Set<string>();

    const pushUnique = (g: RawgGame | null) => {
        if (!g || !g.background_image) return;
        const n = normalize(g.name);
        if (seenIds.has(g.id) || seenNames.has(n)) return;
        seenIds.add(g.id);
        seenNames.add(n);
        result.push(g);
    };

    resolved.forEach(pushUnique);

    // 2) Hâlâ eksikse API sıralamasıyla tamamla (all-time için filtre olmadığından boş döner).
    if (result.length < limit) {
        try {
            const fallback = await fetchRawgFallback(genreKey, limit);
            fallback.forEach(pushUnique);
        } catch (err) {
            // Curated sonuçlar yeterliyse hatayı yut, hiç sonuç yoksa yukarı fırlat.
            if (result.length === 0) throw err;
        }
    }

    return result.slice(0, limit);
}