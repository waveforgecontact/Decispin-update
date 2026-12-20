export type PresetOption = {
  label: string;
};

export type PresetSubcategory = {
  id: string;
  title: string;
  description: string;
  options: PresetOption[];
};

export type PresetCategory = {
  id: string;
  title: string;
  description: string;
  subcategories: PresetSubcategory[];
};

export const presetCategories: PresetCategory[] = [
  {
    id: 'movies',
    title: 'Movies',
    description: 'Pick a movie mood, then spin a ready-made wheel.',
    subcategories: [
      {
        id: 'scifi',
        title: 'Sci-Fi',
        description: 'Space, future, mind-bending stories.',
        options: [
          { label: 'Interstellar' },
          { label: 'Inception' },
          { label: 'The Matrix' },
          { label: 'Dune' },
          { label: 'Blade Runner 2049' },
        ],
      },
      {
        id: 'comedy',
        title: 'Comedy',
        description: 'Fun and easy picks for a relaxed watch.',
        options: [
          { label: 'Superbad' },
          { label: 'The Hangover' },
          { label: 'Step Brothers' },
          { label: 'Free Guy' },
          { label: 'Game Night' },
        ],
      },
      {
        id: 'action',
        title: 'Action',
        description: 'Fast, intense, high-energy movie picks.',
        options: [
          { label: 'John Wick' },
          { label: 'Mad Max: Fury Road' },
          { label: 'The Dark Knight' },
          { label: 'Gladiator' },
          { label: 'Mission: Impossible' },
        ],
      },
    ],
  },
  {
    id: 'food',
    title: 'Food',
    description: 'Choose a food type and let the wheel decide.',
    subcategories: [
      {
        id: 'fastfood',
        title: 'Fast Food',
        description: 'Quick and satisfying comfort picks.',
        options: [
          { label: 'Burger' },
          { label: 'Pizza' },
          { label: 'Doner' },
          { label: 'Fried Chicken' },
          { label: 'Wrap' },
        ],
      },
      {
        id: 'healthy',
        title: 'Healthy',
        description: 'Lighter and cleaner meal options.',
        options: [
          { label: 'Salad' },
          { label: 'Soup' },
          { label: 'Grilled Chicken' },
          { label: 'Fish' },
          { label: 'Vegetable Bowl' },
        ],
      },
      {
        id: 'dessert',
        title: 'Dessert',
        description: 'Sweet options when you want a treat.',
        options: [
          { label: 'Baklava' },
          { label: 'Cheesecake' },
          { label: 'Ice Cream' },
          { label: 'Waffle' },
          { label: 'Brownie' },
        ],
      },
    ],
  },
  {
    id: 'games',
    title: 'Games',
    description: 'Pick a gaming mood and spin.',
    subcategories: [
      {
        id: 'party',
        title: 'Party Games',
        description: 'Fun with friends, simple and chaotic.',
        options: [
          { label: 'Mario Kart' },
          { label: 'Overcooked' },
          { label: 'Fall Guys' },
          { label: 'Among Us' },
          { label: 'Jackbox' },
        ],
      },
      {
        id: 'competitive',
        title: 'Competitive',
        description: 'High focus and skill-based picks.',
        options: [
          { label: 'Valorant' },
          { label: 'CS2' },
          { label: 'Rocket League' },
          { label: 'EA FC' },
          { label: 'Tekken' },
        ],
      },
      {
        id: 'story',
        title: 'Story Games',
        description: 'Narrative-heavy immersive experiences.',
        options: [
          { label: 'The Last of Us' },
          { label: 'Detroit: Become Human' },
          { label: 'Life is Strange' },
          { label: 'Firewatch' },
          { label: 'God of War' },
        ],
      },
    ],
  },
  {
    id: 'activities',
    title: 'Activities',
    description: 'Find something to do based on your mood.',
    subcategories: [
      {
        id: 'outdoor',
        title: 'Outdoor',
        description: 'Move, explore, or go outside.',
        options: [
          { label: 'Go for a walk' },
          { label: 'Ride a bike' },
          { label: 'Visit a cafe' },
          { label: 'Take photos outside' },
          { label: 'Play basketball' },
        ],
      },
      {
        id: 'indoor',
        title: 'Indoor',
        description: 'Stay in and still do something useful or fun.',
        options: [
          { label: 'Watch a movie' },
          { label: 'Read a book' },
          { label: 'Play a game' },
          { label: 'Clean your room' },
          { label: 'Listen to music' },
        ],
      },
      {
        id: 'productive',
        title: 'Productive',
        description: 'Push yourself toward progress.',
        options: [
          { label: 'Study for 30 minutes' },
          { label: 'Exercise' },
          { label: 'Plan the week' },
          { label: 'Work on a project' },
          { label: 'Organize notes' },
        ],
      },
    ],
  },
];