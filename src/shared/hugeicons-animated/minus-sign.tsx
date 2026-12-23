'use client';

import type { Variants } from 'motion/react';
import { motion, useAnimation } from 'motion/react';
import type { HTMLAttributes } from 'react';
import { forwardRef } from 'react';
import { useIconAnimation } from './use-icon-animation';
import { cn } from './cn';

export interface MinusSignIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface MinusSignIconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

const minusVariants: Variants = {
  normal: { scaleX: 1 },
  animate: {
    scaleX: [1, 0.35, 1.08, 1],
    transition: { duration: 0.42, ease: 'easeOut' },
  },
};

const MinusSignIcon = forwardRef<MinusSignIconHandle, MinusSignIconProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 24, ...props }, ref) => {
    const controls = useAnimation();
    const { bindHost } = useIconAnimation({
      controls,
      onMouseEnter,
      onMouseLeave,
      ref,
    });

    return (

        <svg ref={bindHost} className={cn(className)} {...(props as object)}
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          overflow="visible"
        >
        <motion.path
          d="M20 12L4 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
          variants={minusVariants}
          animate={controls}
          initial="normal"
          style={{ transformBox: 'view-box', originX: 12 / 24, originY: 12 / 24 }}
        />
        </svg>

    );
  }
);

MinusSignIcon.displayName = 'MinusSignIcon';

export { MinusSignIcon };
