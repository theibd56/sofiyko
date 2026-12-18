import { motion } from 'motion/react';
import { TEXT } from '../config';
import { prefersReducedMotion } from '../scenes/types';

const EASE = [0.25, 0.8, 0.25, 1] as const;

/**
 * Письмо: лист, сложенный втрое, достаётся и раскрывается — верхняя и нижняя трети
 * откидываются на сгибах, остаются следы сгибов. Текст — рукописный, синими чернилами.
 */
export default function Letter({ text, onNext }: { text: string; onNext: () => void }) {
  const r = prefersReducedMotion();
  const d = (s: number) => (r ? 0 : s);
  return (
    <motion.div className="letter-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <motion.div
        className="letter"
        initial={{ y: 120, scale: 0.85, rotate: -3, opacity: 0 }}
        animate={{ y: 0, scale: 1, rotate: -0.8, opacity: 1 }}
        transition={{ duration: d(0.9), ease: EASE }}
      >
        <motion.div
          className="letter-body"
          initial={{ clipPath: 'inset(33.4% 0 33.4% 0)' }}
          animate={{ clipPath: 'inset(0% 0 0% 0)' }}
          transition={{ duration: d(1.1), delay: d(0.7), ease: EASE }}
        >
          <div className="letter-date">31 декабря</div>
          <div className="letter-text">
            {text.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <motion.div className="letter-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d(2.2), duration: 0.8 }}>
            <button className="btn gold" onClick={onNext}>{TEXT.forYou}</button>
          </motion.div>
        </motion.div>
        {/* оборот верхней и нижней трети: откидываются на сгибах */}
        <motion.div className="letter-flap top" initial={{ rotateX: -178 }} animate={{ rotateX: 0, opacity: 0 }}
          transition={{ rotateX: { duration: d(1.1), delay: d(0.7), ease: EASE }, opacity: { duration: 0.2, delay: d(1.7) } }} />
        <motion.div className="letter-flap bottom" initial={{ rotateX: 178 }} animate={{ rotateX: 0, opacity: 0 }}
          transition={{ rotateX: { duration: d(1.1), delay: d(0.85), ease: EASE }, opacity: { duration: 0.2, delay: d(1.85) } }} />
        <div className="letter-creases" aria-hidden />
      </motion.div>
    </motion.div>
  );
}
