# Changesets

Run `pnpm changeset` for a change that affects a published package. Choose the package and version bump, then commit the generated Markdown file alongside the change.

The three library packages share one version. Changesets opens or updates a release pull request when a changeset reaches `master`. Review the version and changelog changes before merging it. The release workflow then publishes the packages and creates GitHub releases. The private demo is excluded.
