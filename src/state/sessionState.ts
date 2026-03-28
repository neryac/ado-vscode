import { AdoProject, AdoQuery, AdoRepository } from "../ado-client/types";

export interface SessionState {
    selectedProject?: AdoProject;
    selectedQuery?: AdoQuery;
    selectedRepository?: AdoRepository;
}

export function createSessionState(): SessionState {
    return {};
}
