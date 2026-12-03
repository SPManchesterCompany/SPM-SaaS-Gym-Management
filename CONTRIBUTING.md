# Contributing to IronWorks Gym Management SaaS

> Built and maintained by **[SPManchester Private Limited](https://spmanchester.com)** · [info@spmanchester.com](mailto:info@spmanchester.com)

First off — thank you for considering contributing! Every issue filed, PR submitted, and documentation improvement makes this project better for the whole community.

---

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Setup](#development-setup)
- [Commit Convention](#commit-convention)
- [Pull Request Process](#pull-request-process)
- [Issue Reporting](#issue-reporting)
- [Security Vulnerabilities](#security-vulnerabilities)

---

## Code of Conduct

This project follows our [Code of Conduct](CODE_OF_CONDUCT.md). By participating you agree to uphold its standards. Violations can be reported to [info@spmanchester.com](mailto:info@spmanchester.com).

---

## How Can I Contribute?

### 🐛 Reporting Bugs
- Search [existing issues](https://github.com/serviceprovidermanchester/spm-saas-gym-management/issues) first
- Use the **Bug Report** template when opening a new issue
- Include Node.js version, OS, reproduction steps and expected vs actual behaviour

### 💡 Suggesting Features
- Open a **Feature Request** issue using the template provided
- Describe the problem you're solving, not just the solution
- Link to related issues or PRs if applicable

### 🔧 Submitting Code
- Fork the repo and create a branch from `main`
- Follow the naming convention: `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`
- Write clear commit messages (see below)
- Ensure the full 30-check test suite passes before submitting
- Open a pull request using the PR template

### 📝 Improving Documentation
- Docs live in `docs/`, `README.md`, `CONTRIBUTING.md`, etc.
- Fix typos, clarify wording, add examples — all PRs welcome

---

## Development Setup

### Prerequisites

| Tool | Minimum version |
|---|---|
| Node.js | **22.5.0** (requires `node:sqlite` built-in) |
| Git | Any modern version |

### Local Setup

```bash
# 1. Fork, then clone your fork
git clone https://github.com/YOUR_USERNAME/spm-saas-gym-management.git
cd spm-saas-gym-management

# 2. Add upstream remote
git remote add upstream https://github.com/serviceprovidermanchester/spm-saas-gym-management.git

# 3. Copy environment template
cp .env.example .env

# 4. Start the backend (seeds automatically on first run)
cd backend
node src/server.js
```

### Running Tests

```bash
# Start a fresh test server in one terminal
DB_PATH=/tmp/iw-test.sqlite PORT=4299 node backend/src/server.js

# Run the verification suite in another terminal
BASE=http://localhost:4299 node tests/run-tests.js
# Expected: 30 passed, 0 failed
```

### Syntax Check

```bash
cd backend
node --check src/server.js
node --check src/app.js
node --check src/db.js
node --check src/seed.js
node --check src/seed-data.js
# All should exit with code 0 (no output = pass)
```

---

## Commit Convention

We follow **[Conventional Commits](https://www.conventionalcommits.org/)**.

### Format

```
<type>(optional scope): <short description>

[optional body]

[optional footer(s)]
```

### Types

| Type | When to use |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, whitespace — no logic change |
| `refactor` | Code change that is neither a feat nor a fix |
| `perf` | Performance improvement |
| `test` | Adding or updating tests |
| `chore` | Build process, tooling, dependency updates |
| `ci` | CI/CD configuration |

### Examples

```bash
git commit -m "feat(bookings): add email notification on waitlist promotion"
git commit -m "fix(auth): prevent session reuse after logout"
git commit -m "docs(api): add request/response examples for POST /sessions"
git commit -m "refactor(seed): extract weekly template to separate config file"
```

---

## Pull Request Process

1. **Keep PRs focused** — one concern per PR; large PRs are hard to review
2. **Link the issue** — reference with `Closes #123` or `Fixes #456` in the description
3. **Fill out the PR template** — do not delete sections
4. **Pass all checks** — the 30-check suite must pass; syntax checks must pass
5. **Respond to review comments** — address feedback or explain your reasoning
6. **Squash trivial commits** before merging (we squash-merge by default)

Maintainers will review PRs within **5 business days**. If you haven't heard back, feel free to ping the thread.

---

## Issue Reporting

### Bug Reports

Include:
- **Description** — what happened vs what you expected
- **Reproduction steps** — minimal, numbered, deterministic
- **Environment** — `node --version`, OS, `DB_PATH` if custom
- **Logs** — paste the full error output

### Feature Requests

Include:
- **Problem** — what can't you do today?
- **Proposed solution** — how would it work from the user's perspective?
- **Alternatives considered** — what else have you tried?

---

## Security Vulnerabilities

**Please do NOT open a public GitHub issue for security vulnerabilities.**

Report them privately to **[info@spmanchester.com](mailto:info@spmanchester.com)** with the subject line:

```
[SECURITY] spm-saas-gym-management — <brief description>
```

See [SECURITY.md](SECURITY.md) for the full disclosure policy and expected response timeline.

---

## Recognition

All contributors are credited in the project's releases and changelog. Thank you for helping make this project better! 🙏

---

<div align="center">

**[SPManchester Private Limited](https://spmanchester.com)** · [info@spmanchester.com](mailto:info@spmanchester.com) · Manchester, UK

</div>
