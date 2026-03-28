import * as vscode from "vscode";
import { AuthMethod, AuthProvider, AuthSession } from "./types";

export class InteractiveAuthProvider implements AuthProvider {
    private readonly scopes: string[];

    constructor(scopes: string[]) {
        this.scopes = scopes;
    }

    private toSession(session: vscode.AuthenticationSession): AuthSession {
        return {
            method: "interactive",
            accessToken: session.accessToken,
            authorizationHeader: `Bearer ${session.accessToken}`,
            accountLabel: session.account.label,
        };
    }

    private async getMicrosoftSession(
        createIfNone: boolean,
    ): Promise<vscode.AuthenticationSession | undefined> {
        try {
            const session = await vscode.authentication.getSession(
                "microsoft",
                this.scopes,
                {
                    createIfNone,
                    silent: !createIfNone,
                },
            );
            return session;
        } catch {
            return undefined;
        }
    }

    async getSession(): Promise<AuthSession | undefined> {
        const session = await this.getMicrosoftSession(false);
        return session ? this.toSession(session) : undefined;
    }

    async ensureSignedIn(): Promise<AuthSession | undefined> {
        const session = await this.getMicrosoftSession(true);
        return session ? this.toSession(session) : undefined;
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

    async signOut(method?: AuthMethod): Promise<void> {
        if (method && method !== "interactive") {
            return;
        }

        try {
            await vscode.authentication.getSession("microsoft", this.scopes, {
                createIfNone: false,
                clearSessionPreference: true,
                silent: true,
            });
        } catch {
            // no-op
        }
    }
}

