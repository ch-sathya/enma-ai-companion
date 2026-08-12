import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare, Plus, Trash2, X, ChevronLeft,
  Cpu, KeyRound, ListChecks, Brain, NotebookPen,
  Sun, Search, Download, Eraser, Keyboard,
} from "lucide-react";
import { GlassCard } from "./GlassCard";
import { ConversationSkeleton } from "./MessageSkeleton";
import { formatDistanceToNow } from "date-fns";
import { useTasks } from "@/hooks/useTasks";
import { useMemories } from "@/hooks/useMemories";
import { toast } from "sonner";

interface Conversation {
  id: string;
  title: string;
  model: string;
  messageCount: number;
  updated_at: string;
}

interface ConversationSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  isLoading?: boolean;
  providerLabel?: string;
  modelLabel?: string;
  isReady?: boolean;
  onOpenProviders?: () => void;
  onOpenTasks?: () => void;
  onOpenNotes?: () => void;
  onOpenMemory?: () => void;
  onOpenBriefing?: () => void;
  /** Called when user clicks the Install Desktop App sidebar item */
  onOpenInstallGuide?: () => void;
}

// ── Export a single conversation as Markdown ──────────────────────────────────
const exportConversation = (conv: Conversation) => {
  const lines = [
    `# ${conv.title}`,
    ``,
    `**Model:** ${conv.model}`,
    `**Date:** ${new Date(conv.updated_at).toLocaleString()}`,
    `**Messages:** ${conv.messageCount}`,
    ``,
    `---`,
    ``,
    `> Exported from Enma AI`,
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${conv.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.md`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("Conversation exported");
};

// ── Keyboard shortcut hints ───────────────────────────────────────────────────
const SHORTCUTS = [
  { keys: ["⌘", "K"], label: "New chat" },
  { keys: ["⌘", "M"], label: "Model settings" },
  { keys: ["⌘", "B"], label: "Toggle sidebar" },
  { keys: ["Esc"], label: "Close panels" },
];

export const ConversationSidebar = ({
  isOpen, onToggle, conversations,
  currentConversationId, onSelectConversation,
  onNewConversation, onDeleteConversation,
  isLoading = false,
  providerLabel, modelLabel, isReady = false,
  onOpenProviders, onOpenTasks, onOpenNotes,
  onOpenMemory, onOpenBriefing, onOpenInstallGuide,
}: ConversationSidebarProps) => {
  const { tasks } = useTasks();
  const { memories } = useMemories();
  const openTaskCount = tasks.filter((t) => !t.done).length;

  const [search, setSearch] = useState("");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filtered = useMemo(() =>
    search.trim()
      ? conversations.filter(c =>
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.model.toLowerCase().includes(search.toLowerCase())
        )
      : conversations,
    [conversations, search]
  );

  const handleClearAll = useCallback(() => {
    if (!confirmClearAll) { setConfirmClearAll(true); setTimeout(() => setConfirmClearAll(false), 3000); return; }
    conversations.forEach(c => onDeleteConversation(c.id));
    setConfirmClearAll(false);
    toast.success("All conversations deleted");
  }, [confirmClearAll, conversations, onDeleteConversation]);

  const NavItem = ({ icon: Icon, label, badge, onClick, subtle = false }: {
    icon: typeof MessageSquare; label: string; badge?: number; onClick?: () => void; subtle?: boolean;
  }) => (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all ${
        subtle
          ? "text-muted-foreground/50 hover:text-muted-foreground hover:bg-white/[0.03]"
          : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
      }`}>
      <Icon size={15} className="flex-shrink-0" />
      <span className="flex-1 text-left truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] text-foreground tabular-nums">{badge}</span>
      )}
    </button>
  );

  return (
    <>
      {/* ── Collapsed pull-tab ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            onClick={onToggle}
            title="Open sidebar (⌘B)"
            aria-label="Open sidebar"
            className="group fixed left-0 top-1/2 -translate-y-1/2 z-40 flex items-center"
          >
            <div className="w-px h-12 bg-white/10 rounded-r-full" />
            <div className="flex flex-col items-center justify-center gap-[3px] w-4 h-14 rounded-r-xl bg-white/[0.06] border border-l-0 border-white/10 backdrop-blur-md shadow-lg transition-all duration-200 group-hover:w-5 group-hover:bg-white/10 group-hover:border-white/20">
              {[0, 1, 2].map(i => (
                <span key={i} className="block w-1 h-px rounded-full bg-white/40 group-hover:bg-white/70 transition-colors" />
              ))}
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Mobile backdrop ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-30 md:hidden" onClick={onToggle} />
        )}
      </AnimatePresence>

      {/* ── Sidebar panel ─────────────────────────────────────────────────── */}
      <motion.aside
        initial={false}
        animate={{ x: isOpen ? 0 : -288 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="fixed left-0 top-0 h-full w-72 z-40 flex flex-col"
      >
        <GlassCard variant="strong" className="h-full rounded-none rounded-r-2xl flex flex-col overflow-hidden">

          {/* Header */}
          <div className="flex-shrink-0 flex items-center justify-between px-4 h-14 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              {/* Katana accent mark */}
              <div className="w-0.5 h-5 rounded-full bg-gradient-to-b from-[hsl(var(--enma-purple))] to-[hsl(var(--enma-gold))]" />
              <span className="font-bold tracking-[0.2em] text-foreground text-sm">ENMA</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setShowShortcuts(v => !v)}
                className={`p-1.5 rounded-lg transition-colors ${showShortcuts ? "bg-white/10 text-foreground" : "hover:bg-white/10 text-muted-foreground hover:text-foreground"}`}
                title="Keyboard shortcuts">
                <Keyboard size={14} />
              </button>
              <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors" title="Close sidebar (⌘B)">
                <ChevronLeft size={16} />
              </button>
            </div>
          </div>

          {/* Keyboard shortcuts overlay */}
          <AnimatePresence>
            {showShortcuts && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }}
                className="overflow-hidden flex-shrink-0 border-b border-white/[0.06] bg-white/[0.02]">
                <div className="px-4 py-3 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground/60 mb-2">Shortcuts</p>
                  {SHORTCUTS.map(({ keys, label }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground/70">{label}</span>
                      <div className="flex items-center gap-1">
                        {keys.map(k => (
                          <kbd key={k} className="px-1.5 py-0.5 text-[10px] font-mono bg-white/10 border border-white/15 rounded text-foreground/70">{k}</kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* New chat + search */}
          <div className="flex-shrink-0 px-3 py-3 space-y-2 border-b border-white/[0.06]">
            <button onClick={onNewConversation}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.10] text-foreground border border-white/[0.08] hover:border-white/[0.15] transition-all">
              <Plus size={15} />
              <span className="font-medium text-sm">New Chat</span>
              <kbd className="ml-auto text-[9px] font-mono bg-white/10 px-1.5 py-0.5 rounded text-muted-foreground">⌘K</kbd>
            </button>

            {/* Search */}
            {conversations.length > 2 && (
              <div className="relative">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search conversations…"
                  className="w-full pl-8 pr-3 py-2 bg-white/[0.04] border border-white/[0.06] rounded-xl text-xs text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-white/20 focus:bg-white/[0.06] transition-all"
                />
                {search && (
                  <button onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground">
                    <X size={10} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Assistant nav */}
          <div className="flex-shrink-0 px-2 py-2 border-b border-white/[0.06] space-y-0.5">
            {onOpenBriefing  && <NavItem icon={Sun}        label="Today's Briefing"   onClick={onOpenBriefing} />}
            {onOpenTasks     && <NavItem icon={ListChecks} label="Tasks"    badge={openTaskCount} onClick={onOpenTasks} />}
            {onOpenNotes     && <NavItem icon={NotebookPen} label="Notes"   onClick={onOpenNotes} />}
            {onOpenMemory    && <NavItem icon={Brain}       label="Memory"  badge={memories.length} onClick={onOpenMemory} />}
          </div>

          {/* Conversations list */}
          <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2">
            {/* Section header with count + clear-all */}
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/50">
                Chats {conversations.length > 0 && `· ${conversations.length}`}
              </span>
              {conversations.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg transition-all ${
                    confirmClearAll
                      ? "text-rose-400 bg-rose-500/10 border border-rose-500/20"
                      : "text-muted-foreground/40 hover:text-rose-400 hover:bg-white/5"
                  }`}
                  title="Delete all conversations"
                >
                  <Eraser size={10} />
                  {confirmClearAll ? "Sure? Click again" : "Clear all"}
                </button>
              )}
            </div>

            {isLoading ? (
              <ConversationSkeleton />
            ) : filtered.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground/30">
                {search ? (
                  <>
                    <Search size={20} className="mx-auto mb-2 opacity-40" />
                    <p className="text-xs">No matches for "{search}"</p>
                  </>
                ) : (
                  <>
                    <MessageSquare size={22} className="mx-auto mb-2 opacity-30" />
                    <p className="text-xs">No conversations yet</p>
                    <p className="text-[10px] text-muted-foreground/25 mt-1">Start a new chat above</p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-0.5">
                {filtered.map((conv) => {
                  const active = currentConversationId === conv.id;
                  return (
                    <motion.div
                      key={conv.id}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`group relative flex items-start gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                        active
                          ? "bg-white/[0.10] text-foreground border border-white/[0.10]"
                          : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground border border-transparent"
                      }`}
                      onClick={() => onSelectConversation(conv.id)}
                    >
                      {/* Active indicator bar */}
                      {active && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-gradient-to-b from-[hsl(var(--enma-purple))] to-[hsl(var(--enma-gold))]" />
                      )}

                      <MessageSquare size={13} className="flex-shrink-0 mt-0.5 opacity-50" />

                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate leading-snug font-medium">{conv.title}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-muted-foreground/40 truncate">
                            {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                          </span>
                          <span className="text-muted-foreground/20">·</span>
                          <span className="text-[10px] font-mono text-muted-foreground/40 truncate max-w-[80px]">
                            {conv.model}
                          </span>
                        </div>
                      </div>

                      {/* Hover actions */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <button
                          onClick={e => { e.stopPropagation(); exportConversation(conv); }}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground/50 hover:text-foreground transition-all"
                          title="Export as Markdown"
                        >
                          <Download size={11} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); onDeleteConversation(conv.id); }}
                          className="p-1.5 rounded-lg hover:bg-rose-500/15 text-muted-foreground/50 hover:text-rose-400 transition-all"
                          title="Delete conversation"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer — provider pill + install link */}
          <div className="flex-shrink-0 border-t border-white/[0.06] px-3 py-3 space-y-2">
            {/* Provider status */}
            <button onClick={onOpenProviders}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.12] transition-all text-left">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isReady ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>
                {isReady ? <Cpu size={14} /> : <KeyRound size={14} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground font-medium truncate">
                  {isReady ? providerLabel : "Connect a model"}
                </p>
                <p className="text-[10px] text-muted-foreground/60 truncate">
                  {isReady ? modelLabel : "Bring your own API key"}
                </p>
              </div>
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isReady ? "bg-emerald-400" : "bg-amber-400"}`} />
            </button>

            {/* Install desktop app */}
            {onOpenInstallGuide && (
              <NavItem icon={Download} label="Install Desktop App" onClick={onOpenInstallGuide} subtle />
            )}
          </div>
        </GlassCard>
      </motion.aside>
    </>
  );
};
