// Last.fm API
// Docs: https://www.last.fm/api
// Attribution required: "Powered by Last.fm" in footer/about screen
// Free for commercial use

const API_KEY = 'd200b3315e56be199ec4dadf6e26de15';
const BASE_URL = 'https://ws.audioscrobbler.com/2.0';

// ── Types ────────────────────────────────────────────────────────

export type LastFmGenre = {
    id: number;
    name: string;
};

export type LastFmTrack = {
    name: string;
    artist: string;
    image?: string;
};

// ── Genre list ───────────────────────────────────────────────────
// Last.fm uses "tags" as genres. These are the most popular ones.

export const LASTFM_GENRES: LastFmGenre[] = [
    { id: 1,  name: 'Pop' },
    { id: 2,  name: 'Hip-Hop' },
    { id: 3,  name: 'Rock' },
    { id: 4,  name: 'R&B' },
    { id: 5,  name: 'Electronic' },
    { id: 6,  name: 'Dance' },
    { id: 7,  name: 'Jazz' },
    { id: 8,  name: 'Soul' },
    { id: 9,  name: 'Classical' },
    { id: 10, name: 'Latin' },
    { id: 11, name: 'Reggae' },
    { id: 12, name: 'Country' },
    { id: 13, name: 'Indie' },
    { id: 14, name: 'Metal' },
    { id: 15, name: 'Blues' },
    { id: 16, name: 'Folk' },
    { id: 17, name: 'Alternative' },
    { id: 18, name: 'Punk' },
    { id: 19, name: 'Funk' },
    { id: 20, name: 'House' },
    { id: 21, name: 'Rap' },
    { id: 22, name: 'K-Pop' },
];

export async function fetchLastFmGenres(): Promise<LastFmGenre[]> {
    return LASTFM_GENRES;
}

// ── Core fetch ───────────────────────────────────────────────────

async function lastfmFetch<T>(params: Record<string, string | number>): Promise<T> {
    const url = new URL(BASE_URL);
    url.searchParams.set('api_key', API_KEY);
    url.searchParams.set('format', 'json');

    Object.entries(params).forEach(([k, v]) => {
        url.searchParams.set(k, String(v));
    });

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`Last.fm API error (${res.status})`);
    return res.json();
}

// ── Fetch top tracks by genre (tag) ─────────────────────────────

// iTunes Search API - resim için (Last.fm resimleri hotlink korumalı)
async function fetchItunesArtwork(trackName: string, artistName: string): Promise<string | undefined> {
    try {
        // Önce şarkı adı + sanatçı ile dene
        const q1 = encodeURIComponent(`${trackName} ${artistName}`);
        const res1 = await fetch(`https://itunes.apple.com/search?term=${q1}&media=music&entity=song&limit=3`);
        const data1 = await res1.json();
        const result1 = data1?.results?.[0];
        if (result1?.artworkUrl100) {
            return result1.artworkUrl100.replace('100x100bb', '600x600bb');
        }

        // Bulunamazsa sadece sanatçı adıyla dene
        if (artistName) {
            const q2 = encodeURIComponent(artistName);
            const res2 = await fetch(`https://itunes.apple.com/search?term=${q2}&media=music&entity=musicArtist&limit=1`);
            const data2 = await res2.json();
            const result2 = data2?.results?.[0];
            if (result2?.artworkUrl100) {
                return result2.artworkUrl100.replace('100x100bb', '600x600bb');
            }
        }

        return undefined;
    } catch {
        return undefined;
    }
}

export async function fetchLastFmTracksByGenre(
    genreName: string,
    limit = 50
): Promise<{ name: string; image?: string }[]> {
    if (!genreName) return [];

    try {
        // Last.fm'den şarkı listesini çek
        const data = await lastfmFetch<any>({
            method: 'tag.gettoptracks',
            tag: genreName,
            limit,
        });

        const tracks: any[] = data?.tracks?.track ?? [];
        if (tracks.length === 0) return [];

        // Her track için iTunes'dan paralel resim çek (max 10 paralel)
        const results: { name: string; image?: string }[] = [];
        const batchSize = 10;

        for (let i = 0; i < tracks.length; i += batchSize) {
            const batch = tracks.slice(i, i + batchSize);
            const batchResults = await Promise.all(
                batch.map(async (track: any) => {
                    const artistName = track.artist?.name ?? '';
                    const image = await fetchItunesArtwork(track.name, artistName);
                    return {
                        name: `${track.name} — ${artistName || 'Unknown'}`,
                        image,
                    };
                })
            );
            results.push(...batchResults);
        }

        return results;
    } catch {
        return [];
    }
}

// ── Track detail (for result screen) ────────────────────────────

export type LastFmTrackDetail = {
    name: string;
    artist: string;
    album?: string;
    image?: string;
    listeners?: string;
    playcount?: string;
    url?: string;
    tags?: string[];
};

export async function fetchLastFmTrackDetail(
    trackName: string,
    artistName: string
): Promise<LastFmTrackDetail | null> {
    try {
        const data = await lastfmFetch<any>({
            method: 'track.getInfo',
            track: trackName,
            artist: artistName,
            autocorrect: 1,
        });

        const t = data?.track;
        if (!t) return null;

        const images: any[] = t.album?.image ?? [];
        const image =
            images.find((img: any) => img.size === 'extralarge')?.['#text'] ||
            images.find((img: any) => img.size === 'large')?.['#text'] ||
            undefined;

        const tags: string[] = (t.toptags?.tag ?? [])
            .slice(0, 3)
            .map((tag: any) => tag.name)
            .filter(Boolean);

        return {
            name: t.name ?? trackName,
            artist: t.artist?.name ?? artistName,
            album: t.album?.title,
            image: image && image.trim() !== '' ? image : undefined,
            listeners: t.listeners ? Number(t.listeners).toLocaleString() : undefined,
            playcount: t.playcount ? Number(t.playcount).toLocaleString() : undefined,
            url: t.url,
            tags,
        };
    } catch {
        return null;
    }
}