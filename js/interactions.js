export const PLANT_INFO = {
  plant_monstera: { id: 'plant_monstera', name: 'Монстера', emoji: '🌿' },
  plant_blossom: { id: 'plant_blossom', name: 'Цветок', emoji: '🌸' },
  plant_cactus: { id: 'plant_cactus', name: 'Кактус', emoji: '🌵' },
  plant_herbs: { id: 'plant_herbs', name: 'Базилик', emoji: '🌱' },
};

export const MEALS_CATALOG = [
  { id: 'pasta', name: 'Паста', emoji: '🍝' },
  { id: 'pizza', name: 'Пицца', emoji: '🍕' },
  { id: 'sushi', name: 'Роллы', emoji: '🍣' },
  { id: 'pancakes', name: 'Блинчики', emoji: '🥞' },
];

export const BOOKS_CATALOG = [
  { title: '«Маленький принц»', emoji: '🌟' },
  { title: '«Уютные вечера вдвоём»', emoji: '📖' },
  { title: '«Хюгге: секрет счастья»', emoji: '🕯️' },
  { title: '«Гарри Поттер и уют»', emoji: '⚡' },
  { title: '«100 идей для свиданий»', emoji: '💌' },
];

export const COMPLIMENTS = [
  'С тобой каждый день становится теплее и счастливее 💛',
  'Ты — мой самый любимый человек на всей планете 💚🩷',
  'Обожаю просто быть рядом с тобой, даже в тишине ✨',
  'Твоя улыбка моментально поднимает мне настроение 🌸',
  'Я так рад(а), что у нас есть наш собственный уютный мир 🏡',
  'Обнимаю тебя крепко-крепко через экран 🤗❤️',
  'Давай сегодня вечером посмотрим что-нибудь вместе в обнимку 🎬💕',
];

export const REELS_CATALOG = [
  {
    id: 'r1',
    title: 'Котик уснул в коробке 📦🐱',
    subtitle: 'Уютный вечерний рилс • 0:18',
    tag: 'Милота',
    gradient: 'linear-gradient(135deg, #ff758c 0%, #ff7eb3 100%)',
    emoji: '🐱💤',
    prompt: 'Оцените милоту от 1 до 10!',
  },
  {
    id: 'r2',
    title: 'Рецепт идеального какао с маршмеллоу ☕✨',
    subtitle: 'Домашняя кухня • 0:24',
    tag: 'Еда',
    gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
    emoji: '☕🍫',
    prompt: 'Приготовим сегодня вечером?',
  },
  {
    id: 'r3',
    title: 'Ночной Токио под дождь и lo-fi 🌧️🌃',
    subtitle: 'Атмосфера • 0:30',
    tag: 'Вайб',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    emoji: '🌧️🎧',
    prompt: 'Хочется туда слетать вдвоём!',
  },
  {
    id: 'r4',
    title: 'Вопрос вечера: паста, пицца или роллы? 🍝🍕🍣',
    subtitle: 'Выбираем ужин вместе',
    tag: 'Для двоих',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    emoji: '🍝🍕🍣',
    prompt: 'Зайди на кухню и приготовь выбранное блюдо!',
  },
  {
    id: 'r5',
    title: 'Романтический киновечер под пледом 🎬✨',
    subtitle: 'Подборка фильмов на вечер',
    tag: 'Кино',
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    emoji: '🎬🍿💑',
    prompt: 'Нажми «Смотреть в обнимку», чтобы устроиться рядом!',
  },
];

export const REACTIONS = [
  { emoji: '💚', text: 'Люблю!' },
  { emoji: '🩷', text: 'Скучаю!' },
  { emoji: '🤗', text: 'Обнимашки' },
  { emoji: '💑', text: 'В обнимку!' },
  { emoji: '🕯️', text: 'Го ужинать?' },
  { emoji: '🎬', text: 'Го кино?' },
  { emoji: '☕', text: 'По чаю?' },
  { emoji: '😴', text: 'Спать хочу' },
];

