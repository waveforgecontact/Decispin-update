import type { TournamentCategory } from '@/modules/tournament/types';

// NOT: sourceId değerleri:
// - tmdb-collection: /search/collection ile bulunan collection id (tek bir serinin filmleri)
// - tmdb-company: /search/company ile bulunan company id (bir stüdyonun TÜM filmleri)
//   Doğrulanmış ID'ler: Lucasfilm=1, Walt Disney Pictures=2, Pixar=3
// - tmdb-genre: TMDB'nin sabit genre id'si (bkz. tmdbService.ts TMDB_MOVIE_GENRE_FALLBACK)
//   Genre bazlı kategoriler `fetchTMDBItemsByGenre` ile çekilir ve minVoteCount filtresi
//   sayesinde sadece yeterince bilinen/oy almış filmler bracket'a girer — dandik/obscure
//   yapımlar elenir.
// - tmdb-top-rated: Belirli bir koleksiyon/stüdyo yok; TMDB'de çok oy almış filmler arasından
//   puana göre en yüksekler (bkz. tmdbService.ts fetchTMDBTopRatedItems).
//
// "group" alanı kategori listesindeki filtre çubuğu için kullanılır (Film / Oyun).
export const TOURNAMENT_CATEGORIES: TournamentCategory[] = [
    // Tüm zamanların en iyisi: 64'lük özel bracket, TMDB'de en çok oy alanlar arasından puana göre
    {
        id: 'all-time-movie',
        title: 'tournamentCategories.all-time-movie.title',
        subtitle: 'tournamentCategories.all-time-movie.subtitle',
        group: 'film',
        source: 'tmdb-top-rated',
        bracketSize: 64,
    },
    {
        id: 'mcu',
        title: 'tournamentCategories.mcu.title',
        subtitle: 'tournamentCategories.mcu.subtitle',
        group: 'film',
        source: 'tmdb-company',
        sourceId: 420, // Marvel Studios
    },
    {
        id: 'disney',
        title: 'tournamentCategories.disney.title',
        subtitle: 'tournamentCategories.disney.subtitle',
        group: 'film',
        source: 'tmdb-company',
        sourceId: 2, // Walt Disney Pictures
    },
    {
        id: 'pixar',
        title: 'tournamentCategories.pixar.title',
        subtitle: 'tournamentCategories.pixar.subtitle',
        group: 'film',
        source: 'tmdb-company',
        sourceId: 3, // Pixar
    },
    {
        id: 'star-wars',
        title: 'tournamentCategories.star-wars.title',
        subtitle: 'tournamentCategories.star-wars.subtitle',
        group: 'film',
        source: 'tmdb-collection',
        sourceId: 10, // Star Wars Collection
    },
    {
        id: 'harry-potter',
        title: 'tournamentCategories.harry-potter.title',
        subtitle: 'tournamentCategories.harry-potter.subtitle',
        group: 'film',
        source: 'tmdb-collection',
        sourceId: 1241, // Harry Potter Collection
    },
    {
        id: 'horror',
        title: 'tournamentCategories.horror.title',
        subtitle: 'tournamentCategories.horror.subtitle',
        group: 'film',
        source: 'tmdb-genre',
        sourceId: 27, // Horror genre
    },
    {
        id: 'action',
        title: 'tournamentCategories.action.title',
        subtitle: 'tournamentCategories.action.subtitle',
        group: 'film',
        source: 'tmdb-genre',
        sourceId: 28, // Action genre
    },
    {
        id: 'sci-fi',
        title: 'tournamentCategories.sci-fi.title',
        subtitle: 'tournamentCategories.sci-fi.subtitle',
        group: 'film',
        source: 'tmdb-genre',
        sourceId: 878, // Science Fiction genre
    },

    // ── Oyun kategorileri (RAWG, bkz. rawgService.ts) ──────────────────────
    // Tüm zamanların en iyisi: 64'lük özel bracket, liste rawgService.ts > CURATED_GAMES['all-time']
    {
        id: 'game-all-time',
        title: 'tournamentCategories.game-all-time.title',
        subtitle: 'tournamentCategories.game-all-time.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'all-time',
        bracketSize: 64,
    },
    {
        id: 'game-mmorpg',
        title: 'tournamentCategories.game-mmorpg.title',
        subtitle: 'tournamentCategories.game-mmorpg.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'mmorpg',
    },
    {
        id: 'game-shooter',
        title: 'tournamentCategories.game-shooter.title',
        subtitle: 'tournamentCategories.game-shooter.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'shooter',
    },
    {
        id: 'game-battle-royale',
        title: 'tournamentCategories.game-battle-royale.title',
        subtitle: 'tournamentCategories.game-battle-royale.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'battle-royale',
    },
    {
        id: 'game-racing',
        title: 'tournamentCategories.game-racing.title',
        subtitle: 'tournamentCategories.game-racing.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'racing',
    },
    {
        id: 'game-strategy',
        title: 'tournamentCategories.game-strategy.title',
        subtitle: 'tournamentCategories.game-strategy.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'strategy',
    },
    {
        id: 'game-fighting',
        title: 'tournamentCategories.game-fighting.title',
        subtitle: 'tournamentCategories.game-fighting.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'fighting',
    },
    {
        id: 'game-action-rpg',
        title: 'tournamentCategories.game-action-rpg.title',
        subtitle: 'tournamentCategories.game-action-rpg.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'action-rpg',
    },
    {
        id: 'game-sandbox',
        title: 'tournamentCategories.game-sandbox.title',
        subtitle: 'tournamentCategories.game-sandbox.subtitle',
        group: 'oyun',
        source: 'freetogame-genre',
        genreKey: 'sandbox',
    },
];