import * as vscode from "vscode";
import { PatAuthProvider } from "../auth/patAuthProvider";
import { SecretStorageTokenStore } from "../auth/tokenStore";
import { AdoClient } from "../ado-client/adoClient";
import { AppConfig, getAppConfig } from "../common/config";
import { FeatureFlags, getFeatureFlags } from "../common/featureFlags";
import { SessionState, createSessionState } from "../state/sessionState";

export interface AppContext {
    extensionContext: vscode.ExtensionContext;
    config: AppConfig;
    flags: FeatureFlags;
    auth: PatAuthProvider;
    adoClient: AdoClient;
    session: SessionState;
    output: vscode.OutputChannel;
    logInfo: (message: string) => void;
}

export function createAppContext(
    extensionContext: vscode.ExtensionContext,
): AppContext {
    const config = getAppConfig();
    const flags = getFeatureFlags();
    const output = vscode.window.createOutputChannel("Azure DevOps");
    const tokenStore = new SecretStorageTokenStore(extensionContext.secrets);
    const auth = new PatAuthProvider(tokenStore);
    const adoClient = new AdoClient(config, auth);
    const session = createSessionState();

    const logInfo = (message: string): void => {
        output.appendLine(`[info] ${message}`);
    };

    logInfo(
        `Loaded configuration: baseUrl=${config.baseUrl}, telemetry=${String(config.telemetryEnabled)}`,
    );

    return {
        extensionContext,
        config,
        flags,
        auth,
        adoClient,
        session,
        output,
        logInfo,
    };
}
