import morningStudioImg from '../assets/images/vision_morning_studio_1798306305472.jpg';
import coastalTrailImg from '../assets/images/vision_coastal_trail_1798306304089.jpg';
import kyotoGardenImg from '../assets/images/vision_kyoto_garden_1798306304349.jpg';
import sharedTableImg from '../assets/images/vision_shared_table_1798306305357.jpg';
import type { VisionBoard, VisionCategory } from '../types';

export const VISION_CATEGORIES: VisionCategory[] = [
  'Health',
  'Career',
  'Travel',
  'Home',
  'Growth',
  'Mindset',
  'Relationships',
];

export const VISION_QUARTERS = [
  'Q1 2027',
  'Q2 2027',
  'Q3 2027',
  'Q4 2027',
  'All 2027',
];

export const MOOD_PALETTES: Array<{ name: string; colors: string[] }> = [
  {
    name: 'Morning Moss',
    colors: ['#2F4F3E', '#7A8F7B', '#D9D4C7', '#F4F1EA'],
  },
  {
    name: 'Coastal Slate',
    colors: ['#2C4251', '#6E8898', '#C6D2D9', '#EEF2F4'],
  },
  {
    name: 'Warm Linen',
    colors: ['#5A4A3A', '#A8947C', '#DDD2C2', '#F7F3EC'],
  },
  {
    name: 'Quiet Dusk',
    colors: ['#33313B', '#6D6875', '#C8C2CC', '#F2EFF4'],
  },
];

export function createDefault2027VisionBoard(): VisionBoard {
  const now = new Date().toISOString();
  return {
    id: 'vision-2027-starter',
    year: 2027,
    title: '2027 Living Intention',
    wordOfTheYear: 'Grounded',
    intention:
      'Build days with room to think, move slowly toward work that lasts, and gather more often around honest tables.',
    palette: ['#2F4F3E', '#7A8F7B', '#D9D4C7', '#F4F1EA'],
    createdAt: now,
    updatedAt: now,
    cards: [
      {
        id: 'card-2027-kyoto',
        type: 'image',
        category: 'Travel',
        title: 'Two unhurried weeks of quiet travel',
        body: 'Trade packed itineraries for morning walks, tea rooms, and sketching in cedar courtyards.',
        imageUrl: kyotoGardenImg,
        targetQuarter: 'Q4 2027',
        featured: true,
        tone: 'sage',
        createdAt: now,
      },
      {
        id: 'card-2027-affirmation',
        type: 'affirmation',
        category: 'Mindset',
        title: 'Pace over urgency',
        body: 'What I build at a steady rhythm lasts longer than anything I force in a rush.',
        targetQuarter: 'All 2027',
        tone: 'sand',
        createdAt: now,
      },
      {
        id: 'card-2027-studio',
        type: 'image',
        category: 'Career',
        title: 'Protected morning deep-work hours',
        body: 'Open the notebook before the inbox. Two focused hours at dawn change the tone of the entire week.',
        imageUrl: morningStudioImg,
        targetQuarter: 'Q1 2027',
        tone: 'neutral',
        createdAt: now,
      },
      {
        id: 'card-2027-goal-craft',
        type: 'goal',
        category: 'Career',
        title: 'Ship one meaningful personal project',
        body: 'Go from scattered notes to a finished body of work I am proud to share publicly.',
        targetQuarter: 'Q3 2027',
        tone: 'neutral',
        milestones: [
          { id: 'm-craft-1', label: 'Outline scope and finish first draft', done: false },
          { id: 'm-craft-2', label: 'Share work-in-progress with 3 trusted peers', done: false },
          { id: 'm-craft-3', label: 'Publish and celebrate completion', done: false },
        ],
        createdAt: now,
      },
      {
        id: 'card-2027-coast',
        type: 'image',
        category: 'Health',
        title: 'Strength built outdoors',
        body: 'Long coastal walks, steady breathwork, and early light before screens.',
        imageUrl: coastalTrailImg,
        targetQuarter: 'Q2 2027',
        tone: 'slate',
        createdAt: now,
      },
      {
        id: 'card-2027-goal-health',
        type: 'goal',
        category: 'Health',
        title: 'Complete a 10 km trail run comfortably',
        body: 'Train three mornings a week without chasing pace—focus on consistency and joyful recovery.',
        targetQuarter: 'Q2 2027',
        tone: 'sage',
        milestones: [
          { id: 'm-health-1', label: 'Establish 3x/week morning movement habit', done: true },
          { id: 'm-health-2', label: 'Run a relaxed 5 km trail loop', done: false },
          { id: 'm-health-3', label: 'Finish the full 10 km route', done: false },
        ],
        createdAt: now,
      },
      {
        id: 'card-2027-table',
        type: 'image',
        category: 'Relationships',
        title: 'Slow Sunday dinners at home',
        body: 'Phones in another room, fresh bread on the table, and unhurried conversation with friends.',
        imageUrl: sharedTableImg,
        targetQuarter: 'All 2027',
        tone: 'sand',
        createdAt: now,
      },
      {
        id: 'card-2027-ritual',
        type: 'ritual',
        category: 'Growth',
        title: 'Weekly Sunday Reset',
        body: 'Every Sunday evening: review journal notes, check one vision milestone, clear the desk, and set three gentle priorities for Monday.',
        targetQuarter: 'All 2027',
        tone: 'neutral',
        createdAt: now,
      },
    ],
  };
}
