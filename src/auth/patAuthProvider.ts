import * as vscode from "vscode";
import { TokenStore } from "./tokenStore";

export interface AuthProvider {
    getAccessToken(): Promise<string | undefined>;
    ensureSignedIn(): Promise<string | undefined>;
    signOut(): Promise<void>;
}

export class PatAuthProvider implements AuthProvider {
    private readonly tokenStore: TokenStore;

    constructor(tokenStore: TokenStore) {
        this.tokenStore = tokenStore;
    }

    async getAccessToken(): Promise<string | undefined> {
        return this.tokenStore.getPat();
    }

    async ensureSignedIn(): Promise<string | undefined> {
        const existing = await this.getAccessToken();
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
        return token;
    }

    async signOut(): Promise<void> {
        await this.tokenStore.clearPat();
    }
}
