import { strict as assert } from "assert";
import { CompositeAuthProvider } from "../../auth/compositeAuthProvider";
import { AuthMethod, AuthProvider, AuthSession } from "../../auth/types";

class FakeAuthProvider implements AuthProvider {
    constructor(private session: AuthSession | undefined) {}

    async getSession(): Promise<AuthSession | undefined> {
        return this.session;
    }

    async ensureSignedIn(
        preferredMethod?: AuthMethod,
    ): Promise<AuthSession | undefined> {
        if (preferredMethod && this.session && this.session.method !== preferredMethod) {
            return undefined;
        }

        return this.session;
    }

    async getAccessToken(): Promise<string | undefined> {
        return this.session?.accessToken;
    }

    async getAuthorizationHeader(): Promise<string | undefined> {
        return this.session?.authorizationHeader;
    }

    async getCurrentMethod(): Promise<AuthMethod | undefined> {
        return this.session?.method;
    }

    async signOut(method?: AuthMethod): Promise<void> {
        if (!method || (this.session && this.session.method === method)) {
            this.session = undefined;
        }
    }
}

describe("auth providers", () => {
    it("CompositeAuthProvider prefers interactive session over PAT", async () => {
        const interactive = new FakeAuthProvider({
            method: "interactive",
            accessToken: "interactive-token",
            authorizationHeader: "Bearer interactive-token",
        });
        const pat = new FakeAuthProvider({
            method: "pat",
            accessToken: "pat-token",
            authorizationHeader: `Basic ${Buffer.from(":pat-token").toString("base64")}`,
        });

        const composite = new CompositeAuthProvider(interactive, pat);
        const session = await composite.getSession();

        assert.equal(session?.method, "interactive");
        assert.equal(session?.authorizationHeader, "Bearer interactive-token");
    });

    it("CompositeAuthProvider falls back to PAT when interactive is unavailable", async () => {
        const interactive = new FakeAuthProvider(undefined);
        const pat = new FakeAuthProvider({
            method: "pat",
            accessToken: "pat-token",
            authorizationHeader: `Basic ${Buffer.from(":pat-token").toString("base64")}`,
        });

        const composite = new CompositeAuthProvider(interactive, pat);
        const session = await composite.ensureSignedIn();

        assert.equal(session?.method, "pat");
        assert.equal(session?.accessToken, "pat-token");
    });
});

