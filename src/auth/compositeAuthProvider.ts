import { AuthMethod, AuthProvider, AuthSession } from "./types";

export class CompositeAuthProvider implements AuthProvider {
    private readonly interactiveAuth: AuthProvider;
    private readonly patAuth: AuthProvider;

    constructor(interactiveAuth: AuthProvider, patAuth: AuthProvider) {
        this.interactiveAuth = interactiveAuth;
        this.patAuth = patAuth;
    }

    async getSession(): Promise<AuthSession | undefined> {
        const interactiveSession = await this.interactiveAuth.getSession();
        if (interactiveSession) {
            return interactiveSession;
        }

        return this.patAuth.getSession();
    }

    async ensureSignedIn(
        preferredMethod?: AuthMethod,
    ): Promise<AuthSession | undefined> {
        if (preferredMethod === "interactive") {
            const interactiveSession =
                await this.interactiveAuth.ensureSignedIn("interactive");
            if (interactiveSession) {
                return interactiveSession;
            }

            return this.patAuth.ensureSignedIn("pat");
        }

        if (preferredMethod === "pat") {
            return this.patAuth.ensureSignedIn("pat");
        }

        const interactiveSession =
            await this.interactiveAuth.ensureSignedIn("interactive");
        if (interactiveSession) {
            return interactiveSession;
        }

        return this.patAuth.ensureSignedIn("pat");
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
        if (!method) {
            await Promise.all([
                this.interactiveAuth.signOut("interactive"),
                this.patAuth.signOut("pat"),
            ]);
            return;
        }

        if (method === "interactive") {
            await this.interactiveAuth.signOut("interactive");
            return;
        }

        await this.patAuth.signOut("pat");
    }
}

