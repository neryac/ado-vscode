import * as vscode from "vscode";
import { createAppContext } from "./app/context";
import { registerCommands } from "./platform/commands";
import { registerViews } from "./platform/views";

export async function activate(
    context: vscode.ExtensionContext,
): Promise<void> {
    const app = createAppContext(context);
    context.subscriptions.push(app.output);

    registerCommands(app);
    registerViews(app);

    app.logInfo("Extension activated");
}

export function deactivate(): void {
    // no-op for initial scaffold
}
