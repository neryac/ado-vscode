import { strict as assert } from "assert";
import { resolveInteractiveScopes } from "../../common/authConfig";

describe("config", () => {
    it("uses default interactive scope when none configured", () => {
        const scopes = resolveInteractiveScopes([]);

        assert.equal(scopes.length, 1);
        assert.equal(
            scopes[0],
            "499b84ac-1321-427f-aa17-267ca6975798/.default",
        );
    });

    it("uses configured scopes when provided", () => {
        const scopes = resolveInteractiveScopes(["User.Read", "api://my-app/.default"]);

        assert.deepEqual(scopes, ["User.Read", "api://my-app/.default"]);
    });
});

