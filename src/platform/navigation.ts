export function normalizeBaseUrl(baseUrl: string): string {
    return baseUrl.replace(/\/$/, "");
}

export function buildWorkItemUrl(
    baseUrl: string,
    organization: string,
    projectName: string,
    workItemId: number,
): string {
    return `${normalizeBaseUrl(baseUrl)}/${organization}/${projectName}/_workitems/edit/${workItemId}`;
}

export function buildPullRequestUrl(
    baseUrl: string,
    organization: string,
    projectName: string,
    repositoryName: string,
    pullRequestId: number,
): string {
    return `${normalizeBaseUrl(baseUrl)}/${organization}/${projectName}/_git/${repositoryName}/pullrequest/${pullRequestId}`;
}

export function buildPipelineUrl(
    baseUrl: string,
    organization: string,
    projectName: string,
    pipelineId: number,
): string {
    return `${normalizeBaseUrl(baseUrl)}/${organization}/${projectName}/_build?definitionId=${pipelineId}`;
}

export function getMissingPullRequestContextMessage(
    hasProject: boolean,
    hasRepository: boolean,
): string | undefined {
    if (!hasProject || !hasRepository) {
        return "Select project and repository before opening a pull request.";
    }

    return undefined;
}

