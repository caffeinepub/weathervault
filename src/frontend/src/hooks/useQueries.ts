import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { backendInterface as NewBackendInterface } from "../backend.d";
import type {
  ConversationSummary,
  DirectMessage,
  InviteCode,
  UserProfile,
  UserRole,
} from "../backend.d";
import { useActor } from "./useActor";

// Cast actor to the new backend interface that includes messaging APIs
function asNewActor(actor: unknown): NewBackendInterface {
  return actor as unknown as NewBackendInterface;
}

export function useMyConversations() {
  const { actor, isFetching } = useActor();
  return useQuery<ConversationSummary[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (!actor) return [];
      return asNewActor(actor).getMyConversations();
    },
    enabled: !!actor && !isFetching,
    staleTime: 5_000,
    refetchInterval: 5_000,
  });
}

export function useDirectMessages(otherUser: Principal | null) {
  const { actor, isFetching } = useActor();
  return useQuery<DirectMessage[]>({
    queryKey: ["messages", otherUser?.toText()],
    queryFn: async () => {
      if (!actor || !otherUser) return [];
      return asNewActor(actor).getDirectMessages(otherUser);
    },
    enabled: !!actor && !isFetching && !!otherUser,
    refetchInterval: 3_000,
  });
}

export function useSendDirectMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      recipient,
      content,
      attachmentUrl,
    }: {
      recipient: Principal;
      content: string;
      attachmentUrl: string | null;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return asNewActor(actor).sendDirectMessage(
        recipient,
        content,
        attachmentUrl,
      );
    },
    onSuccess: (_, { recipient }) => {
      queryClient.invalidateQueries({
        queryKey: ["messages", recipient.toText()],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useRegisterWithInvite() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inviteCode,
      username,
    }: {
      inviteCode: string;
      username: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await asNewActor(actor).registerWithInvite(
        inviteCode,
        username,
      );
      if (result.__kind__ === "err") throw new Error(result.err);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myProfile"] });
    },
  });
}

export function useAllUsers() {
  const { actor, isFetching } = useActor();
  return useQuery<Array<[Principal, UserProfile]>>({
    queryKey: ["allUsers"],
    queryFn: async () => {
      if (!actor) return [];
      return asNewActor(actor).getAllUsers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useMyProfile() {
  const { actor, isFetching } = useActor();
  return useQuery<UserProfile | null>({
    queryKey: ["myProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return asNewActor(actor).getMyProfile();
    },
    enabled: !!actor && !isFetching,
    retry: 0,
    staleTime: 30_000,
  });
}

export function useUserRole() {
  const { actor, isFetching } = useActor();
  return useQuery<UserRole>({
    queryKey: ["userRole"],
    queryFn: async () => {
      if (!actor) return "guest" as UserRole;
      return asNewActor(actor).getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return asNewActor(actor).isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateInviteCode() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      if (!actor) throw new Error("Actor not ready");
      return asNewActor(actor).createInviteCode(code);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inviteCodes"] });
    },
  });
}

export function useInviteCodes() {
  const { actor, isFetching } = useActor();
  return useQuery<InviteCode[]>({
    queryKey: ["inviteCodes"],
    queryFn: async () => {
      if (!actor) return [];
      return asNewActor(actor).getInviteCodes();
    },
    enabled: !!actor && !isFetching,
  });
}

const PIN_STORAGE_KEY = "wv_pin";
const DEFAULT_PIN = "2613";

export function useVerifyPin() {
  return useMutation({
    mutationFn: async (pin: string) => {
      const stored = localStorage.getItem(PIN_STORAGE_KEY) ?? DEFAULT_PIN;
      return pin === stored;
    },
  });
}

export function useChangePin() {
  return useMutation({
    mutationFn: async ({
      oldPin,
      newPin,
    }: { oldPin: string; newPin: string }) => {
      const stored = localStorage.getItem(PIN_STORAGE_KEY) ?? DEFAULT_PIN;
      if (oldPin !== stored) throw new Error("Incorrect current PIN");
      localStorage.setItem(PIN_STORAGE_KEY, newPin);
      return { __kind__: "ok" as const, ok: null };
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
