import { ArrowLeft, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Conversation, Message } from "../backend.d";
import { useMessages, useSendMessage } from "../hooks/useQueries";

interface ChatThreadScreenProps {
  conversation: Conversation;
  onBack: () => void;
}

function getAvatarColor(name: string): string {
  const colors = [
    "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
    "linear-gradient(135deg, oklch(0.60 0.18 145), oklch(0.55 0.15 180))",
    "linear-gradient(135deg, oklch(0.65 0.20 35), oklch(0.60 0.18 60))",
    "linear-gradient(135deg, oklch(0.60 0.20 310), oklch(0.55 0.18 340))",
    "linear-gradient(135deg, oklch(0.55 0.18 200), oklch(0.50 0.15 230))",
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

function formatTime(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const BASE_SAMPLE_MESSAGES: Omit<Message, "conversationId">[] = [
  {
    id: "1",
    sender: "Alice Johnson",
    content: "Hey! Are you free this evening?",
    timestamp: BigInt(Date.now() - 60 * 60_000) * BigInt(1_000_000),
  },
  {
    id: "2",
    sender: "Me",
    content: "Yeah! What's up? 😊",
    timestamp: BigInt(Date.now() - 58 * 60_000) * BigInt(1_000_000),
  },
  {
    id: "3",
    sender: "Alice Johnson",
    content: "We're having a small get-together at my place. You should come!",
    timestamp: BigInt(Date.now() - 55 * 60_000) * BigInt(1_000_000),
  },
  {
    id: "4",
    sender: "Me",
    content: "That sounds amazing! What time?",
    timestamp: BigInt(Date.now() - 30 * 60_000) * BigInt(1_000_000),
  },
  {
    id: "5",
    sender: "Alice Johnson",
    content: "Hey! Are you coming tonight? 🎉",
    timestamp: BigInt(Date.now() - 3 * 60_000) * BigInt(1_000_000),
  },
];

export default function ChatThreadScreen({
  conversation,
  onBack,
}: ChatThreadScreenProps) {
  const [inputText, setInputText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { data: messages, isLoading } = useMessages(conversation.id);
  const { mutateAsync: sendMessage, isPending: isSending } = useSendMessage();

  const displayMessages: Message[] =
    messages && messages.length > 0
      ? messages
      : BASE_SAMPLE_MESSAGES.map((m) => ({
          ...m,
          conversationId: conversation.id,
        }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally scroll when messages reference changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const text = inputText.trim();
    if (!text || isSending) return;
    setInputText("");
    try {
      await sendMessage({ conversationId: conversation.id, content: text });
    } catch {
      // silently ignore
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="thread.page"
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      <div
        className="flex items-center gap-3 px-4 pt-12 pb-4 flex-shrink-0"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
        }}
      >
        <button
          type="button"
          data-ocid="thread.close_button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white flex-shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
          style={{ background: getAvatarColor(conversation.name) }}
        >
          {conversation.name.charAt(0)}
        </div>
        <div>
          <h2 className="text-white font-bold text-base leading-tight">
            {conversation.name}
          </h2>
          <p className="text-white/60 text-xs">Online</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2">
        {isLoading ? (
          <div
            data-ocid="thread.loading_state"
            className="flex flex-col gap-3 pt-4"
          >
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
              >
                <div className="h-10 w-48 rounded-2xl bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {displayMessages.map((msg, idx) => {
              const isMe = msg.sender === "Me";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  data-ocid={`thread.item.${idx + 1}`}
                  className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        isMe
                          ? "text-white rounded-br-sm"
                          : "bg-white text-foreground rounded-bl-sm shadow-card"
                      }`}
                      style={
                        isMe
                          ? {
                              background:
                                "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
                            }
                          : {}
                      }
                    >
                      {msg.content}
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 px-1">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex-shrink-0 px-4 pb-6 pt-2 flex items-end gap-3 border-t border-border bg-background">
        <textarea
          data-ocid="thread.textarea"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message..."
          rows={1}
          className="flex-1 resize-none bg-muted rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all max-h-32 overflow-y-auto"
          style={{ minHeight: "44px" }}
        />
        <button
          type="button"
          data-ocid="thread.submit_button"
          onClick={handleSend}
          disabled={!inputText.trim() || isSending}
          className="w-11 h-11 rounded-full flex items-center justify-center text-white transition-all disabled:opacity-40 flex-shrink-0"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </motion.div>
  );
}
