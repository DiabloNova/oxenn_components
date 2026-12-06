"use client";

import * as React from "react";
import {
  MotionConfig,
  motion,
  type Transition,
  type Variants,
} from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuItem {
  icon: LucideIcon | React.FC<React.SVGProps<SVGSVGElement>>;
  label: string;
  href: string;
  gradient: string;
  /** Tailwind text-color class applied to the active item's icon. */
  iconColor: string;
}

export interface MenuBarProps extends React.HTMLAttributes<HTMLElement> {
  items: MenuItem[];
  activeItem?: string;
  onItemClick?: (label: string) => void;
}

const itemVariants: Variants = {
  initial: { rotateX: 0, opacity: 1 },
  hover: { rotateX: -90, opacity: 0 },
};

const backVariants: Variants = {
  initial: { rotateX: 90, opacity: 0 },
  hover: { rotateX: 0, opacity: 1 },
};

const glowVariants: Variants = {
  initial: { opacity: 0, scale: 0.8 },
  hover: {
    opacity: 1,
    scale: 2,
    transition: {
      opacity: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
      scale: { duration: 0.5, type: "spring", stiffness: 300, damping: 25 },
    },
  },
};

const navGlowVariants: Variants = {
  initial: { opacity: 0 },
  hover: {
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: [0.4, 0, 0.2, 1],
    },
  },
};

const sharedTransition: Transition = {
  type: "spring",
  stiffness: 100,
  damping: 20,
  duration: 0.5,
};

export const MenuBar = React.forwardRef<HTMLElement, MenuBarProps>(
  ({ className, items, activeItem, onItemClick, ...props }, ref) => {
    return (
      <MotionConfig reducedMotion="user">
        <motion.nav
          ref={ref}
          aria-label={props["aria-label"] ?? "Main navigation"}
          className={cn(
            "relative isolate overflow-hidden rounded-2xl border p-2 shadow-lg backdrop-blur-lg",
            className,
          )}
          style={{
            background:
              "color-mix(in srgb, var(--bjork-surface, #ffffff) 82%, transparent)",
            borderColor: "var(--bjork-border, rgba(128, 128, 128, 0.25))",
            color: "var(--bjork-text, #171717)",
          }}
          initial="initial"
          whileHover="hover"
          {...props}
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 z-0 rounded-3xl"
            style={{
              background:
                "radial-gradient(circle at 18% 50%, rgba(59,130,246,.22), transparent 34%), radial-gradient(circle at 52% 50%, rgba(168,85,247,.2), transparent 34%), radial-gradient(circle at 86% 50%, rgba(239,68,68,.2), transparent 34%)",
            }}
            variants={navGlowVariants}
          />

          <ul className="relative z-10 flex items-center gap-2">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = item.label === activeItem;

              return (
                <motion.li key={item.label} className="relative">
                  <button
                    type="button"
                    onClick={() => onItemClick?.(item.label)}
                    aria-pressed={isActive}
                    className="group block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    style={{
                      ["--tw-ring-color" as string]:
                        "var(--bjork-accent, #ec7d43)",
                      ["--tw-ring-offset-color" as string]:
                        "var(--bjork-surface, #ffffff)",
                    }}
                  >
                    <motion.div
                      className="relative block overflow-visible rounded-xl"
                      style={{ perspective: "600px" }}
                      whileHover="hover"
                      initial="initial"
                    >
                      <motion.div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-0 rounded-xl"
                        variants={glowVariants}
                        animate={isActive ? "hover" : "initial"}
                        style={{
                          background: item.gradient,
                          borderRadius: "16px",
                        }}
                      />

                      <motion.div
                        className={cn(
                          "relative z-10 flex items-center gap-2 rounded-xl bg-transparent px-4 py-2 transition-colors",
                          isActive
                            ? "text-[var(--bjork-text,#171717)]"
                            : "text-[var(--bjork-text-muted,#666)] group-hover:text-[var(--bjork-text,#171717)]",
                        )}
                        variants={itemVariants}
                        transition={sharedTransition}
                        style={{
                          transformStyle: "preserve-3d",
                          transformOrigin: "center bottom",
                        }}
                      >
                        <span
                          className={cn(
                            "transition-colors duration-300",
                            isActive ? item.iconColor : "text-current",
                          )}
                        >
                          <Icon aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <span>{item.label}</span>
                      </motion.div>

                      <motion.div
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-0 z-10 flex items-center gap-2 rounded-xl bg-transparent px-4 py-2 transition-colors",
                          isActive
                            ? "text-[var(--bjork-text,#171717)]"
                            : "text-[var(--bjork-text-muted,#666)] group-hover:text-[var(--bjork-text,#171717)]",
                        )}
                        variants={backVariants}
                        transition={sharedTransition}
                        style={{
                          transformStyle: "preserve-3d",
                          transformOrigin: "center top",
                          rotateX: 90,
                        }}
                      >
                        <span
                          className={cn(
                            "transition-colors duration-300",
                            isActive ? item.iconColor : "text-current",
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span>{item.label}</span>
                      </motion.div>
                    </motion.div>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </motion.nav>
      </MotionConfig>
    );
  },
);

MenuBar.displayName = "MenuBar";

export default MenuBar;
