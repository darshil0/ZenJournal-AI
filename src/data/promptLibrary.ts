import type { PromptLibraryItem, PromptTheme } from '../types';

export const PROMPT_THEMES: PromptTheme[] = [
  'Gratitude',
  'Clarity',
  'Growth',
  'Stress Relief',
  'Relationships',
  'Creativity',
  'Evening',
  '2027 Vision',
];

export const PROMPT_LIBRARY: PromptLibraryItem[] = [
  // Gratitude
  { id: 'pl-grat-1', theme: 'Gratitude', title: 'Ordinary comfort', prompt: 'Name three ordinary details around you right now that bring quiet comfort.', suggestedMood: 'Grateful', tags: ['gratitude', 'mindfulness'] },
  { id: 'pl-grat-2', theme: 'Gratitude', title: 'Unnoticed kindness', prompt: 'Who helped make your week slightly lighter without even realizing it?', suggestedMood: 'Grateful', tags: ['gratitude', 'relationships'] },
  { id: 'pl-grat-3', theme: 'Gratitude', title: 'Small win', prompt: 'Write about a small win from the past seven days that you moved past too quickly.', suggestedMood: 'Happy', tags: ['gratitude', 'wins'] },
  { id: 'pl-grat-4', theme: 'Gratitude', title: 'Body appreciation', prompt: 'What is one thing your body allowed you to enjoy or accomplish today?', suggestedMood: 'Calm', tags: ['gratitude', 'health'] },

  // Clarity
  { id: 'pl-clar-1', theme: 'Clarity', title: 'Loudest thought', prompt: 'What single thought has been occupying the most space in your mind today, and what does it need?', suggestedMood: 'Calm', tags: ['clarity', 'reflection'] },
  { id: 'pl-clar-2', theme: 'Clarity', title: 'What truly matters', prompt: 'If you could only protect two hours of focus tomorrow, what deserves that time?', suggestedMood: 'Calm', tags: ['clarity', 'focus'] },
  { id: 'pl-clar-3', theme: 'Clarity', title: 'Facts vs. stories', prompt: 'Describe a current tension using only observable facts, then notice the story you added on top.', suggestedMood: 'Calm', tags: ['clarity', 'mindset'] },
  { id: 'pl-clar-4', theme: 'Clarity', title: 'One decision away', prompt: 'What simple decision have you been postponing, and what is the gentlest first step toward it?', suggestedMood: 'Anxious', tags: ['clarity', 'action'] },

  // Growth
  { id: 'pl-grow-1', theme: 'Growth', title: 'Past-self letter', prompt: 'What would surprise your self from twelve months ago about how you handle challenges now?', suggestedMood: 'Happy', tags: ['growth', 'reflection'] },
  { id: 'pl-grow-2', theme: 'Growth', title: 'Productive discomfort', prompt: 'Where did you step slightly outside your comfort zone recently, and what did it teach you?', suggestedMood: 'Happy', tags: ['growth', 'courage'] },
  { id: 'pl-grow-3', theme: 'Growth', title: 'Craft & curiosity', prompt: 'Which skill or interest keeps pulling your attention back whenever you have free time?', suggestedMood: 'Calm', tags: ['growth', 'creativity'] },
  { id: 'pl-grow-4', theme: 'Growth', title: 'Boundary lesson', prompt: 'What boundary felt hardest to hold this month, and how did honoring it change your energy?', suggestedMood: 'Calm', tags: ['growth', 'boundaries'] },

  // Stress Relief
  { id: 'pl-str-1', theme: 'Stress Relief', title: 'Put it down tonight', prompt: 'What are you carrying right now that can safely be set down until tomorrow morning?', suggestedMood: 'Anxious', tags: ['calm', 'letting-go'] },
  { id: 'pl-str-2', theme: 'Stress Relief', title: 'Weather check', prompt: 'If your mood today were a weather pattern, what would it feel like — and how might it pass?', suggestedMood: 'Calm', tags: ['mindfulness', 'calm'] },
  { id: 'pl-str-3', theme: 'Stress Relief', title: 'Five senses reset', prompt: 'Slow down and list what you can see, hear, touch, and smell in this room right now.', suggestedMood: 'Calm', tags: ['grounding', 'calm'] },
  { id: 'pl-str-4', theme: 'Stress Relief', title: 'Permission slip', prompt: 'Write yourself a short permission slip to do less of one exhausting thing this week.', suggestedMood: 'Grateful', tags: ['rest', 'self-care'] },

  // Relationships
  { id: 'pl-rel-1', theme: 'Relationships', title: 'Lingering conversation', prompt: 'Is there a recent conversation still echoing in your mind? What went unsaid?', suggestedMood: 'Calm', tags: ['relationships', 'honesty'] },
  { id: 'pl-rel-2', theme: 'Relationships', title: 'Energy givers', prompt: 'After which interactions do you feel most energized and most like yourself?', suggestedMood: 'Happy', tags: ['relationships', 'friends'] },
  { id: 'pl-rel-3', theme: 'Relationships', title: 'Appreciation note', prompt: 'Write a short thank-you note to someone you care about—whether or not you send it.', suggestedMood: 'Grateful', tags: ['relationships', 'gratitude'] },
  { id: 'pl-rel-4', theme: 'Relationships', title: 'Listening deeper', prompt: 'How can you be more fully present with someone you love this week?', suggestedMood: 'Calm', tags: ['relationships', 'presence'] },

  // Creativity
  { id: 'pl-cre-1', theme: 'Creativity', title: 'Unfinished spark', prompt: 'Describe an idea you keep returning to in quiet moments. What would a tiny weekend version look like?', suggestedMood: 'Happy', tags: ['creativity', 'projects'] },
  { id: 'pl-cre-2', theme: 'Creativity', title: 'Play without outcome', prompt: 'What creative activity would you enjoy even if nobody ever saw the result?', suggestedMood: 'Calm', tags: ['creativity', 'joy'] },
  { id: 'pl-cre-3', theme: 'Creativity', title: 'Recent inspiration', prompt: 'What book, film, song, or conversation stirred something alive in you lately?', suggestedMood: 'Happy', tags: ['creativity', 'inspiration'] },
  { id: 'pl-cre-4', theme: 'Creativity', title: 'Blank studio', prompt: 'If you had one completely unscheduled Saturday to make anything, how would you spend it?', suggestedMood: 'Calm', tags: ['creativity', 'freedom'] },

  // Evening
  { id: 'pl-eve-1', theme: 'Evening', title: 'Evening release', prompt: 'What was the high point of today, what drained your energy, and what are you letting go of before sleep?', suggestedMood: 'Calm', tags: ['evening', 'reflection'] },
  { id: 'pl-eve-2', theme: 'Evening', title: 'Soft ending', prompt: 'Name one way you showed up well today, even if the day felt imperfect.', suggestedMood: 'Grateful', tags: ['evening', 'compassion'] },
  { id: 'pl-eve-3', theme: 'Evening', title: 'Tomorrow’s tone', prompt: 'Choose one word for how you want tomorrow morning to feel and one tiny action that supports it.', suggestedMood: 'Calm', tags: ['evening', 'intention'] },
  { id: 'pl-eve-4', theme: 'Evening', title: 'Quiet moment', prompt: 'Describe the quietest five minutes of your day and what made them restorative.', suggestedMood: 'Calm', tags: ['evening', 'rest'] },

  // 2027 Vision
  { id: 'pl-vis-1', theme: '2027 Vision', title: 'An ordinary Tuesday in 2027', prompt: 'Walk through an ideal, grounded Tuesday in 2027 from morning coffee to winding down at night.', suggestedMood: 'Happy', tags: ['vision', '2027'] },
  { id: 'pl-vis-2', theme: '2027 Vision', title: 'What to leave behind', prompt: 'Which habit, expectation, or rush from 2026 are you ready to leave behind before stepping into 2027?', suggestedMood: 'Calm', tags: ['vision', '2027', 'clarity'] },
  { id: 'pl-vis-3', theme: '2027 Vision', title: 'Word of the year', prompt: 'If 2027 had one guiding word, what would it be—and how does it shape how you say yes and no?', suggestedMood: 'Grateful', tags: ['vision', '2027', 'intention'] },
  { id: 'pl-vis-4', theme: '2027 Vision', title: 'First 90 days', prompt: 'What is one meaningful milestone you want to celebrate by the end of Q1 2027?', suggestedMood: 'Happy', tags: ['vision', '2027', 'goals'] },
];
