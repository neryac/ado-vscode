export function resolveInteractiveScopes(configuredScopes: string[]): string[] {
    return configuredScopes.length > 0
        ? configuredScopes
        : ["499b84ac-1321-427f-aa17-267ca6975798/.default"];
}

