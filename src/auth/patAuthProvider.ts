import * as vscode from "vscode";
import { TokenStore } from "./tokenStore";
import { AuthMethod, AuthProvider, AuthSession } from "./types";

export class PatAuthProvider implements AuthProvider {
    private readonly tokenStore: TokenStore;

    constructor(tokenStore: TokenStore) {
        this.tokenStore = tokenStore;
    }

    private toSession(token: string): AuthSession {
        return {
            method: "pat",
            accessToken: token,
            authorizationHeader: `Basic ${Buffer.from(`:${token}`).toString("base64")}`,
        };
    }

    async getSession(): Promise<AuthSession | undefined> {
        const token = await this.tokenStore.getPat();
        return token ? this.toSession(token) : undefined;
    }

    async getAccessToken(): Promise<string | undefined> {
        const session = await this.getSession();
        return session?.accessToken;
    }

    async getAuthorizationHeader(): Promise<string | undefined> {
        const session = await this.getSession();
        return session?.authorizationHeader;
    }

    async getCurrentMethod(): Promise<AuthMethod | undefined> {
        const session = await this.getSession();
        return session?.method;
    }

    async ensureSignedIn(): Promise<AuthSession | undefined> {
        const existing = await this.getSession();
        if (existing) {
            return existing;
        }

        const token = await vscode.window.showInputBox({
            prompt: "Enter Azure DevOps Personal Access Token",
            ignoreFocusOut: true,
            password: true,
        });

        if (!token) {
            return undefined;
        }

        await this.tokenStore.setPat(token);
        return this.toSession(token);
    }

    async signOut(method?: AuthMethod): Promise<void> {
        if (method && method !== "pat") {
            return;
        }
        await this.tokenStore.clearPat();
    }
}
