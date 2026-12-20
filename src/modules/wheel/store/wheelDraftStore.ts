import { create } from 'zustand';
import type {
    WheelDraft,
    WheelOption,
    WheelResult,
    WheelSourceType,
} from '@/modules/wheel/types';

type WheelDraftState = {
    draft: WheelDraft;
    result: WheelResult | null;
    setTitle: (title: string) => void;
    addOption: (label?: string) => void;
    updateOption: (id: string, label: string) => void;
    removeOption: (id: string) => void;
    resetDraft: () => void;
    spinWheel: () => WheelResult | null;
    clearResult: () => void;
    setOptionsFromPreset: (title: string, options: string[]) => void;
    setOptionsFromAI: (title: string, options: string[]) => void;
    loadSavedWheel: (title: string, options: string[]) => void;
    setSpinResult: (selectedOption: WheelOption) => void;
    setSourceMeta: (sourceType: WheelSourceType, sourceLabel?: string) => void;
};

const createOption = (label: string = ''): WheelOption => ({
    id: Math.random().toString(36).slice(2, 11),
    label,
});

const getInitialDraft = (): WheelDraft => ({
    title: '',
    options: [createOption(''), createOption('')],
    sourceType: 'custom',
    sourceLabel: 'Custom Wheel',
});

const mapStringsToOptions = (options: string[]): WheelOption[] =>
    options.map((optionLabel, index) => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        label: optionLabel,
    }));

export const useWheelDraftStore = create<WheelDraftState>((set, get) => ({
    draft: getInitialDraft(),
    result: null,

    setTitle: (title: string) =>
        set((state) => ({
            draft: {
                ...state.draft,
                title,
            },
        })),

    addOption: (label: string = '') =>
        set((state) => ({
            draft: {
                ...state.draft,
                options: [...state.draft.options, createOption(label)],
            },
        })),

    updateOption: (id: string, label: string) =>
        set((state) => ({
            draft: {
                ...state.draft,
                options: state.draft.options.map((option: WheelOption) =>
                    option.id === id ? { ...option, label } : option
                ),
            },
        })),

    removeOption: (id: string) =>
        set((state) => {
            if (state.draft.options.length <= 2) {
                return state;
            }

            return {
                draft: {
                    ...state.draft,
                    options: state.draft.options.filter(
                        (option: WheelOption) => option.id !== id
                    ),
                },
            };
        }),

    resetDraft: () =>
        set({
            draft: getInitialDraft(),
            result: null,
        }),

    spinWheel: () => {
        const { draft } = get();

        const validOptions: WheelOption[] = draft.options.filter(
            (option: WheelOption) => option.label.trim().length > 0
        );

        if (validOptions.length < 2) {
            return null;
        }

        const randomIndex = Math.floor(Math.random() * validOptions.length);
        const selectedOption = validOptions[randomIndex];

        const result: WheelResult = {
            selectedOption,
            title: draft.title.trim() || 'Untitled Wheel',
            createdAt: Date.now(),
        };

        set({ result });

        return result;
    },

    clearResult: () =>
        set({
            result: null,
        }),

    setOptionsFromPreset: (title: string, options: string[]) =>
        set({
            draft: {
                title,
                options: mapStringsToOptions(options),
                sourceType: 'preset',
                sourceLabel: title,
            },
            result: null,
        }),

    setOptionsFromAI: (title: string, options: string[]) =>
        set({
            draft: {
                title,
                options: mapStringsToOptions(options),
                sourceType: 'ai',
                sourceLabel: title,
            },
            result: null,
        }),

    loadSavedWheel: (title: string, options: string[]) =>
        set({
            draft: {
                title,
                options: mapStringsToOptions(options),
                sourceType: 'custom',
                sourceLabel: 'Saved Wheel',
            },
            result: null,
        }),

    setSpinResult: (selectedOption: WheelOption) =>
        set((state) => ({
            result: {
                selectedOption,
                title: state.draft.title.trim() || 'Untitled Wheel',
                createdAt: Date.now(),
            },
        })),

    setSourceMeta: (sourceType: WheelSourceType, sourceLabel?: string) =>
        set((state) => ({
            draft: {
                ...state.draft,
                sourceType,
                sourceLabel,
            },
        })),
}));