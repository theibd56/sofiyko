export const HINT_DELAY_MS = 2500;
/** 31.12.2026 00:00 по Братску (UTC+8). */
export const UNLOCK_AT_UTC = Date.UTC(2026, 11, 30, 16, 0, 0);
export const CERT_LOCK_ENABLED = import.meta.env.VITE_CERT_LOCK !== 'off';
export const TEST_PARAM = 'yolka';

export const TEXT = {
  entryTitle: 'Тебе посылка из Дананга. Введи трек-номер: это день, который знаем только мы.',
  entryHints: ['Подумай о лете', 'Это июнь', 'Начало июня, когда мы стали парой'],
  entryChecking: 'проверяю трек-номер…',
  entryNetwork: 'Не получилось открыть посылку, проверь интернет',
  entryBadDate: 'Такой даты не бывает',
  entryInsecure: 'Посылка открывается только по защищённой ссылке (https)',
  retry: 'Попробовать ещё раз',
  route: 'ДАНАНГ → БРАТСК',
  stamp: 'Я положил сюда немного тепла, пару воспоминаний и кое-что для тебя. Ставь штамп, и поехали.',
  stampHint: 'зажми и подержи',
  stampPrint: 'DA NANG · 31·XII·2026',
  window: 'Протри окошко. Там мы.',
  windowHint: 'проведи пальцем по стеклу',
  blizzard: 'Упс! Посылочка замёрзла по дороге. Согрей её.',
  blizzardHint: 'согрей её пальцем',
  listen: 'Прослушать',
  next: 'Дальше',
  soundOn: 'включи звук',
  door: 'Посылка у двери',
  doorHint: 'потяни за ленту',
  doorSticker: 'БРАТСК · ДОСТАВЛЕНО',
  forYou: 'А это тебе',
  finale: 'С Новым годом!',
  test: 'тест',
  opened: 'Посылка уже открыта',
  toFinale: 'К письму и подарку',
  giftPick: 'Выбери подарок',
  giftDefault: 'Не выберешь — подарком будет сертификат в «Золотое яблоко»',
  giftLocked: 'Тут три подарка на выбор. Откроются 31 декабря',
  giftOther: 'Выбрать другой подарок',
  giftTell: 'Написать мне в Telegram',
  giftTellNoLink: 'Отличный выбор! Напиши мне, что выбрала',
  giftChosen: 'Отличный выбор! Напиши мне, и подарок твой',
  giftMessage: 'Я выбрала подарок: ',
  restart: 'Пройти заново',
} as const;
