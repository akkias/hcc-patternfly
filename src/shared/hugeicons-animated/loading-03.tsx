'use client';

import type { Variants } from 'motion/react';
import { motion, useAnimation } from 'motion/react';
import type { HTMLAttributes } from 'react';
import { forwardRef } from 'react';
import { useIconAnimation } from './use-icon-animation';
import { cn } from './cn';

export interface Loading03IconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface Loading03IconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

const loaderVariants: Variants = {
  normal: { rotate: 0, transition: { duration: 0.18, ease: 'easeOut' } },
  animate: {
    rotate: [0, 45],
    transition: {
      duration: 0.34,
      ease: [0.65, 0, 0.35, 1],
      repeat: Infinity,
      repeatDelay: 0.06,
    },
  },
};

const Loading03Icon = forwardRef<Loading03IconHandle, Loading03IconProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 24, ...props }, ref) => {
    const controls = useAnimation();
    const { bindHost } = useIconAnimation({
      controls,
      loops: true,
      onMouseEnter,
      onMouseLeave,
      ref,
    });

    return (

        <motion.svg ref={bindHost} className={cn(className)} {...(props as object)}
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          overflow="visible"
          variants={loaderVariants}
          animate={controls}
          initial="normal"
          style={{ transformBox: 'fill-box' }}
        >
          <path
            d="M12 3V6"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M12 18V21"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M21 12L18 12"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M6 12L3 12"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M18.3635 5.63672L16.2422 7.75804"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M7.75804 16.2422L5.63672 18.3635"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M18.3635 18.3635L16.2422 16.2422"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path
            d="M7.75804 7.75804L5.63672 5.63672"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </motion.svg>

    );
  }
);

Loading03Icon.displayName = 'Loading03Icon';

export { Loading03Icon };