export const ACCESSORIES = [
  { id: 'leaf', label: '🌿 Росток' },
  { id: 'flower', label: '🌸 Цветок' },
  { id: 'bow', label: '🎀 Бантик' },
  { id: 'headphones', label: '🎧 Наушники' },
  { id: 'crown', label: '👑 Корона' },
  { id: 'none', label: '✨ Без всего' },
];

export function computeHydration(plant) {
  if (!plant) return 75;
  const elapsedHours = Math.max(0, (Date.now() - (plant.lastWatered || Date.now())) / 3600000);
  return Math.max(5, Math.min(100, Math.round((plant.water ?? 80) - elapsedHours * 4)));
}

export function computeCatHunger(cat) {
  if (!cat) return 75;
  const elapsedHours = Math.max(0, (Date.now() - (cat.lastFed || Date.now())) / 3600000);
  return Math.max(10, Math.min(100, Math.round((cat.hunger ?? 80) - elapsedHours * 5)));
}

export function formatTimeAgo(ts) {
  if (!ts) return 'давно';
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 35) return 'сейчас в квартире';
  if (sec < 60) return `${sec} сек назад`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} мин назад`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} ч назад`;
  return `${Math.floor(hr / 24)} дн назад`;
}

export function createDefaultState(roomCode = 'HOME2') {
  const now = Date.now();
  return {
    roomCode,
    updatedAt: now,
    lighting: 'sunset',
    vinylPlaying: false,
    tvPlaying: false,
    tvMode: 'reels',
    tvReelIndex: 0,
    candleLit: true,
    floorLampOn: true,
    bedLampOn: true,
    mealType: 'pasta',
    mealCustomName: '',
    hasBouquet: true,
    treeLightsOn: true,
    gifts: [
      {
        id: 'gift_welcome',
        from: 'him',
        text: 'Билеты в кино и бесконечные обнимашки 🎬💚🩷',
        opened: false,
        at: now - 45000,
      },
    ],
    loveScore: 35,
    anniversaryDate: '',
    lastCompliment: null,
    sharedLinks: [],
    characters: {
      him: {
        name: 'Он',
        x: -0.2,
        z: -0.5,
        rot: 0.25,
        activity: 'idle',
        holdingPhone: false,
        accessory: 'leaf',
        bubble: '',
        bubbleAt: 0,
        lastSeen: 0,
      },
      her: {
        name: 'Она',
        x: 1.2,
        z: -0.5,
        rot: -0.25,
        activity: 'idle',
        holdingPhone: false,
        accessory: 'flower',
        bubble: '',
        bubbleAt: 0,
        lastSeen: 0,
      },
    },
    plants: {
      plant_monstera: { water: 64, lastWatered: now - 3600000 * 3 },
      plant_blossom: { water: 40, lastWatered: now - 3600000 * 8 },
      plant_cactus: { water: 86, lastWatered: now - 3600000 * 1 },
      plant_herbs: { water: 52, lastWatered: now - 3600000 * 5 },
    },
    cat: {
      name: 'Мурка',
      x: 0.75,
      z: 0.95,
      rot: 0,
      activity: 'idle',
      hunger: 72,
      lastFed: now - 3600000 * 2,
      bubble: '',
      bubbleAt: 0,
    },
    notes: [
      {
        id: 'welcome-1',
        author: 'him',
        text: 'Добро пожаловать в нашу новую большую квартиру 🏡💚🩷',
        createdAt: now - 60000,
      },
      {
        id: 'welcome-2',
        author: 'her',
        text: 'Ужинаем сегодня при свечах на кухне? 🕯️🍝',
        createdAt: now - 30000,
      },
    ],
    feed: [
      { id: 'f0', text: 'Квартира расширена! Появились кухня, ванная, кабинет и романтика ✨', at: now },
    ],
  };
}
