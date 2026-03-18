import type { Principal } from "@icp-sdk/core/principal";
import { ArrowLeft, Paperclip, Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDirectMessages,
  useMyProfile,
  useSendDirectMessage,
} from "../hooks/useQueries";

interface ChatThreadScreenProps {
  otherUser: Principal;
  userName: string;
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

export default function ChatThreadScreen({
  otherUser,
  userName,
  onBack,
}: ChatThreadScreenProps) {
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: messages, isLoading } = useDirectMessages(otherUser);
  const { mutateAsync: sendMessage, isPending: isSending } =
    useSendDirectMessage();
  const { data: myProfile } = useMyProfile();
  const { identity } = useInternetIdentity();
  const myPrincipal = identity?.getPrincipal().toText() ?? "";

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const text = inputText.trim();
    if (!text || isSending) return;
    setInputText("");
    setSelectedFile(null);
    try {
      await sendMessage({
        recipient: otherUser,
        content: text,
        attachmentUrl: null,
      });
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

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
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
          style={{ background: getAvatarColor(userName) }}
        >
          {userName.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="text-white font-bold text-base leading-tight">
            {userName}
          </h2>
          <p className="text-white/60 text-xs">Messages</p>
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
        ) : messages && messages.length === 0 ? (
          <div
            data-ocid="thread.empty_state"
            className="flex flex-col items-center justify-center flex-1 gap-3 text-muted-foreground"
          >
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-2xl"
              style={{ background: getAvatarColor(userName) }}
            >
              {userName.charAt(0).toUpperCase()}
            </div>
            <p className="text-sm font-medium text-foreground">{userName}</p>
            <p className="text-xs opacity-70">
              Send a message to start chatting
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {(messages ?? []).map((msg, idx) => {
              const isMe = myPrincipal
                ? msg.sender.toText() === myPrincipal
                : false;
              const displayName = isMe ? (myProfile?.name ?? "Me") : userName;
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
                    className={`max-w-[75%] flex flex-col ${
                      isMe ? "items-end" : "items-start"
                    }`}
                  >
                    {!isMe && (
                      <span className="text-xs text-muted-foreground mb-1 px-1">
                        {displayName}
                      </span>
                    )}
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        isMe
                          ? "text-white rounded-br-sm"
                          : "bg-white text-foreground rounded-bl-sm shadow-sm"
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
                      {msg.attachmentUrl && (
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs underline mb-1 opacity-80"
                        >
                          📎 Attachment
                        </a>
                      )}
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

      {/* File preview badge */}
      <AnimatePresence>
        {selectedFile && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex-shrink-0 px-4 py-2 flex items-center gap-2 border-t border-border bg-muted/50"
          >
            <Paperclip size={14} className="text-muted-foreground" />
            <span className="text-xs text-foreground truncate flex-1">
              {selectedFile.name}
            </span>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-shrink-0 px-4 pb-6 pt-2 flex items-end gap-3 border-t border-border bg-background">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept="image/*,video/*,application/pdf,.doc,.docx,.txt"
        />
        <button
          type="button"
          data-ocid="thread.upload_button"
          onClick={() => fileInputRef.current?.click()}
          className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex-shrink-0"
          title="Attach file"
        >
          <Paperclip size={18} />
        </button>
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
