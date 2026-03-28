import * as vscode from "vscode";

export interface FeatureFlags {
    enableWorkItems: boolean;
    enablePullRequests: boolean;
    enablePipelines: boolean;
    enableVerboseLogs: boolean;
}

export function getFeatureFlags(): FeatureFlags {
    const config = vscode.workspace.getConfiguration("ado");

    return {
        enableWorkItems: config.get<boolean>("features.workItems", true),
        enablePullRequests: config.get<boolean>("features.pullRequests", true),
        enablePipelines: config.get<boolean>("features.pipelines", true),
        enableVerboseLogs: config.get<boolean>("features.verboseLogs", false),
    };
}
