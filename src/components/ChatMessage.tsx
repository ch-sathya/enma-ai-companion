import { memo, useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, RefreshCw, Pencil, FileText, File } from "lucide-react";
import { cn } from "@/lib/utils";
import enmaKatanaLogo from "@/assets/enma-katana-logo.png";
import { useTransparentImage } from "@/hooks/useTransparentImage";

interface Attachment {
  url: string;
  type: string;
  name: string;
}

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  attachments?: Attachment[];
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onEdit?: () => void;
}

const ChatMessageComponent = ({
  role,
  content,
  attachments,
  isStreaming,
  onRegenerate,
  onEdit,
}: ChatMessageProps) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const assistantLogoSrc = useTransparentImage(enmaKatanaLogo);

  const copyToClipboard = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const isUser = role === "user";

  const renderAttachments = () => {
    if (!attachments || attachments.length === 0) return null;

    return (
      <div className={cn("flex flex-wrap gap-2 mb-2", isUser && "justify-end")}>
        {attachments.map((att, index) => (
          <div key={index}>
            {att.type === "image" ? (
              <a href={att.url} target="_blank" rel="noopener noreferrer">
                <img
                  src={att.url}
                  alt={att.name}
                  className="max-w-[220px] max-h-[160px] rounded-xl object-cover border border-border/40 hover:border-border transition-colors"
                />
              </a>
            ) : (
              <a
                href={att.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/40 border border-border/40 hover:bg-muted/60 transition-colors"
              >
                {att.type === "pdf" ? (
                  <FileText size={16} className="text-muted-foreground" />
                ) : (
                  <File size={16} className="text-muted-foreground" />
                )}
                <span className="text-sm text-foreground truncate max-w-[150px]">{att.name}</span>
              </a>
            )}
          </div>
        ))}
      </div>
    );
  };

  const markdown = (
    <ReactMarkdown
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || "");
          const codeString = String(children).replace(/\n$/, "");

          if (match) {
            return (
              <div className="relative my-4 overflow-hidden rounded-xl border border-border/50 code-block">
                <div className="flex items-center justify-between px-3.5 py-2 bg-muted/40 border-b border-border/50">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono">
                    {match[1]}
                  </span>
                  <button
                    onClick={() => copyToClipboard(codeString)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {copiedCode === codeString ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>
                <SyntaxHighlighter
                  style={oneDark}
                  language={match[1]}
                  PreTag="div"
                  customStyle={{ margin: 0, background: "transparent", padding: "1rem", fontSize: "0.85rem" }}
                >
                  {codeString}
                </SyntaxHighlighter>
              </div>
            );
          }

          return (
            <code
              className="bg-muted/60 px-1.5 py-0.5 rounded text-[0.85em] font-mono text-foreground"
              {...props}
            >
              {children}
            </code>
          );
        },
        p({ children }) {
          return <p className="mb-4 last:mb-0 leading-[1.75]">{children}</p>;
        },
        ul({ children }) {
          return <ul className="list-disc pl-5 mb-4 space-y-1.5 marker:text-muted-foreground">{children}</ul>;
        },
        ol({ children }) {
          return <ol className="list-decimal pl-5 mb-4 space-y-1.5 marker:text-muted-foreground">{children}</ol>;
        },
        h1({ children }) {
          return <h1 className="text-xl font-semibold mt-6 mb-3 first:mt-0">{children}</h1>;
        },
        h2({ children }) {
          return <h2 className="text-lg font-semibold mt-6 mb-3 first:mt-0">{children}</h2>;
        },
        h3({ children }) {
          return <h3 className="text-base font-semibold mt-5 mb-2 first:mt-0">{children}</h3>;
        },
        blockquote({ children }) {
          return (
            <blockquote className="border-l-2 border-border pl-4 my-4 text-muted-foreground">
              {children}
            </blockquote>
          );
        },
        a({ href, children }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:opacity-80"
            >
              {children}
            </a>
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 260, damping: 30, mass: 0.7 }}
      className="group w-full"
    >
      {isUser ? (
        /* ── User: compact high-contrast bubble, right aligned ───────── */
        <div className="flex flex-col items-end">
          {renderAttachments()}
          {content && (
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary text-primary-foreground px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
              {content}
            </div>
          )}
          <div className="flex gap-1 mt-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
                title="Edit"
              >
                <Pencil size={14} />
              </button>
            )}
            <button
              onClick={() => copyToClipboard(content)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
              title="Copy"
            >
              {copiedCode === content ? (
                <Check size={14} className="text-emerald-400" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
        </div>
      ) : (
        /* ── Assistant: plain text on the page, no bubble ────────────── */
        <div className="flex gap-3.5">
          <div className="flex-shrink-0 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center border border-border/50 overflow-hidden">
            <img src={assistantLogoSrc} alt="Enma" className="w-full h-full object-cover scale-150" />
          </div>

          <div className="min-w-0 flex-1">
            {renderAttachments()}
            {isStreaming && !content ? (
              <div className="flex gap-1.5 py-2.5">
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
            ) : (
              <div className="text-[15px] text-foreground/90">
                {markdown}
                {isStreaming && content && (
                  <span
                    aria-hidden
                    className="inline-block w-[6px] h-[1.05em] -mb-[2px] ml-0.5 align-middle rounded-[1px] bg-[hsl(var(--enma-purple-glow))] animate-pulse shadow-[0_0_10px_hsl(var(--enma-purple-glow)/0.6)]"
                  />
                )}
              </div>
            )}

            {!isStreaming && content && (
              <div className="flex gap-1 mt-2 -ml-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <button
                  onClick={() => copyToClipboard(content)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
                  title="Copy"
                >
                  {copiedCode === content ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
                {onRegenerate && (
                  <button
                    onClick={onRegenerate}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
                    title="Regenerate"
                  >
                    <RefreshCw size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Memoize to prevent unnecessary re-renders during streaming
export const ChatMessage = memo(ChatMessageComponent);
