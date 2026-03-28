import { strict as assert } from "assert";
import {
    buildPipelineUrl,
    buildPullRequestUrl,
    buildWorkItemUrl,
    getMissingPullRequestContextMessage,
    normalizeBaseUrl,
} from "../../platform/navigation";
import { buildAdoBaseUrl } from "../../ado-client/adoClient";

describe("navigation and client url helpers", () => {
    it("normalizeBaseUrl removes trailing slash", () => {
        assert.equal(
            normalizeBaseUrl("https://dev.azure.com/"),
            "https://dev.azure.com",
        );
    });

    it("buildAdoBaseUrl composes base + organization", () => {
        assert.equal(
            buildAdoBaseUrl("https://dev.azure.com/", "contoso"),
            "https://dev.azure.com/contoso",
        );
    });

    it("buildWorkItemUrl builds expected url", () => {
        assert.equal(
            buildWorkItemUrl("https://dev.azure.com/", "contoso", "proj", 123),
            "https://dev.azure.com/contoso/proj/_workitems/edit/123",
        );
    });

    it("buildPullRequestUrl builds expected url", () => {
        assert.equal(
            buildPullRequestUrl(
                "https://dev.azure.com/",
                "contoso",
                "proj",
                "repo",
                99,
            ),
            "https://dev.azure.com/contoso/proj/_git/repo/pullrequest/99",
        );
    });

    it("buildPipelineUrl builds expected url", () => {
        assert.equal(
            buildPipelineUrl("https://dev.azure.com/", "contoso", "proj", 55),
            "https://dev.azure.com/contoso/proj/_build?definitionId=55",
        );
    });

    it("returns command-level missing context message", () => {
        assert.equal(
            getMissingPullRequestContextMessage(false, true),
            "Select project and repository before opening a pull request.",
        );
        assert.equal(
            getMissingPullRequestContextMessage(true, false),
            "Select project and repository before opening a pull request.",
        );
        assert.equal(
            getMissingPullRequestContextMessage(true, true),
            undefined,
        );
    });
});
