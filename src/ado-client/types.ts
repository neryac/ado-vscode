export interface AdoIdentity {
    id: string;
    customDisplayName?: string;
    providerDisplayName?: string;
}

export interface AdoConnectionData {
    authenticatedUser: AdoIdentity;
}

export interface AdoProject {
    id: string;
    name: string;
    description?: string;
}

export interface AdoProjectListResponse {
    count: number;
    value: AdoProject[];
}

export interface AdoRepository {
    id: string;
    name: string;
    defaultBranch?: string;
    webUrl?: string;
}

export interface AdoRepositoryListResponse {
    count: number;
    value: AdoRepository[];
}

export interface AdoPullRequest {
    pullRequestId: number;
    title: string;
    status: string;
    createdBy?: {
        displayName?: string;
    };
    repository: {
        id: string;
        name: string;
        project?: {
            id?: string;
            name?: string;
        };
    };
}

export interface AdoPullRequestListResponse {
    count: number;
    value: AdoPullRequest[];
}

export interface AdoPipeline {
    id: number;
    name: string;
    folder?: string;
    url?: string;
}

export interface AdoPipelineListResponse {
    count: number;
    value: AdoPipeline[];
}

export interface AdoQuery {
    id: string;
    name: string;
    path: string;
    isFolder: boolean;
    children?: AdoQuery[];
}

export interface AdoWiqlResultItem {
    id: number;
}

export interface AdoWiqlResult {
    workItems: AdoWiqlResultItem[];
}

export interface AdoWorkItemFieldMap {
    [key: string]: string | number | boolean | null | undefined;
}

export interface AdoWorkItem {
    id: number;
    fields: AdoWorkItemFieldMap;
}

export interface AdoWorkItemListResponse {
    count: number;
    value: AdoWorkItem[];
}
