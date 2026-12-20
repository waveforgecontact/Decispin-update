// TheMealDB API - tamamen ücretsiz, key yok
const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

export type MealCategory = {
    id: string;
    name: string;
    thumbnail: string;
    description: string;
};

export type Meal = {
    id: string;
    name: string;
    thumbnail: string;
    category: string;
    area: string;
};

// Tüm yemek kategorilerini getir (Beef, Chicken, Dessert, Pasta...)
export async function fetchMealCategories(): Promise<MealCategory[]> {
    try {
        const res = await fetch(`${BASE_URL}/categories.php`);
        const data = await res.json();

        return (data.categories ?? []).map((c: any) => ({
            id: c.idCategory,
            name: c.strCategory,
            thumbnail: c.strCategoryThumb,
            description: c.strCategoryDescription
                ? c.strCategoryDescription.slice(0, 100) + '...'
                : '',
        }));
    } catch (error) {
        console.error('MealDB fetchCategories error:', error);
        return [];
    }
}

// Mutfağa göre yemekler (Turkish, Italian, Japanese...)
export async function fetchMealsByArea(area: string): Promise<Meal[]> {
    try {
        const res = await fetch(`${BASE_URL}/filter.php?a=${encodeURIComponent(area)}`);
        const data = await res.json();

        return (data.meals ?? []).map((m: any) => ({
            id: m.idMeal,
            name: m.strMeal,
            thumbnail: m.strMealThumb,
            category: '',
            area,
        }));
    } catch (error) {
        console.error('MealDB fetchByArea error:', error);
        return [];
    }
}

// Kategoriye göre yemekler (Beef, Chicken, Pasta...)
export async function fetchMealsByCategory(category: string): Promise<Meal[]> {
    try {
        const res = await fetch(`${BASE_URL}/filter.php?c=${encodeURIComponent(category)}`);
        const data = await res.json();

        return (data.meals ?? []).map((m: any) => ({
            id: m.idMeal,
            name: m.strMeal,
            thumbnail: m.strMealThumb,
            category,
            area: '',
        }));
    } catch (error) {
        console.error('MealDB fetchByCategory error:', error);
        return [];
    }
}

// Mutfak bölgeleri (area listesi)
export const MEAL_AREAS = [
    'American',
    'British',
    'Canadian',
    'Chinese',
    'Croatian',
    'Dutch',
    'Egyptian',
    'French',
    'Greek',
    'Indian',
    'Irish',
    'Italian',
    'Jamaican',
    'Japanese',
    'Kenyan',
    'Malaysian',
    'Mexican',
    'Moroccan',
    'Polish',
    'Portuguese',
    'Russian',
    'Spanish',
    'Thai',
    'Tunisian',
    'Turkish',
    'Vietnamese',
] as const;

export type MealArea = (typeof MEAL_AREAS)[number];

// ══════════════════════════════════════════════════════════════════
// İSİM BAZLI ARAMA — Kendi belirlediğimiz, kesin o mutfağa ait yemek
// isimlerini tek tek TheMealDB'de arayıp gerçek fotoğrafını çeker.
//
// NEDEN: /filter.php?a=Area (fetchMealsByArea) TheMealDB'nin kendi
// etiketlemesine bağlı — bu etiketleme bazı mutfaklarda (özellikle
// Turkish, French, Indian gibi İngiliz mutfağı dışındakilerde) hem
// az veri içeriyor hem de bazen yanlış/alakasız yemekler o mutfağa
// etiketlenmiş oluyor. İsim bazlı arama ile HANGİ yemeğin o mutfağa
// ait olduğuna biz karar veriyoruz (bkz. cuisineDishNames.ts),
// TheMealDB sadece gerçek fotoğrafı sağlıyor. Böylece hem alaka
// garanti altına alınıyor hem de her mutfak için istediğimiz kadar
// (örn. 32) aday isim listeleyip bracket boyutunu büyütebiliyoruz.
// ══════════════════════════════════════════════════════════════════

export async function searchMealByName(name: string): Promise<Meal | null> {
    try {
        const res = await fetch(`${BASE_URL}/search.php?s=${encodeURIComponent(name)}`);

        // TheMealDB rate limit'e takıldığında veya geçici bir hata sayfası
        // döndürdüğünde cevap JSON değil HTML olabiliyor ("Unexpected character: ="
        // hatasının sebebi budur). Önce ham metni alıp güvenli şekilde parse ediyoruz.
        const raw = await res.text();

        let data: any;
        try {
            data = JSON.parse(raw);
        } catch {
            // JSON değilse (HTML hata sayfası vs.) sessizce vazgeç, bu ismi atla
            return null;
        }

        const first = (data.meals ?? [])[0];
        if (!first) return null;

        return {
            id: first.idMeal,
            name: first.strMeal,
            thumbnail: first.strMealThumb,
            category: first.strCategory ?? '',
            area: first.strArea ?? '',
        };
    } catch (error) {
        console.error('MealDB searchByName error:', name, error);
        return null;
    }
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Birden fazla ismi TEK TEK (paralel değil) arar — TheMealDB'nin ücretsiz API'si
// aynı anda çok sayıda istek gelince rate limit uygulayıp HTML hata sayfası
// döndürüyor (bu da JSON parse hatasına yol açıyordu). İstekler arasına küçük
// bir gecikme (150ms) koyarak bunu önlüyoruz. Bulunamayanları (veya fotoğrafsız
// olanları) eler.
export async function fetchCuratedMeals(names: string[]): Promise<Meal[]> {
    const results: Meal[] = [];

    for (const name of names) {
        const meal = await searchMealByName(name);
        if (meal && meal.thumbnail) {
            results.push(meal);
        }
        await delay(150);
    }

    return results;
}