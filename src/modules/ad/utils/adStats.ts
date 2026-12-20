/**
 * Reklam tanı logları (sadece __DEV__). Satır başı [AdStats], sayaçlı.
 *
 * Olaylar:
 *  REQUESTED : load() çağrıldı (reklam isteği atıldı)
 *  LOADED    : reklam yüklendi
 *  SHOWN     : show() çağrıldı (gösterim denendi)
 *  OPENED    : reklam gerçekten ekranda açıldı (OPENED olayı)
 *  CLOSED    : reklam kapandı
 *  REWARDED  : ödül kazanıldı (sadece rewarded)
 *  ERROR     : yükleme veya gösterim hatası (phase=load|show)
 *
 * Banner / native bu uygulamada kullanılmadığı için "görünür / istendi / yüklendi / render edildi"
 * sayaçları yoktur; ileride eklenirse aynı yardımcı kullanılabilir.
 */
export type AdFormat = 'interstitial' | 'rewarded' | 'appOpen';
export type AdStatEvent = 'REQUESTED' | 'LOADED' | 'SHOWN' | 'OPENED' | 'CLOSED' | 'REWARDED' | 'ERROR';

const EVENTS: AdStatEvent[] = ['REQUESTED', 'LOADED', 'SHOWN', 'OPENED', 'CLOSED', 'REWARDED', 'ERROR'];

const counters: Record<AdFormat, Record<AdStatEvent, number>> = {
    interstitial: { REQUESTED: 0, LOADED: 0, SHOWN: 0, OPENED: 0, CLOSED: 0, REWARDED: 0, ERROR: 0 },
    rewarded: { REQUESTED: 0, LOADED: 0, SHOWN: 0, OPENED: 0, CLOSED: 0, REWARDED: 0, ERROR: 0 },
    appOpen: { REQUESTED: 0, LOADED: 0, SHOWN: 0, OPENED: 0, CLOSED: 0, REWARDED: 0, ERROR: 0 },
};

export function adStat(format: AdFormat, event: AdStatEvent, extra?: string) {
    if (!__DEV__) return;
    const c = counters[format];
    c[event] += 1;
    const totals = EVENTS.filter((e) => e !== 'REWARDED' || format === 'rewarded')
        .map((e) => `${e.toLowerCase()}=${c[e]}`)
        .join(' ');
    console.log(`[AdStats] ${format} ${event} #${c[event]} | ${totals}${extra ? ` | ${extra}` : ''}`);
}