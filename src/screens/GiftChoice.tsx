import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TEXT } from '../config';
import { fmtCountdown } from '../lib/lock';
import { getGift, saveGift, type Gift } from '../lib/storage';
import type { Vault } from '../lib/vault';
import Certificate from './Certificate';

export const GIFTS: { id: Gift; name: string; note: string }[] = [
  { id: 'zy', name: 'Золотое яблоко', note: 'подарочный сертификат' },
  { id: 'tg', name: 'Telegram Premium', note: 'подписка' },
  { id: 'gpt', name: 'ChatGPT Plus', note: 'подписка' },
];

export const tgLink = (user: string, gift: Gift) =>
  `https://t.me/${user.replace(/^@/, '')}?text=${encodeURIComponent(`Выбираю ${GIFTS.find((g) => g.id === gift)!.name} 🎁`)}`;

/**
 * Финал: до открытия — три закрытых подарка и таймер (что внутри, не видно).
 * После — выбор из трёх; «Золотое яблоко» показывает карту, подписки — кнопку написать автору.
 * Не выбрала ничего — подарком остаётся сертификат.
 */
export default function GiftChoice({ vault, unlocked, msLeft, test }: { vault: Vault; unlocked: boolean; msLeft: number; test: boolean }) {
  const [gift, setGift] = useState<Gift | null>(() => getGift());
  const pick = (g: Gift | null) => { setGift(g); saveGift(g); };

  if (!unlocked) {
    return (
      <div className="gift-wrap">
        {test && <span className="test-badge">{TEXT.test}</span>}
        <p className="gift-title">{TEXT.giftLocked}</p>
        <div className="gift-list">
          {[0, 1, 2].map((i) => (
            <div key={i} className="gift-tile mystery" aria-label="закрытый подарок">
              <span className="gift-q">?</span>
              <Lock />
            </div>
          ))}
        </div>
        <div className="cert-until"><span>до открытия</span><div className="cert-countdown">{fmtCountdown(msLeft)}</div></div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!gift ? (
        <motion.div key="pick" className="gift-wrap" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
          {test && <span className="test-badge">{TEXT.test}</span>}
          <p className="gift-title">{TEXT.giftPick}</p>
          <div className="gift-list">
            {GIFTS.map((g) => (
              <button key={g.id} className={`gift-tile ${g.id}`} onClick={() => pick(g.id)}>
                <Icon id={g.id} />
                <span className="gift-text"><span className="gift-name">{g.name}</span><span className="gift-note">{g.note}</span></span>
              </button>
            ))}
          </div>
          <p className="gift-default">{TEXT.giftDefault}</p>
        </motion.div>
      ) : (
        <motion.div key={gift} className="gift-wrap" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
          {gift === 'zy' ? (
            <Certificate cert={vault.certificate} unlocked msLeft={0} test={test} />
          ) : (
            <Chosen gift={gift} telegram={vault.telegram} test={test} />
          )}
          <button className="gift-other" onClick={() => pick(null)}>{TEXT.giftOther}</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Chosen({ gift, telegram, test }: { gift: Exclude<Gift, 'zy'>; telegram?: string; test: boolean }) {
  const g = GIFTS.find((x) => x.id === gift)!;
  return (
    <>
      {test && <span className="test-badge">{TEXT.test}</span>}
      <div className={`gift-card ${gift}`}>
        <Icon id={gift} size={64} />
        <div className="gift-card-name">{g.name}</div>
      </div>
      {telegram ? (
        <>
          <p className="gift-default">{TEXT.giftChosen}</p>
          <a className="btn gold gift-tell" href={tgLink(telegram, gift)} target="_blank" rel="noopener noreferrer">{TEXT.giftTell}</a>
        </>
      ) : (
        <p className="gift-default">{TEXT.giftTellNoLink}</p>
      )}
    </>
  );
}

function Lock() {
  return (
    <svg className="gift-lock" viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" />
    </svg>
  );
}

function Icon({ id, size = 40 }: { id: Gift; size?: number }) {
  if (id === 'zy') {
    return (
      <svg className="gift-icon" width={size} height={size} viewBox="0 0 100 108" aria-hidden>
        <defs>
          <linearGradient id="giftGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff1c2" /><stop offset=".35" stopColor="#e9c36a" /><stop offset=".7" stopColor="#b8862e" /><stop offset="1" stopColor="#f3d68c" />
          </linearGradient>
        </defs>
        <path fill="url(#giftGold)" d="M50 30c-6-5-14-8-22-7C12 25 3 39 5 56c2 22 16 46 32 48 6 1 9-2 13-2s7 3 13 2c16-2 30-26 32-48 2-17-7-31-23-33-8-1-16 2-22 7z" />
        <path fill="url(#giftGold)" d="M51 28c0-10 4-19 13-25 2 9-2 20-13 25z" />
      </svg>
    );
  }
  if (id === 'tg') {
    return (
      <svg className="gift-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <defs>
          <linearGradient id="giftStar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6b8cff" /><stop offset=".5" stopColor="#a35cff" /><stop offset="1" stopColor="#ff6fb1" />
          </linearGradient>
        </defs>
        <path fill="url(#giftStar)" d="M12 1.8l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 16.9l-6 3.3 1.3-6.7-5-4.7 6.8-.8z" />
      </svg>
    );
  }
  // шестилепестковый узел — простой знак без фирменного логотипа
  return (
    <svg className="gift-icon" width={size} height={size} viewBox="-12 -12 24 24" aria-hidden>
      <g fill="none" stroke="#e9fff6" strokeWidth="1.6">
        {[0, 60, 120].map((a) => <ellipse key={a} rx="9" ry="4" transform={`rotate(${a})`} />)}
      </g>
    </svg>
  );
}
