import axios, {
    AxiosError,
    AxiosInstance,
    InternalAxiosRequestConfig,
} from "axios";
import { AppConfig } from "../common/config";
import {
    AdoConnectionData,
    AdoProjectListResponse,
    AdoPullRequestListResponse,
    AdoPipelineListResponse,
    AdoQuery,
    AdoRepositoryListResponse,
    AdoWiqlResult,
    AdoWorkItem,
    AdoWorkItemListResponse,
} from "./types";

export interface AdoClientAuthProvider {
    getAuthorizationHeader(): Promise<string | undefined>;
}

export function buildAdoBaseUrl(baseUrl: string, organization: string): string {
    return `${baseUrl.replace(/\/$/, "")}/${organization}`;
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetriableError(error: AxiosError): boolean {
    const status = error.response?.status;
    return (
        error.code === "ECONNRESET" ||
        error.code === "ETIMEDOUT" ||
        (status !== undefined && status >= 500)
    );
}

export class AdoClient {
    private readonly http: AxiosInstance;
    private readonly organization: string;

    constructor(config: AppConfig, authProvider: AdoClientAuthProvider) {
        this.organization = config.organization;

        this.http = axios.create({
            baseURL: buildAdoBaseUrl(config.baseUrl, config.organization),
            timeout: 15000,
        });

        this.http.interceptors.request.use(
            async (request: InternalAxiosRequestConfig) => {
                const authorizationHeader =
                    await authProvider.getAuthorizationHeader();
                if (authorizationHeader) {
                    request.headers.Authorization = authorizationHeader;
                }
                return request;
            },
        );

        this.http.interceptors.response.use(
            undefined,
            async (error: AxiosError) => {
                const request = error.config as
                    | (InternalAxiosRequestConfig & { _retryCount?: number })
                    | undefined;
                if (!request || !isRetriableError(error)) {
                    throw error;
                }

                request._retryCount = (request._retryCount ?? 0) + 1;
                if (request._retryCount > 3) {
                    throw error;
                }

                await delay(request._retryCount * 500);
                return this.http(request);
            },
        );
    }

    async getConnectionData(): Promise<AdoConnectionData> {
        const response = await this.http.get<AdoConnectionData>(
            "/_apis/ConnectionData",
            {
                params: { "api-version": "7.1" },
            },
        );
        return response.data;
    }

    async getProjects(): Promise<AdoProjectListResponse> {
        const response = await this.http.get<AdoProjectListResponse>(
            "/_apis/projects",
            {
                params: {
                    "api-version": "7.1",
                    $top: 1000,
                    getDefaultTeamImageUrl: true,
                },
            },
        );

        return response.data;
    }

    async getRepositories(
        projectName: string,
    ): Promise<AdoRepositoryListResponse> {
        const response = await this.http.get<AdoRepositoryListResponse>(
            `/${projectName}/_apis/git/repositories`,
            {
                params: {
                    "api-version": "7.1",
                },
            },
        );

        return response.data;
    }

    async getPullRequests(
        projectName: string,
        repositoryId: string,
    ): Promise<AdoPullRequestListResponse> {
        const response = await this.http.get<AdoPullRequestListResponse>(
            `/${projectName}/_apis/git/repositories/${repositoryId}/pullrequests`,
            {
                params: {
                    "api-version": "7.1",
                    "searchCriteria.status": "active",
                },
            },
        );

        return response.data;
    }

    async getPipelines(projectName: string): Promise<AdoPipelineListResponse> {
        const response = await this.http.get<AdoPipelineListResponse>(
            `/${projectName}/_apis/pipelines`,
            {
                params: {
                    "api-version": "7.1",
                },
            },
        );

        return response.data;
    }

    async setPullRequestVote(
        projectName: string,
        repositoryId: string,
        pullRequestId: number,
        reviewerId: string,
        vote: number,
    ): Promise<void> {
        await this.http.patch(
            `/${projectName}/_apis/git/repositories/${repositoryId}/pullRequests/${pullRequestId}/reviewers/${reviewerId}`,
            { vote },
            {
                params: {
                    "api-version": "7.1",
                },
            },
        );
    }

    async getQueriesByPath(
        projectName: string,
        path: string,
    ): Promise<AdoQuery> {
        const encodedPath = encodeURIComponent(path).replace(/%2F/g, "/");
        const response = await this.http.get<AdoQuery>(
            `/${projectName}/_apis/wit/queries/${encodedPath}`,
            {
                params: {
                    "api-version": "7.1",
                    $depth: 2,
                    $expand: "minimal",
                },
            },
        );

        return response.data;
    }

    async runQueryById(
        projectName: string,
        queryId: string,
    ): Promise<AdoWiqlResult> {
        const response = await this.http.get<AdoWiqlResult>(
            `/${projectName}/_apis/wit/wiql/${queryId}`,
            {
                params: {
                    "api-version": "7.1",
                },
            },
        );

        return response.data;
    }

    async getWorkItems(
        projectName: string,
        ids: number[],
    ): Promise<AdoWorkItem[]> {
        if (ids.length === 0) {
            return [];
        }

        const response = await this.http.get<AdoWorkItemListResponse>(
            `/${projectName}/_apis/wit/workitems`,
            {
                params: {
                    "api-version": "7.1",
                    ids: ids.join(","),
                },
            },
        );

        return response.data.value;
    }

    getOrganization(): string {
        return this.organization;
    }
}
