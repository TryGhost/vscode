# Welcome to your VS Code Extension

## What's in the folder

* This folder contains all of the files necessary for your extension.
* `package.json` - this is the manifest file in which you declare your extension and command.
  * The sample plugin registers a command and defines its title and command name. With this information VS Code can show the command in the command palette. It doesn’t yet need to load the plugin.
* `src/extension.ts` - this is the main file where you will provide the implementation of your command.
  * The file exports one function, `activate`, which is called the very first time your extension is activated (in this case by executing the command). Inside the `activate` function we call `registerCommand`.
  * We pass the function containing the implementation of the command as the second parameter to `registerCommand`.

## Get up and running straight away

* Press `F5` to open a new window with your extension loaded.
* Run your command from the command palette by pressing (`Ctrl+Shift+P` or `Cmd+Shift+P` on Mac) and typing `ghost`.
* Hover over Ghost Handlebars syntax for hover results
* Set breakpoints in your code inside `src/extension.ts` to debug your extension.
* Find output from your extension in the debug console.

## Make changes

* You can relaunch the extension from the debug toolbar after changing code in `src/extension.ts`.
* You can also reload (`Ctrl+R` or `Cmd+R` on Mac) the VS Code window with your extension to load your changes.


## Explore the API

* You can open the full set of our API when you open the file `node_modules/@types/vscode/index.d.ts`.

## TODO Run tests

* Open the debug viewlet (`Ctrl+Shift+D` or `Cmd+Shift+D` on Mac) and from the launch configuration dropdown pick `Extension Tests`.
* Press `F5` to run the tests in a new window with your extension loaded.
* See the output of the test result in the debug console.
* Make changes to `src/test/suite/extension.test.ts` or create new test files inside the `test/suite` folder.
  * The provided test runner will only consider files matching the name pattern `**.test.ts`.
  * You can create folders inside the `test` folder to structure your tests any way you want.

## Go further

 * Reduce the extension size and improve the startup time by [bundling your extension](https://code.visualstudio.com/api/working-with-extensions/bundling-extension).
 * [Publish your extension](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) on the VSCode extension marketplace.
 * Automate builds by setting up [Continuous Integration](https://code.visualstudio.com/api/working-with-extensions/continuous-integration).

## Releases

The `Release` workflow runs every Monday at 15:00 UTC, matching `TryGhost/ghst`.
New commits on `main` produce a patch release when all authors are Renovate,
or a minor release otherwise. The manual workflow can select a patch or minor bump.
Weeks without changes do not create a new version.

The workflow installs from the frozen Yarn lockfile, runs tests and a runtime
security audit, and builds and checks one VSIX. Because esbuild bundles runtime
dependencies into `out/extension.js`, the VSIX excludes redundant `node_modules`.
Both VS Code Marketplace and Open VSX receive that same tested file.
CI also packages and checks the extension on every pull request.

The release commit and tag are pushed atomically before either registry is updated.
A concurrent update to `main` rejects that push before publication; rerun the workflow.
Existing registry versions are skipped, so rerunning a failed job safely completes a
partial publication. On unchanged weeks, the workflow retries the latest tag in both
registries without bumping it. To retry an older automated release after `main` has
advanced, run `Release` from `main` and enter its tag, such as `v1.6.0`.
Version tags must match their manifest and belong to `main`'s history.
Pushing a new version tag also publishes that tagged version.

### One-time maintainer setup

For VS Code Marketplace, configure [Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing)
under the existing `TryGhost` publisher:

- Repository owner: `TryGhost`
- Repository: `vscode`
- Workflow: `release.yml`
- Environment: leave empty (this workflow does not use a GitHub environment)

The workflow uses `vsce publish --oidc`; no Marketplace PAT is needed.
For Open VSX, retain the `OVSX_PAT` repository secret with publishing access to
the `TryGhost` namespace. Both registry permissions must be configured for a complete release.
GitHub Actions must also be allowed to push release commits and tags to `main`;
if branch rules prohibit this, configure the repository's release automation identity
before enabling scheduled publication. The workflow does not bypass branch rules.

To validate an artifact locally without publishing:

```sh
yarn install --frozen-lockfile
yarn test
yarn audit --groups dependencies
yarn package
yarn check:vsix
```

Packaging checks require `unzip` (available on macOS and GitHub's Ubuntu runners).
Publishing tools are pinned in `package.json` and `yarn.lock`.
