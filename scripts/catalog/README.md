# Publikit catalog

The [site generator](../site-catalog.mjs) reads the same manifests and standalone example files emitted by the archive builder. The CLI returns relative documentation links for each component and example. A package entry and export name form the stable key, e.g. `@publikit/ui#ExpandableDrawer`. The installed schema v1 manifest records the release version and checkout commit. For a build with uncommitted changes, use the candidate report and archive hashes to identify the exact files. The manifest lists type and value exports by entry, documented components, styles, peer requirements, direct dependencies and examples.

## Authoring

- Keep selection, composition, owned state, naming and constraints in a JSON file next to the implementation, keyed by export. See [ListView](../../packages/views/src/components/views/ListView.publikit.json). Guidance is optional. Declarations, import paths and demo descriptions remain authoritative. Runtime action lists describe explicit registration capabilities.
- Each story uses a named render function. The reader follows its TypeScript bindings, trims imports and carries referenced local modules as separate files. Use explicit initializers and unique helper basenames. Locales, sample images and routing are self-contained. Compile with `node scripts/test-catalog.mjs` from the Publikit directory after changes.
- Use a single story for a recipe. Its filename determines its CLI ID. A component example ID includes the story position within its installed version. Resolve it from the current catalog each time.
- Describe new visual subpaths in [entries.ts](../../catalog/kit/entries.ts). Check runtime export coverage on the website and verify that each documented export has an example when packing.

## Coding comparison

[Fixed cases](../../evals/coding-agents/tasks.json) contain a user prompt, a behavioral check and a separate expected search match. The catalog test exercises only discovery. For model evaluation use the same approved model version, sampling settings, time limit, tool budget, package archives and clean project for both runs of each prompt. Start a new context for each run. Supply only the prompt and the common requirements to implement a default React export and use public package entries.

In the baseline condition allow the compiler and the host test tools. Withhold the skill, CLI, examples and installed documentation. In the documented condition also provide the installed skill, CLI and catalog. Keep the expected match and behavior assertion hidden in both conditions. Alternate the starting condition for successive tasks.

For each of the 24 runs retain the task ID, condition, model version, archive integrity, public import check, private import count, type check, production build, observed browser behavior, input tokens and output tokens. Use the provider's actual usage fields. Record missing data as unavailable. A task succeeds only when all code checks and the hidden behavior assertion pass. Report success counts and token totals separately for both conditions. The documented target is at least 11 of 12 end-to-end successes with no private imports.
