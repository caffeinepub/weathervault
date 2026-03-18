import {
  ArrowLeft,
  KeyRound,
  MessageCircle,
  Plus,
  Settings,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { ConversationSummary } from "../backend.d";
import ChangePinModal from "../components/ChangePinModal";
import { useMyConversations } from "../hooks/useQueries";

interface ChatListScreenProps {
  onBack: () => void;
  onSelectConversation: (conv: ConversationSummary) => void;
  onNewConversation: () => void;
  onOpenInviteManagement: () => void;
  isAdmin: boolean;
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

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  if (ms === 0) return "";
  const d = new Date(ms);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000)
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function ChatListScreen({
  onBack,
  onSelectConversation,
  onNewConversation,
  onOpenInviteManagement,
  isAdmin,
}: ChatListScreenProps) {
  const { data: conversations, isLoading } = useMyConversations();
  const [changePinOpen, setChangePinOpen] = useState(false);

  const displayConvs: ConversationSummary[] = conversations ?? [];

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="chats.page"
      className="fixed inset-0 z-40 flex flex-col bg-background"
    >
      <div
        className="flex items-center justify-between px-5 pt-12 pb-4"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-ocid="chats.close_button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-white font-bold text-xl">Messages</h1>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              data-ocid="chats.open_modal_button"
              onClick={onOpenInviteManagement}
              className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
              title="Manage Invites"
            >
              <Settings size={18} />
            </button>
          )}
          <button
            type="button"
            data-ocid="chats.secondary_button"
            onClick={onNewConversation}
            className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
            title="New Chat"
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            data-ocid="chats.change_pin.open_modal_button"
            onClick={() => setChangePinOpen(true)}
            className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
            title="Change PIN"
          >
            <KeyRound size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div
            data-ocid="chats.loading_state"
            className="flex flex-col gap-3 p-4"
          >
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-12 h-12 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded mb-2 w-1/3" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : displayConvs.length === 0 ? (
          <div
            data-ocid="chats.empty_state"
            className="flex flex-col items-center justify-center h-64 gap-4 text-muted-foreground px-8 text-center"
          >
            <MessageCircle size={48} className="opacity-30" />
            <p className="text-sm">No conversations yet.</p>
            <p className="text-xs opacity-70">
              Tap the + button to start a new chat with a friend.
            </p>
          </div>
        ) : (
          <ul data-ocid="chats.list">
            {displayConvs.map((conv, idx) => (
              <motion.li
                key={conv.user.toText()}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                data-ocid={`chats.item.${idx + 1}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conv)}
                  className="flex items-center gap-4 w-full px-5 py-4 hover:bg-accent/50 transition-colors border-b border-border"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
                    style={{ background: getAvatarColor(conv.userName) }}
                  >
                    {conv.userName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground text-sm">
                        {conv.userName}
                      </span>
                      <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                        {formatTimestamp(conv.lastTimestamp)}
                      </span>
                    </div>
                    <p className="text-muted-foreground text-sm truncate mt-0.5">
                      {conv.lastMessage || "Start a conversation"}
                    </p>
                  </div>
                </button>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      <ChangePinModal
        open={changePinOpen}
        onClose={() => setChangePinOpen(false)}
      />
    </motion.div>
  );
}
