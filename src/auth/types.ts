export type AuthMethod = "interactive" | "pat";

export interface AuthSession {
    method: AuthMethod;
    accessToken: string;
    authorizationHeader: string;
    accountLabel?: string;
}

export interface AuthProvider {
    getSession(): Promise<AuthSession | undefined>;
    ensureSignedIn(preferredMethod?: AuthMethod): Promise<AuthSession | undefined>;
    getAccessToken(): Promise<string | undefined>;
    getAuthorizationHeader(): Promise<string | undefined>;
    getCurrentMethod(): Promise<AuthMethod | undefined>;
    signOut(method?: AuthMethod): Promise<void>;
}

