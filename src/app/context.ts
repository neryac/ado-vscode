import * as vscode from "vscode";
import { AdoProject } from "../ado-client/types";
import { PatAuthProvider } from "../auth/patAuthProvider";
import { CompositeAuthProvider } from "../auth/compositeAuthProvider";
import { InteractiveAuthProvider } from "../auth/interactiveAuthProvider";
import { SecretStorageTokenStore } from "../auth/tokenStore";
import { AuthProvider } from "../auth/types";
import { AdoClient } from "../ado-client/adoClient";
import { AppConfig, getAppConfig } from "../common/config";
import { FeatureFlags, getFeatureFlags } from "../common/featureFlags";
import { SessionState, createSessionState } from "../state/sessionState";

export interface AppContext {
    extensionContext: vscode.ExtensionContext;
    config: AppConfig;
    flags: FeatureFlags;
    auth: AuthProvider;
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
    const patAuth = new PatAuthProvider(tokenStore);
    const interactiveAuth = new InteractiveAuthProvider(config.interactiveScopes);
    const auth = new CompositeAuthProvider(interactiveAuth, patAuth);
    const adoClient = new AdoClient(config, auth);
    const session = createSessionState();

    const logInfo = (message: string): void => {
        output.appendLine(`[info] ${message}`);
    };

    logInfo(
        `Loaded configuration: baseUrl=${config.baseUrl}, telemetry=${String(config.telemetryEnabled)}`,
    );

    const resolveDefaultProjectAtStartup = async (): Promise<void> => {
        if (!config.defaultProject || session.selectedProject) {
            return;
        }

        try {
            const authSession = await auth.getSession();
            if (!authSession) {
                return;
            }

            const projects = await adoClient.getProjects();
            const selectedProject = projects.value.find(
                (project: AdoProject) =>
                    project.name.localeCompare(config.defaultProject, undefined, {
                        sensitivity: "accent",
                    }) === 0,
            );

            if (!selectedProject) {
                logInfo(
                    `Configured default project '${config.defaultProject}' was not found or not accessible.`,
                );
                return;
            }

            session.selectedProject = selectedProject;
            logInfo(`Default project selected from settings: ${selectedProject.name}`);
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            logInfo(`Default project selection skipped: ${message}`);
        }
    };

    void resolveDefaultProjectAtStartup();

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
