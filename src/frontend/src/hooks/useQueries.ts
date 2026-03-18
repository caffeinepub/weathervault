import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Conversation, Message } from "../backend.d";
import { useActor } from "./useActor";

export function useConversations() {
  const { actor, isFetching } = useActor();
  return useQuery<Conversation[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getConversations();
    },
    enabled: !!actor && !isFetching,
    staleTime: 10_000,
  });
}

export function useMessages(conversationId: string | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Message[]>({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      if (!actor || !conversationId) return [];
      return actor.getMessages(conversationId);
    },
    enabled: !!actor && !isFetching && !!conversationId,
    refetchInterval: 3000,
  });
}

export function useSendMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conversationId,
      content,
    }: {
      conversationId: string;
      content: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.sendMessage(conversationId, "Me", content);
    },
    onSuccess: (_, { conversationId }) => {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useVerifyPin() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async (pin: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.verifyPin(pin);
    },
  });
}

export function useChangePin() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      oldPin,
      newPin,
    }: {
      oldPin: string;
      newPin: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.changePin(oldPin, newPin);
      if (result.__kind__ === "err") {
        throw new Error(result.err);
      }
      return result;
    },
  });
}

export function useFetchWeather(lat: number | null, lon: number | null) {
  const { actor, isFetching } = useActor();
  return useQuery<string>({
    queryKey: ["weather", lat, lon],
    queryFn: async () => {
      if (!actor || lat === null || lon === null) return "";
      return actor.fetchWeather(lat, lon);
    },
    enabled: !!actor && !isFetching && lat !== null && lon !== null,
    staleTime: 300_000,
    retry: 1,
  });
}
