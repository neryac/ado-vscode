import * as vscode from "vscode";

const PAT_SECRET_KEY = "ado.pat";

export interface TokenStore {
    getPat(): Promise<string | undefined>;
    setPat(token: string): Promise<void>;
    clearPat(): Promise<void>;
}

export class SecretStorageTokenStore implements TokenStore {
    private readonly secrets: vscode.SecretStorage;

    constructor(secrets: vscode.SecretStorage) {
        this.secrets = secrets;
    }

    async getPat(): Promise<string | undefined> {
        return this.secrets.get(PAT_SECRET_KEY);
    }

    async setPat(token: string): Promise<void> {
        await this.secrets.store(PAT_SECRET_KEY, token);
    }

    async clearPat(): Promise<void> {
        await this.secrets.delete(PAT_SECRET_KEY);
    }
}
