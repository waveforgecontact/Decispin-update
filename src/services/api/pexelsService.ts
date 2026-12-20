// Pexels API — key gerekli ama alması anında, kota saatte 200 istek.
// Lisans: Pexels License — ticari kullanımda bile atıf gerekmez.
// https://www.pexels.com/api/documentation/

const PEXELS_API_KEY = 'fmwUFuiOvp1JEWvjDJumuGjI8t8V2I3vVWwpZLwWQVcA5zN4vgLMJAr0';
const BASE_URL = 'https://api.pexels.com/v1';

export type PexelsPhoto = {
    id: string;
    imageUrl: string;
};

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Bir yemek ismi için en alakalı ilk fotoğrafı arar.
export async function fetchPexelsPhoto(query: string, retriesLeft = 2): Promise<PexelsPhoto | null> {
    try {
        const url = `${BASE_URL}/search?query=${encodeURIComponent(query)}&per_page=1&orientation=portrait`;
        const res = await fetch(url, {
            headers: { Authorization: PEXELS_API_KEY },
        });

        if (res.status === 429) {
            if (retriesLeft <= 0) {
                // Rate limit hâlâ devam ediyor — sonsuza kadar beklemek yerine vazgeç,
                // bu görsel olmadan devam edilsin.
                console.error('Pexels rate limit — retries exhausted:', query);
                return null;
            }
            // Rate limit — kısa bekleyip bir kez daha dene (en fazla 2 kez)
            await delay(600);
            return fetchPexelsPhoto(query, retriesLeft - 1);
        }

        if (!res.ok) {
            console.error('Pexels HTTP error:', query, res.status);
            return null;
        }

        const raw = await res.text();
        let data: any;
        try {
            data = JSON.parse(raw);
        } catch {
            return null;
        }

        const first = (data.photos ?? [])[0];
        if (!first) return null;

        // 'large' ~ 940px genişlik, poster kartları için yeterli kalite
        const imageUrl = first.src?.large ?? first.src?.medium ?? first.src?.original;
        if (!imageUrl) return null;

        return { id: String(first.id), imageUrl };
    } catch (error) {
        console.error('Pexels fetchPhoto error:', query, error);
        return null;
    }
}

// Birden fazla yemek ismini gruplar halinde paralel arar.
export async function fetchPexelsPhotosForDishes(
    dishNames: string[],
    batchSize = 5
): Promise<{ name: string; imageUrl: string }[]> {
    const results: { name: string; imageUrl: string }[] = [];

    for (let i = 0; i < dishNames.length; i += batchSize) {
        const batch = dishNames.slice(i, i + batchSize);
        const batchResults = await Promise.all(
            batch.map(async (name) => {
                const photo = await fetchPexelsPhoto(name);
                return photo ? { name, imageUrl: photo.imageUrl } : null;
            })
        );
        results.push(...batchResults.filter((r): r is { name: string; imageUrl: string } => !!r));

        if (i + batchSize < dishNames.length) {
            await delay(150);
        }
    }

    return results;
}