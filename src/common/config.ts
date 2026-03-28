import * as vscode from "vscode";
import { AuthMethod } from "../auth/types";
import { resolveInteractiveScopes } from "./authConfig";

export interface AppConfig {
    baseUrl: string;
    organization: string;
    defaultProject: string;
    telemetryEnabled: boolean;
    authPreferredMethod: AuthMethod;
    interactiveScopes: string[];
}

const CONFIG_SECTION = "ado";

export function getAppConfig(): AppConfig {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const configuredScopes = config.get<string[]>("auth.microsoftScopes", []);
    const interactiveScopes = resolveInteractiveScopes(configuredScopes);

    return {
        baseUrl: config.get<string>("baseUrl", "https://dev.azure.com"),
        organization: config.get<string>("organization", ""),
        defaultProject: config.get<string>("defaultProject", ""),
        telemetryEnabled: config.get<boolean>("telemetry.enabled", false),
        authPreferredMethod: config.get<AuthMethod>(
            "auth.preferredMethod",
            "interactive",
        ),
        interactiveScopes,
    };
}
