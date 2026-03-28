import * as vscode from "vscode";
import { AppContext } from "../app/context";

let workItemsProviderRef: WorkItemsProvider | undefined;
let pullRequestsProviderRef: PullRequestsProvider | undefined;
let pipelinesProviderRef: PipelinesProvider | undefined;

class PlaceholderProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private readonly label: string;

    constructor(label: string) {
        this.label = label;
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<vscode.TreeItem[]> {
        return [
            new vscode.TreeItem(
                `${this.label} integration will be added in upcoming commits.`,
            ),
        ];
    }
}

class WorkItemTreeItem extends vscode.TreeItem {
    constructor(
        public readonly idValue: number,
        title: string,
        state: string,
        type: string,
    ) {
        super(`#${idValue} ${title}`, vscode.TreeItemCollapsibleState.None);
        this.description = `${type} · ${state}`;
        this.contextValue = "workItem";
        this.iconPath = new vscode.ThemeIcon("issues");
        this.command = {
            command: "ado.openWorkItem",
            title: "Open Work Item",
            arguments: [idValue],
        };
    }
}

class WorkItemsProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private readonly app: AppContext;
    private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<
        vscode.TreeItem | undefined | null | void
    >();
    readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

    constructor(app: AppContext) {
        this.app = app;
    }

    refresh(): void {
        this.onDidChangeTreeDataEmitter.fire();
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<vscode.TreeItem[]> {
        const { session, auth, adoClient } = this.app;

        if (!session.selectedProject) {
            return [
                new vscode.TreeItem(
                    "Select a project first (Azure DevOps: Select Project)",
                ),
            ];
        }

        if (!session.selectedQuery) {
            return [
                new vscode.TreeItem(
                    "Select a Work Item query first (Azure DevOps: Select Work Item Query)",
                ),
            ];
        }

        const token = await auth.getAccessToken();
        if (!token) {
            return [
                new vscode.TreeItem("Run Azure DevOps: Setup to authenticate"),
            ];
        }

        try {
            const wiql = await adoClient.runQueryById(
                session.selectedProject.name,
                session.selectedQuery.id,
            );
            const ids = wiql.workItems.map((item) => item.id);
            const workItems = await adoClient.getWorkItems(
                session.selectedProject.name,
                ids,
            );

            if (workItems.length === 0) {
                return [
                    new vscode.TreeItem(
                        "No work items returned for selected query",
                    ),
                ];
            }

            return workItems.map((workItem) => {
                const fields = workItem.fields;
                const title = String(fields["System.Title"] ?? "Untitled");
                const state = String(fields["System.State"] ?? "Unknown");
                const type = String(
                    fields["System.WorkItemType"] ?? "Work Item",
                );

                return new WorkItemTreeItem(workItem.id, title, state, type);
            });
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            return [
                new vscode.TreeItem(`Failed to load work items: ${message}`),
            ];
        }
    }
}

class PullRequestTreeItem extends vscode.TreeItem {
    constructor(
        public readonly pullRequestId: number,
        title: string,
        status: string,
    ) {
        super(
            `#${pullRequestId} ${title}`,
            vscode.TreeItemCollapsibleState.None,
        );
        this.description = status;
        this.contextValue = "pullRequest";
        this.iconPath = new vscode.ThemeIcon("git-pull-request");
        this.command = {
            command: "ado.openPullRequest",
            title: "Open Pull Request",
            arguments: [pullRequestId],
        };
    }
}

class PullRequestsProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private readonly app: AppContext;
    private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<
        vscode.TreeItem | undefined | null | void
    >();
    readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

    constructor(app: AppContext) {
        this.app = app;
    }

    refresh(): void {
        this.onDidChangeTreeDataEmitter.fire();
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<vscode.TreeItem[]> {
        const { session, auth, adoClient } = this.app;

        if (!session.selectedProject) {
            return [
                new vscode.TreeItem(
                    "Select a project first (Azure DevOps: Select Project)",
                ),
            ];
        }

        if (!session.selectedRepository) {
            return [
                new vscode.TreeItem(
                    "Select a repository first (Azure DevOps: Select Repository)",
                ),
            ];
        }

        const token = await auth.getAccessToken();
        if (!token) {
            return [
                new vscode.TreeItem("Run Azure DevOps: Setup to authenticate"),
            ];
        }

        try {
            const response = await adoClient.getPullRequests(
                session.selectedProject.name,
                session.selectedRepository.id,
            );

            if (response.value.length === 0) {
                return [
                    new vscode.TreeItem(
                        "No active pull requests for selected repository",
                    ),
                ];
            }

            return response.value.map(
                (pr) =>
                    new PullRequestTreeItem(
                        pr.pullRequestId,
                        pr.title,
                        pr.status,
                    ),
            );
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            return [
                new vscode.TreeItem(`Failed to load pull requests: ${message}`),
            ];
        }
    }
}

class PipelineTreeItem extends vscode.TreeItem {
    constructor(
        public readonly pipelineId: number,
        name: string,
        folder?: string,
    ) {
        super(name, vscode.TreeItemCollapsibleState.None);
        this.description = folder;
        this.contextValue = "pipeline";
        this.iconPath = new vscode.ThemeIcon("run-all");
        this.command = {
            command: "ado.openPipeline",
            title: "Open Pipeline",
            arguments: [pipelineId],
        };
    }
}

class PipelinesProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private readonly app: AppContext;
    private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<
        vscode.TreeItem | undefined | null | void
    >();
    readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

    constructor(app: AppContext) {
        this.app = app;
    }

    refresh(): void {
        this.onDidChangeTreeDataEmitter.fire();
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<vscode.TreeItem[]> {
        const { session, auth, adoClient } = this.app;

        if (!session.selectedProject) {
            return [
                new vscode.TreeItem(
                    "Select a project first (Azure DevOps: Select Project)",
                ),
            ];
        }

        const token = await auth.getAccessToken();
        if (!token) {
            return [
                new vscode.TreeItem("Run Azure DevOps: Setup to authenticate"),
            ];
        }

        try {
            const response = await adoClient.getPipelines(
                session.selectedProject.name,
            );
            if (response.value.length === 0) {
                return [
                    new vscode.TreeItem(
                        "No pipelines found for selected project",
                    ),
                ];
            }

            return response.value.map(
                (pipeline) =>
                    new PipelineTreeItem(
                        pipeline.id,
                        pipeline.name,
                        pipeline.folder,
                    ),
            );
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            return [
                new vscode.TreeItem(`Failed to load pipelines: ${message}`),
            ];
        }
    }
}

export function refreshWorkItemsView(): void {
    workItemsProviderRef?.refresh();
}

export function refreshPullRequestsView(): void {
    pullRequestsProviderRef?.refresh();
}

export function refreshPipelinesView(): void {
    pipelinesProviderRef?.refresh();
}

export function registerViews(app: AppContext): void {
    const { extensionContext: context, flags } = app;

    if (flags.enableWorkItems) {
        workItemsProviderRef = new WorkItemsProvider(app);
        const workItems = vscode.window.createTreeView("ado.workItems", {
            treeDataProvider: workItemsProviderRef,
        });
        context.subscriptions.push(workItems);
    }

    if (flags.enablePullRequests) {
        pullRequestsProviderRef = new PullRequestsProvider(app);
        const pullRequests = vscode.window.createTreeView("ado.pullRequests", {
            treeDataProvider: pullRequestsProviderRef,
        });
        context.subscriptions.push(pullRequests);
    }

    if (flags.enablePipelines) {
        pipelinesProviderRef = new PipelinesProvider(app);
        const pipelines = vscode.window.createTreeView("ado.pipelines", {
            treeDataProvider: pipelinesProviderRef,
        });
        context.subscriptions.push(pipelines);
    }
}
