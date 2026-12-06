"use client"

import * as React from "react"
import { motion, type Transition, type Variants } from "framer-motion"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface MenuItem {
  icon: LucideIcon | React.ComponentType<React.SVGProps<SVGSVGElement>>
  label: string
  href: string
  gradient: string
  iconColor: string
  hoverIconColor?: string
}

type MenuBarProps = Omit<React.ComponentPropsWithoutRef<typeof motion.nav>, "children"> & {
  items: MenuItem[]
  activeItem?: string
  onItemClick?: (label: string) => void
}

const itemVariants: Variants = {
  initial: { rotateX: 0, opacity: 1 },
  hover: { rotateX: -90, opacity: 0 },
}

const backVariants: Variants = {
  initial: { rotateX: 90, opacity: 0 },
  hover: { rotateX: 0, opacity: 1 },
}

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
}

const navGlowVariants: Variants = {
  initial: { opacity: 0 },
  hover: {
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: [0.4, 0, 0.2, 1],
    },
  },
}

const sharedTransition: Transition = {
  type: "spring",
  stiffness: 100,
  damping: 20,
  duration: 0.5,
}

const menuFaceClassName =
  "relative z-10 flex min-h-16 w-full items-center justify-center gap-3 rounded-xl bg-transparent px-3 py-3 text-center font-normal tracking-tight transition-colors sm:min-h-20 sm:gap-4 sm:px-4 sm:py-4 xl:gap-4 xl:px-2 2xl:gap-5 2xl:px-3"

export const MenuBar = React.forwardRef<React.ComponentRef<typeof motion.nav>, MenuBarProps>(
  ({ className, items, activeItem, onItemClick, ...props }, ref) => {
    const { resolvedTheme } = useTheme()
    const isDarkTheme = resolvedTheme === "dark"

    return (
      <motion.nav
        ref={ref}
        aria-label="Main navigation"
        className={cn(
          "relative mx-auto flex min-h-[112px] w-full max-w-[1328px] items-center overflow-hidden rounded-[2rem] border border-border/50 bg-gradient-to-b from-background/95 to-background/80 px-3 py-3 shadow-[0_16px_34px_-22px_rgba(0,0,0,0.38),0_5px_12px_-8px_rgba(0,0,0,0.14)] backdrop-blur-xl sm:min-h-[132px] sm:rounded-[2.25rem] sm:px-5 sm:py-4 lg:min-h-[146px]",
          className,
        )}
        initial="initial"
        whileHover="hover"
        {...props}
      >
        <motion.div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2 z-0 rounded-3xl bg-radial from-transparent ${
            isDarkTheme
              ? "via-blue-400/30 via-30% via-purple-400/30 via-60% via-red-400/30 via-90%"
              : "via-blue-400/20 via-30% via-purple-400/20 via-60% via-red-400/20 via-90%"
          } to-transparent`}
          variants={navGlowVariants}
        />

        <ul className="relative z-10 m-0 grid w-full list-none grid-cols-1 items-center gap-1 p-0 min-[480px]:grid-cols-2 xl:grid-cols-4 xl:gap-2">
          {items.map((item) => {
            const Icon = item.icon
            const isActive = item.label === activeItem

            return (
              <motion.li key={item.label} className="relative min-w-0">
                <a
                  href={item.href}
                  onClick={(event) => {
                    if (onItemClick) {
                      event.preventDefault()
                      onItemClick(item.label)
                    }
                  }}
                  className="group flex min-h-20 w-full items-center justify-center rounded-2xl px-2 py-3 text-inherit no-underline decoration-transparent outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-24 sm:px-3 sm:py-4 lg:min-h-28 lg:px-3 xl:px-1 2xl:px-2"
                  aria-current={isActive ? "page" : undefined}
                  style={{ textDecoration: "none" }}
                >
                  <motion.div
                    className="relative block w-full rounded-xl"
                    style={{ perspective: "600px" }}
                    whileHover="hover"
                    initial="initial"
                  >
                    <motion.div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 rounded-2xl"
                      variants={glowVariants}
                      animate={isActive ? "hover" : "initial"}
                      style={{
                        background: item.gradient,
                        opacity: isActive ? 1 : 0,
                        borderRadius: "16px",
                      }}
                    />

                    <motion.div
                      className={cn(
                        menuFaceClassName,
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground",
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
                          "shrink-0 transition-colors duration-300",
                          isActive ? item.iconColor : "text-foreground",
                          item.hoverIconColor,
                        )}
                      >
                        <Icon aria-hidden="true" focusable="false" className="h-7 w-7 sm:h-8 sm:w-8 2xl:h-9 2xl:w-9" />
                      </span>
                      <span className="min-w-0 truncate text-lg sm:text-xl xl:text-2xl 2xl:text-[2rem]">
                        {item.label}
                      </span>
                    </motion.div>

                    <motion.div
                      aria-hidden="true"
                      className={cn(
                        menuFaceClassName,
                        "absolute inset-0",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground",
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
                          "shrink-0 transition-colors duration-300",
                          isActive ? item.iconColor : "text-foreground",
                          item.hoverIconColor,
                        )}
                      >
                        <Icon aria-hidden="true" focusable="false" className="h-7 w-7 sm:h-8 sm:w-8 2xl:h-9 2xl:w-9" />
                      </span>
                      <span className="min-w-0 truncate text-lg sm:text-xl xl:text-2xl 2xl:text-[2rem]">
                        {item.label}
                      </span>
                    </motion.div>
                  </motion.div>
                </a>
              </motion.li>
            )
          })}
        </ul>
      </motion.nav>
    )
  },
)

MenuBar.displayName = "MenuBar"

export type { MenuItem, MenuBarProps }
