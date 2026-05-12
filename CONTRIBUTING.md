# Contributing

Thanks for your interest in improving narrative-sniper. This repo holds the public client surfaces (SDK, CLI, Skill). The backend API lives in a separate repo and is not currently open source.

## Scope of this repo

In scope:

- `packages/sdk` — the TypeScript SDK
- `packages/cli` — the CLI
- `SKILL.md` — the agent contract
- `examples/` — runnable samples
- Documentation and developer experience

Out of scope (for now):

- API server changes (separate, closed repo)
- Backend infrastructure
- Billing / API key issuance

## Local setup

Requires Node 20+.

```bash
git clone https://github.com/narrative-sniper/narrative-sniper.git
cd narrative-sniper
npm install
npm run typecheck
npm run build
```

## Pull requests

- Keep diffs focused. One concern per PR.
- Run `npm run typecheck` before pushing.
- Follow the existing code style (TypeScript strict, no `any`).
- Update `SKILL.md` if you change SDK/CLI behavior an agent would notice.
- For breaking SDK changes, bump the package version in the PR and note the migration in the description.

## Reporting bugs

Open an issue with:

- Reproduction steps (ideally a minimal snippet)
- SDK/CLI version
- Node version, OS
- Redacted API/RPC responses if relevant

## Security

Do **not** open public issues for security problems. Email security@narrative-sniper.io (or whatever channel the maintainers publish) with details.

## License

By contributing you agree your contributions are licensed under Apache-2.0, matching the repo.
