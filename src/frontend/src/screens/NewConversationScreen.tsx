import type { Principal } from "@icp-sdk/core/principal";
import { ArrowLeft, MessageCircle, Search } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useAllUsers } from "../hooks/useQueries";

interface NewConversationScreenProps {
  onBack: () => void;
  onStartConversation: (user: Principal, userName: string) => void;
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

export default function NewConversationScreen({
  onBack,
  onStartConversation,
}: NewConversationScreenProps) {
  const [search, setSearch] = useState("");
  const { data: users, isLoading } = useAllUsers();

  const filtered = (users ?? []).filter(([, profile]) =>
    profile.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="new_conversation.page"
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      <div
        className="flex items-center gap-3 px-5 pt-12 pb-4"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
        }}
      >
        <button
          type="button"
          data-ocid="new_conversation.close_button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-white font-bold text-xl">New Chat</h1>
      </div>

      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 bg-muted rounded-xl px-4 py-2.5">
          <Search size={16} className="text-muted-foreground flex-shrink-0" />
          <input
            data-ocid="new_conversation.search_input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div
            data-ocid="new_conversation.loading_state"
            className="flex flex-col gap-3 p-4"
          >
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-12 h-12 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            data-ocid="new_conversation.empty_state"
            className="flex flex-col items-center justify-center h-64 gap-4 text-muted-foreground"
          >
            <MessageCircle size={48} className="opacity-30" />
            <p className="text-sm">
              {search ? "No friends found" : "No friends available yet"}
            </p>
          </div>
        ) : (
          <ul>
            {filtered.map(([principal, profile], idx) => (
              <motion.li
                key={principal.toText()}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                data-ocid={`new_conversation.item.${idx + 1}`}
              >
                <button
                  type="button"
                  onClick={() => onStartConversation(principal, profile.name)}
                  className="flex items-center gap-4 w-full px-5 py-4 hover:bg-accent/50 transition-colors border-b border-border"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
                    style={{ background: getAvatarColor(profile.name) }}
                  >
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-foreground text-sm">
                    {profile.name}
                  </span>
                </button>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
