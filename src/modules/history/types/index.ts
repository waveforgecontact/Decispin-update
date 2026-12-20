import type { WheelSourceType } from '@/modules/wheel/types';

export type HistoryItem = {
    id: string;
    wheelTitle: string;
    selectedLabel: string;
    options: string[];
    createdAt: number;
    sourceType: WheelSourceType;
    sourceLabel?: string;
};