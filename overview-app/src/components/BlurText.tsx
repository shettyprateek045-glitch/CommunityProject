import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface BlurTextProps {
  text: string;
  highlight?: string[];
  className?: string;
  delayOffset?: number;
}

export const BlurText: React.FC<BlurTextProps> = ({
  text,
  highlight = [],
  className = '',
  delayOffset = 0,
}) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const words = text.split(' ');

  return (
    <h1
      ref={ref}
      className={className}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        rowGap: '0.1em',
      }}
    >
      {words.map((word, i) => {
        const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
        const isHighlight = highlight.some(
          (h) => h.toLowerCase() === cleanWord.toLowerCase()
        );

        return (
          <motion.span
            key={i}
            className={`inline-block ${isHighlight ? 'text-leaf' : 'text-white'}`}
            style={{
              display: 'inline-block',
              marginRight: '0.28em',
            }}
            initial={{ filter: 'blur(10px)', opacity: 0, y: 50 }}
            animate={
              isInView
                ? { filter: 'blur(0px)', opacity: 1, y: 0 }
                : { filter: 'blur(10px)', opacity: 0, y: 50 }
            }
            transition={{
              duration: 0.7,
              delay: delayOffset + i * 0.1,
              ease: [0.25, 0.1, 0.25, 1],
            }}
          >
            {word}
          </motion.span>
        );
      })}
    </h1>
  );
};
