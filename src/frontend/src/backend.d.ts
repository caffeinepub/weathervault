import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface UserProfile {
    name: string;
}
export interface DirectMessage {
    id: string;
    sender: Principal;
    recipient: Principal;
    content: string;
    attachmentUrl: string | null;
    timestamp: bigint;
}
export interface ConversationSummary {
    user: Principal;
    userName: string;
    lastMessage: string;
    lastTimestamp: bigint;
}
export interface InviteCode {
    code: string;
    created: bigint;
    used: boolean;
}
export interface http_header {
    value: string;
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    changePin(oldPin: string, newPin: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createInviteCode(code: string): Promise<void>;
    fetchWeather(lat: number, lon: number): Promise<string>;
    getAllUsers(): Promise<Array<[Principal, UserProfile]>>;
    getCallerUserRole(): Promise<UserRole>;
    getDirectMessages(otherUser: Principal): Promise<Array<DirectMessage>>;
    getInviteCodes(): Promise<Array<InviteCode>>;
    getMyConversations(): Promise<Array<ConversationSummary>>;
    getMyProfile(): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    registerWithInvite(inviteCode: string, username: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    sendDirectMessage(recipient: Principal, content: string, attachmentUrl: string | null): Promise<string>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateMyProfile(profile: UserProfile): Promise<void>;
    verifyPin(pinInput: string): Promise<boolean>;
    _caffeineStorageCreateCertificate(blobHash: string): Promise<{
        method: string;
        blob_hash: string;
    }>;
}
