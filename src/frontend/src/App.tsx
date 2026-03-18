import { Toaster } from "@/components/ui/sonner";
import { AnimatePresence } from "motion/react";
import { useState } from "react";
import type { Conversation } from "./backend.d";
import ChatListScreen from "./screens/ChatListScreen";
import ChatThreadScreen from "./screens/ChatThreadScreen";
import PinScreen from "./screens/PinScreen";
import WeatherScreen from "./screens/WeatherScreen";

type Screen = "weather" | "pin" | "chats" | "thread";

export default function App() {
  const [screen, setScreen] = useState<Screen>("weather");
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);

  function handlePrivateAccess() {
    setScreen("pin");
  }

  function handlePinSuccess() {
    setScreen("chats");
  }

  function handleSelectConversation(conv: Conversation) {
    setSelectedConv(conv);
    setScreen("thread");
  }

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      <Toaster />

      {/* Weather is always rendered beneath other screens */}
      <WeatherScreen onPrivateAccess={handlePrivateAccess} />

      <AnimatePresence>
        {screen === "pin" && (
          <PinScreen
            key="pin"
            onSuccess={handlePinSuccess}
            onBack={() => setScreen("weather")}
          />
        )}

        {screen === "chats" && (
          <ChatListScreen
            key="chats"
            onBack={() => setScreen("weather")}
            onSelectConversation={handleSelectConversation}
          />
        )}

        {screen === "thread" && selectedConv && (
          <ChatThreadScreen
            key="thread"
            conversation={selectedConv}
            onBack={() => setScreen("chats")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
