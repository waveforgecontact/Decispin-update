import { create } from 'zustand';
import type { TournamentItem, TournamentChampion } from '@/modules/tournament/types';

type TournamentState = {
    categoryTitle: string;
    pool: TournamentItem[]; // şu anki tur eşleşmeyi bekleyen havuz
    winners: TournamentItem[]; // bu turda kazananlar (sıradaki tura geçecek)
    currentPairIndex: number; // pool içinde şu an gösterilen çiftin başlangıç index'i
    totalRounds: number;
    currentRound: number;
    champion: TournamentChampion | null;

    startTournament: (categoryTitle: string, items: TournamentItem[]) => void;
    pickWinner: (winner: TournamentItem) => void;
    reset: () => void;
};

const roundsFromSize = (size: number): number => Math.log2(size);

export const useTournamentStore = create<TournamentState>((set, get) => ({
    categoryTitle: '',
    pool: [],
    winners: [],
    currentPairIndex: 0,
    totalRounds: 0,
    currentRound: 1,
    champion: null,

    startTournament: (categoryTitle: string, items: TournamentItem[]) => {
        // Fisher-Yates shuffle — her turnuva farklı eşleşmelerle başlasın
        const shuffled = [...items];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        set({
            categoryTitle,
            pool: shuffled,
            winners: [],
            currentPairIndex: 0,
            totalRounds: roundsFromSize(shuffled.length),
            currentRound: 1,
            champion: null,
        });
    },

    pickWinner: (winner: TournamentItem) => {
        const state = get();
        const nextWinners = [...state.winners, winner];
        const nextPairIndex = state.currentPairIndex + 2;

        // Bu turda daha eşleşecek çift var mı?
        if (nextPairIndex < state.pool.length) {
            set({
                winners: nextWinners,
                currentPairIndex: nextPairIndex,
            });
            return;
        }

        // Tur bitti — kazananlar yeni pool oluyor
        if (nextWinners.length === 1) {
            // Şampiyon belli oldu
            set({
                champion: {
                    item: nextWinners[0],
                    categoryTitle: state.categoryTitle,
                    totalRounds: state.totalRounds,
                    finishedAt: Date.now(),
                },
                winners: nextWinners,
            });
            return;
        }

        // Sıradaki tura geç
        set({
            pool: nextWinners,
            winners: [],
            currentPairIndex: 0,
            currentRound: state.currentRound + 1,
        });
    },

    reset: () =>
        set({
            categoryTitle: '',
            pool: [],
            winners: [],
            currentPairIndex: 0,
            totalRounds: 0,
            currentRound: 1,
            champion: null,
        }),
}));

// Ekranın kolayca "şu anki çift" alabilmesi için yardımcı selector
export function useCurrentPair(): [TournamentItem, TournamentItem] | null {
    const pool = useTournamentStore((s) => s.pool);
    const idx = useTournamentStore((s) => s.currentPairIndex);

    if (!pool[idx] || !pool[idx + 1]) return null;
    return [pool[idx], pool[idx + 1]];
}