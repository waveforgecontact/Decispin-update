export type TournamentItem = {
    id: string;
    name: string;
    image?: string;
    year?: string;
    rating?: string;
};

// Kategori listesinde üstte gösterilecek filtre grupları.
// Yeni bir veri kaynağı (oyun, müzik, kitap...) eklendikçe buraya yeni grup eklenir.
export type TournamentGroup = 'film' | 'oyun' | 'yemek';

export type TournamentCategory = {
    id: string;
    title: string;
    subtitle: string;
    coverImage?: string; // otomatik çekilir (bkz. categories.ts + index.tsx), elle set edilmez
    group: TournamentGroup;
    // Veri kaynağını belirtir
    // 'freetogame-genre': oyunlar (artık rawgService.ts > CURATED_GAMES'ten gelir)
    // 'manual': elle hazırlanmış liste (bkz. manualData.ts)
    source:
        | 'tmdb-collection'
        | 'tmdb-company'
        | 'tmdb-genre'
        | 'tmdb-top-rated'
        | 'freetogame-genre'
        | 'spoonacular-cuisine'
        | 'manual';
    // 'freetogame-genre' kaynağı için: rawgService.ts'teki CURATED_GAMES anahtarı (örn. 'shooter')
    genreKey?: string;
    // 'manual' kaynağı için: manualData.ts'teki anahtar (örn. 'turkish')
    manualKey?: string;
    sourceId?: number;
    // Turnuva büyüklüğü (2'nin kuvveti olmalı: 16, 32, 64...). Verilmezse 32 kullanılır.
    bracketSize?: number;
};

export type TournamentChampion = {
    item: TournamentItem;
    categoryTitle: string;
    totalRounds: number;
    finishedAt: number;
};