import * as vscode from "vscode";

export interface AppConfig {
    baseUrl: string;
    organization: string;
    telemetryEnabled: boolean;
}

const CONFIG_SECTION = "ado";

export function getAppConfig(): AppConfig {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);

    return {
        baseUrl: config.get<string>("baseUrl", "https://dev.azure.com"),
        organization: config.get<string>("organization", ""),
        telemetryEnabled: config.get<boolean>("telemetry.enabled", false),
    };
}
