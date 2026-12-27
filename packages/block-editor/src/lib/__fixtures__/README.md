# Block-editor fixture corpus

Characterization fixtures for TipTap content integrity work.

| Export | Purpose |
|--------|---------|
| `FIXTURE_SCHEMA_VERSION` | Fixture schema version (`0` until production metadata lands) |
| `ALL_KNOWN_CONTENT_NODE_TYPES` | Complete content node inventory by pack |
| `FULL_CORPUS_DOC` | One TipTap JSON doc containing every known content node |
| `UNKNOWN_NODE_DOC` | Truly unknown node for fail-closed load tests |
| `DOCS_WITH_WIKI_NODE_DOC` | Known pack node under Docs flags (preservation target) |
| `COLLAB_SEED_DOC` | Seed body for collab authority tests |
| `createFixtureEditor` | Headless TipTap editor with pack flags |

Round-trip and P1 baseline tests live beside these modules.
