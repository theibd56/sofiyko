import { motion } from 'motion/react';
import { TEXT } from '../config';

export default function Letter({ text, onNext }: { text: string; onNext: () => void }) {
  return (
    <motion.div
      className="letter-wrap"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <motion.div
        className="letter"
        initial={{ y: 80, scale: 0.6, rotateX: 50, opacity: 0 }}
        animate={{ y: 0, scale: 1, rotateX: 0, opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="letter-text">
          {text.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <motion.div className="letter-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 0.8 }}>
          <button className="btn gold" onClick={onNext}>{TEXT.forYou}</button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
