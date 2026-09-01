import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Cpu, Lock, Mic, Zap } from "lucide-react";
import { EnmaOrb } from "@/components/EnmaOrb";
import { EnmaLogo } from "@/components/EnmaLogo";

const FEATURES = [
  { icon: Cpu,  label: "Any Model",     sub: "OpenAI · Claude · Gemini · Ollama · Groq" },
  { icon: Lock, label: "Private",       sub: "Keys & chats stay on your device" },
  { icon: Mic,  label: "Voice I/O",     sub: "Speak in, hear answers back" },
  { icon: Zap,  label: "Real-time",     sub: "Streaming token-by-token" },
];

export const Landing = () => {
  const navigate = useNavigate();

  return (
    /* Full-viewport single page — no scroll */
    <div className="h-screen w-screen overflow-hidden flex flex-col items-center justify-center relative bg-background select-none">

      {/* ── Ambient glow blobs ─────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-[hsl(var(--enma-purple)/0.07)] blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-[hsl(var(--enma-gold)/0.05)] blur-[100px]" />
      </div>

      {/* ── Main layout ───────────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center gap-0 w-full max-w-2xl px-6">

        {/* 3D Orb — large enough to be clearly visible */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
          style={{ width: "min(56vw, 300px)", height: "min(56vw, 300px)" }}
        >
          {/* Extra brightness ring so the WebGL canvas punches through the dark bg */}
<<<<<<< HEAD
          <div className="absolute inset-0 rounded-full bg-[hsl(var(--enma-purple)/0.12)] blur-3xl scale-110" />
          <EnmaOrb className="absolute inset-0" />
=======
          <div className="pointer-events-none absolute inset-[12%] rounded-full bg-[hsl(var(--enma-purple)/0.12)] blur-3xl" />
          {/* Canvas is padded well beyond the object bounds so the wireframe
              shell and distortion peaks never clip at the edges */}
          <EnmaOrb className="absolute -inset-[18%]" />
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
        </motion.div>

        {/* Logo wordmark — tight spacing below orb */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="-mt-4"
        >
          <EnmaLogo size="xl" centered asLink={false} glow animate />
        </motion.div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-3 text-center text-muted-foreground text-sm md:text-base leading-relaxed max-w-xs"
        >
          A premium AI interface for any model.
          <br />
          <span className="text-muted-foreground/60">Your keys. Your data. Your device.</span>
        </motion.p>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.65, duration: 0.45 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate("/chat")}
          className="mt-7 group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-foreground text-background font-semibold text-sm tracking-wide shadow-lg hover:shadow-xl transition-shadow"
        >
          Enter Enma
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </motion.button>

        {/* Feature pills — single row, no scrolling */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="mt-8 flex flex-wrap justify-center gap-2"
        >
          {FEATURES.map(({ icon: Icon, label, sub }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85 + i * 0.07 }}
              title={sub}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.07] transition-colors cursor-default"
            >
              <Icon size={13} className="text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-foreground/80 font-medium">{label}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Landing;
