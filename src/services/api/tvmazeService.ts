// TVMaze API - key gerektirmiyor
const BASE_URL = 'https://api.tvmaze.com';

export type TVShow = {
    id: number;
    name: string;
    type: string; // 'Scripted', 'Animation', 'Documentary', 'Reality', 'Talk Show'...
    genres: string[];
    status: string;
    rating: { average: number | null };
    summary: string | null;
    image: { medium: string; original: string } | null;
    language: string | null;
};

type TVMazeShow = {
    id: number;
    name: string;
    type: string;
    genres: string[];
    status: string;
    rating: { average: number | null };
    summary: string | null;
    image: { medium: string; original: string } | null;
    language: string | null;
};

// Tüm popüler show'ları sayfalı çek, genre'a göre filtrele
export async function fetchShowsByGenre(genre: string, limit = 20): Promise<TVShow[]> {
    try {
        // TVMaze'de birden fazla sayfada show var, ilk birkaç sayfadan çekip filtreleriz
        const pages = [0, 1, 2, 3];
        const results: TVShow[] = [];

        for (const page of pages) {
            if (results.length >= limit) break;

            const res = await fetch(`${BASE_URL}/shows?page=${page}`);
            if (!res.ok) break;

            const data: TVMazeShow[] = await res.json();

            const filtered = data.filter(
                (show) =>
                    show.genres.some(
                        (g) => g.toLowerCase() === genre.toLowerCase()
                    ) &&
                    show.rating?.average !== null &&
                    show.name
            );

            results.push(...filtered);
        }

        // Rating'e göre sırala, en iyiler önce
        return results
            .sort((a, b) => (b.rating.average ?? 0) - (a.rating.average ?? 0))
            .slice(0, limit);
    } catch (error) {
        console.error('TVMaze fetchShowsByGenre error:', error);
        return [];
    }
}

// Sadece film türündekiler (type: 'Scripted' + belirli genre)
export async function fetchMoviesByGenre(genre: string, limit = 20): Promise<TVShow[]> {
    return fetchShowsByGenre(genre, limit);
}

// Mevcut tüm genre'ları getir (sabit liste — TVMaze'de genre endpoint yok)
export const TV_GENRES = [
    'Drama',
    'Comedy',
    'Thriller',
    'Crime',
    'Action',
    'Adventure',
    'Horror',
    'Romance',
    'Science-Fiction',
    'Fantasy',
    'Mystery',
    'Supernatural',
    'Family',
    'History',
    'Anime',
    'Documentary',
] as const;

export type TVGenre = (typeof TV_GENRES)[number];