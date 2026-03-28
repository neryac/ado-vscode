# Azure DevOps for VS Code

Cloud-first VS Code extension for Azure DevOps with v1 focus on:

- Work Items (browse, create, update, transition, comment)
- Pull Requests (browse, review, comment, approve)
- Pipelines (browse, queue, rerun)

## Development

```bash
npm install
npm run format
npm run compile
npm run lint
npm run test
```

Press `F5` in VS Code to launch the Extension Development Host.

## Current Commands (v1 baseline)

- `Azure DevOps: Setup`
- `Azure DevOps: Select Project`
- `Azure DevOps: Select Work Item Query`
- `Azure DevOps: Select Repository`
- `Azure DevOps: Refresh Work Items`
- `Azure DevOps: Refresh Pull Requests`
- `Azure DevOps: Refresh Pipelines`

Tree item actions:

- Work Item: open in browser
- Pull Request: open in browser, approve, wait, reject
- Pipeline: open in browser

## Quality Checks

Run the baseline quality pass:

```bash
npm run format
npm run lint
npm run test
```

Run extension-host tests (environment-dependent):

```bash
npm run test:extension
```

## Notes

- This extension is independent and is not affiliated with Microsoft.
- PAT is the initial authentication method for v1.
