# Contributing to CommitQuest

Thanks for helping. CommitQuest is built **spec-first**: anything beyond a small fix starts as a written spec that the maintainer approves before any code is written. This page is the short version; the full rules are in [`docs/specs/README.md`](docs/specs/README.md), and the project map is in [`AGENTS.md`](AGENTS.md).

## 1. Get set up

You don't need any accounts or secrets to work on the code or run the tests.

1. **Fork** the repository on GitHub, then clone your fork:
   ```bash
   git clone https://github.com/<you>/commitquest.git
   cd commitquest
   git remote add upstream https://github.com/tushar27x/commitquest.git
   ```
2. Tools: Java 21 (the Maven wrapper is included), Node 20+ and npm, and Docker (only for the integration tests).
3. Run the web app on fixtures, with no backend:
   ```bash
   cd web
   cp .env.example .env.local     # NEXT_PUBLIC_MOCK=1
   npm install
   npm run dev                    # http://localhost:3000
   ```
   Other ways to run it (the full stack, the e2e suites) are in [`docs/run-locally.md`](docs/run-locally.md). `./mvnw spring-boot:run` uses the maintainer's live database and services, so **don't run it**: the tests below cover the backend.

## 2. Does your change need a spec?

| Change | What to do |
|---|---|
| Typo, copy edit, dependency bump, obvious one-line fix | No spec. Open the PR and say so in its description |
| Bug fix | Open an issue first if it isn't tracked. A small fix needs no spec; a fix that changes behaviour does |
| Anything else: a feature, an endpoint, a screen, a migration, a scheduled job, a config change | A spec, a plan and a task list, **approved before you write code** |

For a spec: open an issue describing the idea and wait for a go-ahead, then copy [`docs/specs/_template/`](docs/specs/_template/) to `docs/specs/NNN-short-name/` (the next free number) and fill in `spec.md`, `plan.md` and `tasks.md`. Read the code first and name real files, classes and tables. Open a draft PR with just those three documents; the maintainer reviews them there. Don't write feature code until they say the spec is approved. If the work shows the spec is wrong, stop, fix the document and get it approved again. A PR for a feature with no approved spec will be asked to go back to step one, so please don't spend time on code first.

## 3. Branch, commit, check

- Branch from an up-to-date `main`: `spec/NNN-short-name` for a spec, `fix/short-name` or `docs/short-name` for the small things.
- **One task, one commit**, with a message that says what changed. The spec documents are the first commit of a spec branch.
- **No AI attribution** in commits or PR text: no `Co-Authored-By` trailers, no "generated with" footers, no tool named as author or co-author. You are the author of what you submit, whatever helped you write it.
- Never commit `.env`, tokens, keys or anything key-shaped, not even fake ones in tests (build test keys at runtime).
- Tests first for pure logic. DTOs only from controllers. Flyway is the only schema writer, and applied migrations are never edited. More in the "Conventions" section of `AGENTS.md`.
- A change to an HTTP response goes in **one PR** with `docs/api/contract.md`, `docs/api/fixtures/`, `web/lib/api/types.ts` and `web/public/fixtures/`.
- A bug you find on the way goes in [`BUGS.md`](BUGS.md) with the next B number.

Run what your change touches before you open the PR:

| You changed | Run |
|---|---|
| Backend | `./mvnw verify` (unit tests, then integration tests on Testcontainers; needs Docker; never touches a real database) |
| Web | `cd web && npm run lint && npm test && npm run build` |
| UI | the e2e suites in `e2e/` (see `docs/run-locally.md`, section C), plus screenshots at 375 px and 1280 px in the PR |
| The proxy or its wiring | `node e2e/wiring/proxy-check.mjs` |

`./mvnw test` is the quick offline run (no Docker). CI runs `./mvnw verify` and the web checks on every PR with no secrets; the first run from a new contributor may wait for the maintainer to approve it.

Note: `npm run build` can exit with code 1 after it has compiled and generated every page, when Next prints an upgrade notice from its npm advisory lookup. That is not caused by your change; say so in the PR if you see it.

## 4. Open the pull request

Push your branch to your fork and open a PR against `main` of `tushar27x/commitquest`. The PR template ([`.github/pull_request_template.md`](.github/pull_request_template.md)) asks for:

- a link to the spec folder (or "no spec needed" for a small fix, with the reason),
- each acceptance criterion with its evidence,
- the commands you ran and what they printed,
- the contract diff, if any, and the B numbers of bugs you found.

One PR per spec. The maintainer reviews and merges; please don't merge your own PR, and don't push to `main`. When a spec ships, its status in `spec.md` becomes `Implemented` and the project index in `AGENTS.md` is updated if the HTTP surface, packages or infrastructure changed.

## Security

Found a security problem, such as a leaked secret or a way to read another user's data? Don't open a public issue. Contact the maintainer privately through the email on their GitHub profile.
