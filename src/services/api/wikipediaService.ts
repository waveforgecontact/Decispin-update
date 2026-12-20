// Wikipedia REST API — key gerektirmez, ücretsiz.
// Görseller genellikle Wikimedia Commons'tan geldiği için çoğunlukla telifsiz
// (CC BY-SA / kamu malı) — ama %100 garanti değildir, ticari kullanım öncesi
// büyük/öne çıkan görseller için lisans kontrolü önerilir.
//
// Kullanım: dish ismini biz seçiyoruz (bkz. cuisineDishNames.ts), Wikipedia
// sadece o makalenin öne çıkan görselini (varsa) sağlıyor. Makale yoksa veya
// görsel yoksa null döner, o yemek turnuvadan otomatik elenir.

const BASE_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const SEARCH_URL = 'https://en.wikipedia.org/w/rest.php/v1/search/page';

const REQUEST_HEADERS = {
    // Wikipedia'nın API kullanım politikası tanımlayıcı bir User-Agent ister;
    // bu olmadan bazı istekler 403 ile reddedilebiliyor.
    'User-Agent': 'DeciSpinApp/1.0 (tournament feature; contact: app-owner@example.com)',
    Accept: 'application/json',
};

export type WikipediaThumbnail = {
    title: string;
    imageUrl: string;
};

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// 429 (rate limit) geldiğinde kısa bir bekleyip bir kez daha dener.
// Diğer hatalarda (404, 403 vb.) tekrar denemeden direkt null döner.
async function fetchWithRetry(url: string, retries = 2): Promise<Response | null> {
    for (let attempt = 0; attempt <= retries; attempt++) {
        const res = await fetch(url, { headers: REQUEST_HEADERS });

        if (res.status === 429) {
            if (attempt < retries) {
                await delay(500 * (attempt + 1)); // 500ms, sonra 1000ms
                continue;
            }
            return res; // son denemede de 429 geldiyse çağıran taraf ele alsın
        }

        return res;
    }
    return null;
}

// İsim tam başlıkla birebir eşleşmeyebilir (örn. "Turkish Manti" ≠ gerçek başlık
// "Mantı" veya "Manti (food)"). Önce arama yapıp en alakalı makalenin GERÇEK
// başlığını buluyoruz, sonra o başlığın özetini/görselini çekiyoruz.
async function resolveWikipediaTitle(query: string): Promise<string | null> {
    try {
        const url = `${SEARCH_URL}?q=${encodeURIComponent(query)}&limit=1`;
        const res = await fetchWithRetry(url);
        if (!res || !res.ok) return null;

        const raw = await res.text();
        let data: any;
        try {
            data = JSON.parse(raw);
        } catch {
            return null;
        }

        const first = (data.pages ?? [])[0];
        return first?.title ?? null;
    } catch (error) {
        console.error('Wikipedia search error:', query, error);
        return null;
    }
}

export async function fetchWikipediaThumbnail(query: string): Promise<WikipediaThumbnail | null> {
    try {
        const resolvedTitle = await resolveWikipediaTitle(query);
        if (!resolvedTitle) return null;

        const res = await fetchWithRetry(`${BASE_URL}/${encodeURIComponent(resolvedTitle)}`);

        if (!res || !res.ok) {
            console.error('Wikipedia HTTP error:', query, '→', resolvedTitle, res?.status);
            return null;
        }

        const raw = await res.text();

        let data: any;
        try {
            data = JSON.parse(raw);
        } catch {
            return null;
        }

        const imageUrl: string | undefined = data?.thumbnail?.source ?? data?.originalimage?.source;
        if (!imageUrl) return null;

        return {
            title: data?.title ?? resolvedTitle,
            imageUrl,
        };
    } catch (error) {
        console.error('Wikipedia fetchThumbnail error:', query, error);
        return null;
    }
}

// Gruplar halinde paralel arar: her grup (örn. 5 isim) aynı anda gönderilir,
// gruplar arasında kısa bir bekleme olur. 429 alan tekil istekler kendi
// içinde otomatik tekrar dener (bkz. fetchWithRetry).
export async function fetchWikipediaThumbnails(
    titles: string[],
    batchSize = 5
): Promise<WikipediaThumbnail[]> {
    const results: WikipediaThumbnail[] = [];

    for (let i = 0; i < titles.length; i += batchSize) {
        const batch = titles.slice(i, i + batchSize);
        const batchResults = await Promise.all(batch.map((t) => fetchWikipediaThumbnail(t)));
        results.push(...batchResults.filter((r): r is WikipediaThumbnail => !!r));

        if (i + batchSize < titles.length) {
            await delay(200); // gruplar arası nefes payı biraz artırıldı
        }
    }

    return results;
}