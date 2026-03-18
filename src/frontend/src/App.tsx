import { Toaster } from "@/components/ui/sonner";
import type { Principal } from "@icp-sdk/core/principal";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { ConversationSummary } from "./backend.d";
import { useActor } from "./hooks/useActor";
import { useIsAdmin, useMyProfile } from "./hooks/useQueries";
import ChatListScreen from "./screens/ChatListScreen";
import ChatThreadScreen from "./screens/ChatThreadScreen";
import InviteManagementScreen from "./screens/InviteManagementScreen";
import NewConversationScreen from "./screens/NewConversationScreen";
import PinScreen from "./screens/PinScreen";
import RegisterScreen from "./screens/RegisterScreen";
import WeatherScreen from "./screens/WeatherScreen";

type AppScreen = "weather" | "pin" | "chat";
type ChatScreen =
  | "gate"
  | "register"
  | "chats"
  | "thread"
  | "newConversation"
  | "inviteManagement";

function ChatGate({ onExit }: { onExit: () => void }) {
  const [chatScreen, setChatScreen] = useState<ChatScreen>("gate");
  const [selectedConv, setSelectedConv] = useState<ConversationSummary | null>(
    null,
  );
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  // Track actor state explicitly so we know when the backend connection is ready.
  // React Query v5 returns isLoading=false for disabled queries, so we must
  // check actorFetching ourselves to avoid jumping to RegisterScreen too early.
  const { actor, isFetching: actorFetching } = useActor();

  const {
    data: profile,
    isError: profileError,
    isFetched: profileFetched,
  } = useMyProfile();
  const { data: isAdmin } = useIsAdmin();

  // Loading = actor still initialising OR actor ready but profile not fetched yet
  const isLoading = actorFetching || (!!actor && !profileFetched);

  // Transition gate -> chats once profile confirms the user is registered
  useEffect(() => {
    if (
      !isLoading &&
      !profileError &&
      profile != null &&
      chatScreen === "gate"
    ) {
      setChatScreen("chats");
    }
  }, [profile, isLoading, profileError, chatScreen]);

  // Safety timeout: show Go Back option if loading exceeds 10 seconds
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setLoadingTimeout(true), 10_000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  if (isLoading && chatScreen === "gate") {
    if (loadingTimeout) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex items-center justify-center"
          style={{
            background:
              "linear-gradient(160deg, oklch(0.25 0.12 240) 0%, oklch(0.20 0.14 290) 100%)",
          }}
        >
          <div className="flex flex-col items-center gap-4 text-center px-8">
            <p className="text-white/80 text-base">
              Taking longer than expected.
            </p>
            <p className="text-white/50 text-sm">
              Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-2 px-6 py-2 rounded-full bg-white/20 text-white text-sm hover:bg-white/30 transition-colors"
              data-ocid="chatgate.cancel_button"
            >
              Go Back
            </button>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 flex items-center justify-center"
        style={{
          background:
            "linear-gradient(160deg, oklch(0.25 0.12 240) 0%, oklch(0.20 0.14 290) 100%)",
        }}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-white/30 border-t-white animate-spin" />
          <p className="text-white/60 text-sm">Loading...</p>
        </div>
      </motion.div>
    );
  }

  // Loading done and no profile found -> show registration
  if ((profile == null || profileError) && chatScreen === "gate") {
    return (
      <RegisterScreen
        onSuccess={() => setChatScreen("chats")}
        onBack={onExit}
      />
    );
  }

  // Still transitioning (useEffect hasn't fired yet)
  if (chatScreen === "gate") return null;

  function handleSelectConversation(conv: ConversationSummary) {
    setSelectedConv(conv);
    setChatScreen("thread");
  }

  function handleStartConversation(user: Principal, userName: string) {
    setSelectedConv({
      user,
      userName,
      lastMessage: "",
      lastTimestamp: BigInt(0),
    });
    setChatScreen("thread");
  }

  return (
    <AnimatePresence mode="wait">
      {chatScreen === "chats" && (
        <ChatListScreen
          key="chats"
          onBack={onExit}
          onSelectConversation={handleSelectConversation}
          onNewConversation={() => setChatScreen("newConversation")}
          onOpenInviteManagement={() => setChatScreen("inviteManagement")}
          isAdmin={!!isAdmin}
        />
      )}
      {chatScreen === "thread" && selectedConv && (
        <ChatThreadScreen
          key="thread"
          otherUser={selectedConv.user}
          userName={selectedConv.userName}
          onBack={() => setChatScreen("chats")}
        />
      )}
      {chatScreen === "newConversation" && (
        <NewConversationScreen
          key="newConversation"
          onBack={() => setChatScreen("chats")}
          onStartConversation={handleStartConversation}
        />
      )}
      {chatScreen === "inviteManagement" && (
        <InviteManagementScreen
          key="inviteManagement"
          onBack={() => setChatScreen("chats")}
        />
      )}
      {chatScreen === "register" && (
        <RegisterScreen
          key="register"
          onSuccess={() => setChatScreen("chats")}
          onBack={onExit}
        />
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>("weather");

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      <Toaster />
      <WeatherScreen onPrivateAccess={() => setScreen("pin")} />

      <AnimatePresence>
        {screen === "pin" && (
          <PinScreen
            key="pin"
            onSuccess={() => setScreen("chat")}
            onBack={() => setScreen("weather")}
          />
        )}
        {screen === "chat" && (
          <ChatGate key="chatGate" onExit={() => setScreen("weather")} />
        )}
      </AnimatePresence>
    </div>
  );
}
