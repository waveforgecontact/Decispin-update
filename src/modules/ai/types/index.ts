export type AIRecommendationCategory =
    | 'general'
    | 'food'
    | 'movie'
    | 'activity';

export type AIRecommendationItem = {
    id: string;
    label: string;
    reason: string;
};

export type AIResult = {
    prompt: string;
    category: AIRecommendationCategory;
    title: string;
    suggestions: AIRecommendationItem[];
    createdAt: number;
};