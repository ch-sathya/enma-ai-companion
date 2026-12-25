import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
const enmaMark = import.meta.env.BASE_URL + "enma-logo.svg";

interface EnmaLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showIcon?: boolean;
  centered?: boolean;
  asLink?: boolean;
  vertical?: boolean;
  glow?: boolean;
  animate?: boolean;
  showWordmark?: boolean;
}

const sizeClasses = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
  xl: "text-4xl",
};

const iconSizes = {
  sm: "w-6 h-6",
  md: "w-7 h-7",
  lg: "w-10 h-10",
  xl: "w-16 h-16",
};

export const EnmaLogo = ({
  size = "md",
  showIcon = true,
  centered = false,
  asLink = true,
  vertical = false,
  glow = false,
  animate = true,
  showWordmark = true,
}: EnmaLogoProps) => {
  const content = (
    <>
      {showIcon && (
        <motion.div
          className="relative shrink-0"
          initial={animate ? { opacity: 0, scale: 0.9 } : false}
          animate={animate ? { opacity: 1, scale: 1 } : false}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          {glow && (
            <div
              aria-hidden
              className="absolute inset-0 rounded-full bg-primary/25 blur-2xl scale-150"
            />
          )}
          <img
            src={enmaMark}
            alt="Enma"
            width={1024}
            height={1024}
            className={cn(iconSizes[size], "object-contain relative z-10")}
          />
        </motion.div>
      )}
      {showWordmark && (
        <motion.span
          className={cn(
            "font-display tracking-tight text-foreground",
            sizeClasses[size]
          )}
          initial={animate ? { opacity: 0, y: 4 } : false}
          animate={animate ? { opacity: 1, y: 0 } : false}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
        >
          Enma
        </motion.span>
      )}
    </>
  );

  const className = cn(
    "flex items-center group",
    vertical ? "flex-col gap-3" : "gap-2.5",
    centered && "justify-center mx-auto"
  );

  if (!asLink) return <div className={className}>{content}</div>;

  return (
    <Link to="/" className={className}>
      {content}
    </Link>
  );
};
