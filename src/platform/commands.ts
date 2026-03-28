import * as vscode from "vscode";
import { AppContext } from "../app/context";
import { AdoProject, AdoQuery } from "../ado-client/types";
import {
    buildPipelineUrl,
    buildPullRequestUrl,
    buildWorkItemUrl,
    getMissingPullRequestContextMessage,
} from "./navigation";
import {
    refreshPipelinesView,
    refreshPullRequestsView,
    refreshWorkItemsView,
} from "./views";

interface ProjectQuickPickItem extends vscode.QuickPickItem {
    project: AdoProject;
}

interface QueryQuickPickItem extends vscode.QuickPickItem {
    query: AdoQuery;
}

interface RepositoryQuickPickItem extends vscode.QuickPickItem {
    repository: {
        id: string;
        name: string;
    };
}

interface PullRequestLikeItem {
    pullRequestId: number;
}

export function registerCommands(app: AppContext): void {
    const {
        extensionContext: context,
        flags,
        config,
        logInfo,
        auth,
        adoClient,
        session,
    } = app;

    const selectProject = vscode.commands.registerCommand(
        "ado.selectProject",
        async () => {
            const token = await auth.ensureSignedIn();
            if (!token) {
                await vscode.window.showWarningMessage(
                    "Project selection cancelled: PAT was not provided.",
                );
                return;
            }

            try {
                const projects = await adoClient.getProjects();
                if (projects.count === 0) {
                    await vscode.window.showWarningMessage(
                        "No Azure DevOps projects were found.",
                    );
                    return;
                }

                const items: ProjectQuickPickItem[] = projects.value.map(
                    (project) => ({
                        label: project.name,
                        description: project.description,
                        project,
                    }),
                );

                const selected = await vscode.window.showQuickPick(items, {
                    placeHolder: "Select Azure DevOps project",
                    ignoreFocusOut: true,
                });

                if (!selected) {
                    return;
                }

                session.selectedProject = selected.project;
                session.selectedQuery = undefined;
                logInfo(`Selected project: ${selected.project.name}`);
                await vscode.window.showInformationMessage(
                    `Project selected: ${selected.project.name}`,
                );
                refreshWorkItemsView();
                refreshPullRequestsView();
                refreshPipelinesView();
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : "Unknown error";
                await vscode.window.showErrorMessage(
                    `Failed to load projects: ${message}`,
                );
            }
        },
    );

    const selectWorkItemQuery = vscode.commands.registerCommand(
        "ado.selectWorkItemQuery",
        async () => {
            if (!flags.enableWorkItems) {
                await vscode.window.showWarningMessage(
                    "Work Items feature is disabled by configuration.",
                );
                return;
            }

            const token = await auth.ensureSignedIn();
            if (!token) {
                await vscode.window.showWarningMessage(
                    "Query selection cancelled: PAT was not provided.",
                );
                return;
            }

            if (!session.selectedProject) {
                await vscode.window.showInformationMessage(
                    "Select a project first.",
                );
                await vscode.commands.executeCommand("ado.selectProject");
            }

            if (!session.selectedProject) {
                return;
            }

            try {
                const queryRoot = await adoClient.getQueriesByPath(
                    session.selectedProject.name,
                    "My Queries",
                );
                const queryItems: QueryQuickPickItem[] = (
                    queryRoot.children ?? []
                )
                    .filter((query) => !query.isFolder)
                    .map((query) => ({
                        label: query.name,
                        description: query.path,
                        query,
                    }));

                if (queryItems.length === 0) {
                    await vscode.window.showWarningMessage(
                        "No queries found under 'My Queries'.",
                    );
                    return;
                }

                const selected = await vscode.window.showQuickPick(queryItems, {
                    placeHolder: "Select Work Item query",
                    ignoreFocusOut: true,
                });

                if (!selected) {
                    return;
                }

                session.selectedQuery = selected.query;
                logInfo(`Selected query: ${selected.query.path}`);
                await vscode.window.showInformationMessage(
                    `Query selected: ${selected.query.name}`,
                );
                refreshWorkItemsView();
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : "Unknown error";
                await vscode.window.showErrorMessage(
                    `Failed to load queries: ${message}`,
                );
            }
        },
    );

    const setup = vscode.commands.registerCommand("ado.setup", async () => {
        logInfo("Setup command invoked");
        const token = await auth.ensureSignedIn();
        if (!token) {
            await vscode.window.showWarningMessage(
                "Setup cancelled: PAT was not provided.",
            );
            return;
        }

        try {
            const data = await adoClient.getConnectionData();
            const userName =
                data.authenticatedUser.customDisplayName ??
                data.authenticatedUser.providerDisplayName ??
                "user";
            await vscode.window.showInformationMessage(
                `Connected to Azure DevOps as ${userName}.`,
            );

            if (!config.organization) {
                await vscode.window.showWarningMessage(
                    "Set 'ado.organization' in VS Code settings to enable data queries.",
                );
            }
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            await vscode.window.showErrorMessage(
                `Connection validation failed: ${message}`,
            );
        }
    });

    const selectRepository = vscode.commands.registerCommand(
        "ado.selectRepository",
        async () => {
            if (!session.selectedProject) {
                await vscode.window.showInformationMessage(
                    "Select a project first.",
                );
                await vscode.commands.executeCommand("ado.selectProject");
            }

            if (!session.selectedProject) {
                return;
            }

            const token = await auth.ensureSignedIn();
            if (!token) {
                await vscode.window.showWarningMessage(
                    "Repository selection cancelled: PAT was not provided.",
                );
                return;
            }

            try {
                const repositories = await adoClient.getRepositories(
                    session.selectedProject.name,
                );

                if (repositories.value.length === 0) {
                    await vscode.window.showWarningMessage(
                        "No repositories found for selected project.",
                    );
                    return;
                }

                const items: RepositoryQuickPickItem[] = repositories.value.map(
                    (repo) => ({
                        label: repo.name,
                        description: repo.defaultBranch,
                        repository: {
                            id: repo.id,
                            name: repo.name,
                        },
                    }),
                );

                const selected = await vscode.window.showQuickPick(items, {
                    placeHolder: "Select Azure DevOps repository",
                    ignoreFocusOut: true,
                });

                if (!selected) {
                    return;
                }

                session.selectedRepository = selected.repository;
                logInfo(`Selected repository: ${selected.repository.name}`);
                await vscode.window.showInformationMessage(
                    `Repository selected: ${selected.repository.name}`,
                );
                refreshPullRequestsView();
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : "Unknown error";
                await vscode.window.showErrorMessage(
                    `Failed to load repositories: ${message}`,
                );
            }
        },
    );

    const openPullRequest = vscode.commands.registerCommand(
        "ado.openPullRequest",
        async (pullRequestId: number) => {
            const missingMessage = getMissingPullRequestContextMessage(
                Boolean(session.selectedProject),
                Boolean(session.selectedRepository),
            );
            if (missingMessage) {
                await vscode.window.showWarningMessage(
                    missingMessage,
                );
                return;
            }

            const project = session.selectedProject;
            const repository = session.selectedRepository;
            if (!project || !repository) {
                return;
            }

            if (!config.organization) {
                await vscode.window.showWarningMessage(
                    "Set 'ado.organization' in settings before opening pull requests.",
                );
                return;
            }

            const prUrl = buildPullRequestUrl(
                config.baseUrl,
                config.organization,
                project.name,
                repository.name,
                pullRequestId,
            );
            await vscode.env.openExternal(vscode.Uri.parse(prUrl));
        },
    );

    const openPipeline = vscode.commands.registerCommand(
        "ado.openPipeline",
        async (pipelineId: number) => {
            if (!session.selectedProject) {
                await vscode.window.showWarningMessage(
                    "Select a project before opening a pipeline.",
                );
                return;
            }

            if (!config.organization) {
                await vscode.window.showWarningMessage(
                    "Set 'ado.organization' in settings before opening pipelines.",
                );
                return;
            }

            const pipelineUrl = buildPipelineUrl(
                config.baseUrl,
                config.organization,
                session.selectedProject.name,
                pipelineId,
            );
            await vscode.env.openExternal(vscode.Uri.parse(pipelineUrl));
        },
    );

    const setPullRequestVote = async (
        item: PullRequestLikeItem,
        vote: number,
        label: string,
    ): Promise<void> => {
        if (!session.selectedProject || !session.selectedRepository) {
            await vscode.window.showWarningMessage(
                "Select project and repository before reviewing pull requests.",
            );
            return;
        }

        const token = await auth.ensureSignedIn();
        if (!token) {
            await vscode.window.showWarningMessage(
                `${label} cancelled: PAT was not provided.`,
            );
            return;
        }

        try {
            const connection = await adoClient.getConnectionData();
            const reviewerId = connection.authenticatedUser.id;

            await adoClient.setPullRequestVote(
                session.selectedProject.name,
                session.selectedRepository.id,
                item.pullRequestId,
                reviewerId,
                vote,
            );

            await vscode.window.showInformationMessage(
                `Pull request #${item.pullRequestId} updated: ${label}.`,
            );
            refreshPullRequestsView();
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            await vscode.window.showErrorMessage(
                `Failed to update pull request vote: ${message}`,
            );
        }
    };

    const pullRequestApprove = vscode.commands.registerCommand(
        "ado.pullRequestApprove",
        async (item: PullRequestLikeItem) => {
            await setPullRequestVote(item, 10, "Approved");
        },
    );

    const pullRequestWait = vscode.commands.registerCommand(
        "ado.pullRequestWait",
        async (item: PullRequestLikeItem) => {
            await setPullRequestVote(item, -5, "Waiting for author");
        },
    );

    const pullRequestReject = vscode.commands.registerCommand(
        "ado.pullRequestReject",
        async (item: PullRequestLikeItem) => {
            await setPullRequestVote(item, -10, "Rejected");
        },
    );

    const openWorkItem = vscode.commands.registerCommand(
        "ado.openWorkItem",
        async (workItemId: number) => {
            if (!session.selectedProject) {
                await vscode.window.showWarningMessage(
                    "Select a project before opening a work item.",
                );
                return;
            }

            if (!config.organization) {
                await vscode.window.showWarningMessage(
                    "Set 'ado.organization' in settings before opening work items.",
                );
                return;
            }

            const workItemUrl = buildWorkItemUrl(
                config.baseUrl,
                config.organization,
                session.selectedProject.name,
                workItemId,
            );
            await vscode.env.openExternal(vscode.Uri.parse(workItemUrl));
        },
    );

    const refreshWorkItems = vscode.commands.registerCommand(
        "ado.refreshWorkItems",
        async () => {
            if (!flags.enableWorkItems) {
                await vscode.window.showWarningMessage(
                    "Work Items feature is disabled by configuration.",
                );
                return;
            }

            logInfo(`Refreshing Work Items against ${config.baseUrl}`);
            refreshWorkItemsView();
            await vscode.window.showInformationMessage("Work Items refreshed.");
        },
    );

    const refreshPullRequests = vscode.commands.registerCommand(
        "ado.refreshPullRequests",
        async () => {
            if (!flags.enablePullRequests) {
                await vscode.window.showWarningMessage(
                    "Pull Requests feature is disabled by configuration.",
                );
                return;
            }

            logInfo(`Refreshing Pull Requests against ${config.baseUrl}`);
            refreshPullRequestsView();
            await vscode.window.showInformationMessage(
                "Pull Requests refreshed.",
            );
        },
    );

    const refreshPipelines = vscode.commands.registerCommand(
        "ado.refreshPipelines",
        async () => {
            if (!flags.enablePipelines) {
                await vscode.window.showWarningMessage(
                    "Pipelines feature is disabled by configuration.",
                );
                return;
            }

            logInfo(`Refreshing Pipelines against ${config.baseUrl}`);
            refreshPipelinesView();
            await vscode.window.showInformationMessage("Pipelines refreshed.");
        },
    );

    context.subscriptions.push(
        setup,
        openWorkItem,
        selectProject,
        selectWorkItemQuery,
        selectRepository,
        openPullRequest,
        openPipeline,
        pullRequestApprove,
        pullRequestWait,
        pullRequestReject,
        refreshWorkItems,
        refreshPullRequests,
        refreshPipelines,
    );
}
