export type WheelSourceType = 'custom' | 'preset' | 'ai';

export type WheelOption = {
    id: string;
    label: string;
};

export type WheelDraft = {
    title: string;
    options: WheelOption[];
    sourceType: WheelSourceType;
    sourceLabel?: string;
};

export type WheelResult = {
    selectedOption: WheelOption;
    title: string;
    createdAt: number;
};