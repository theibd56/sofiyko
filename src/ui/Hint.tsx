import { AnimatePresence, motion } from 'motion/react';

export default function Hint({ text, show }: { text: string; show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.p
          key={text}
          className="hint"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
