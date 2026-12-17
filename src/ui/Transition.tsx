import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

export interface Layer { key: string; node: ReactNode; active: boolean }

/**
 * Перекрёстное затухание экранов. Активный слой сверху; предзагруженный следующий
 * экран смонтирован под ним невидимым, чтобы его сцена успела инициализироваться,
 * и при переключении не пересоздаётся (тот же key). Живут максимум два слоя.
 */
export default function Transition({ layers }: { layers: Layer[] }) {
  return (
    <AnimatePresence initial={false}>
      {layers.map((l) => (
        <motion.div
          key={l.key}
          className="layer"
          style={{ zIndex: l.active ? 2 : 1, pointerEvents: l.active ? 'auto' : 'none' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: l.active ? 1 : 0 }}
          exit={{ opacity: 0, zIndex: 3, transition: { duration: 1.1, ease: [0.4, 0, 0.2, 1] } }}
          transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
        >
          {l.node}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
