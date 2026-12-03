# Security Policy

> **IronWorks Gym Management SaaS** is maintained by **[SPManchester Private Limited](https://spmanchester.com)**

---

## Supported Versions

| Version | Supported |
|---|---|
| `main` branch (latest) | ✅ Active security support |
| Older tagged releases | ⚠️ Best-effort only |

---

## Reporting a Vulnerability

**Please do NOT open a public GitHub issue for security vulnerabilities.**

Responsible disclosure protects users and allows us to prepare a fix before the vulnerability becomes public knowledge.

### How to Report

Send an email to **[info@spmanchester.com](mailto:info@spmanchester.com)** with:

- **Subject line:** `[SECURITY] spm-saas-gym-management — <brief description>`
- **Description:** A clear description of the vulnerability
- **Impact:** What an attacker could achieve by exploiting it
- **Reproduction steps:** Minimal, numbered steps to reproduce
- **Proof of concept:** Code, screenshots, or curl commands (if applicable)
- **Your details:** Name / handle (for credit in the advisory, if desired)

### PGP / Encrypted Email

If you need to send sensitive details, request our PGP public key by first emailing [info@spmanchester.com](mailto:info@spmanchester.com).

---

## Response Timeline

| Milestone | Target |
|---|---|
| Initial acknowledgement | **48 hours** |
| Severity assessment | **5 business days** |
| Fix / mitigation plan | **15 business days** (critical: 7) |
| Public disclosure | Coordinated with the reporter |

We follow **responsible coordinated disclosure** — we will not publicly disclose the vulnerability until a fix is available and deployed, unless the reporter explicitly requests an earlier timeline.

---

## Scope

### In Scope

- Authentication & authorisation bypass (bearer token, role guards)
- SQL injection or unintended data access via the API
- Privilege escalation between roles (manager / reception / trainer)
- Denial of service via crafted API requests
- Sensitive data exposure (passwords, tokens, member PII) in responses or logs
- Path traversal in the static file server (`web/`)

### Out of Scope

- Vulnerabilities in Node.js itself or the operating system
- Social engineering or phishing attacks
- Issues requiring physical access to the server
- Bugs already tracked in public GitHub issues
- Findings from automated scans with no demonstrated impact

---

## Disclosure Policy

Once a fix is released, we will:

1. Publish a **GitHub Security Advisory** crediting the reporter (if desired)
2. Add an entry to [CHANGELOG.md](CHANGELOG.md) under a `Security` heading
3. Notify users via a pinned GitHub issue pointing to the advisory

---

## Security Architecture Notes

For maintainers and auditors:

| Control | Implementation |
|---|---|
| Password hashing | `node:crypto` `scrypt` with per-user random salt (32 bytes) |
| Session tokens | Cryptographically random 32-byte opaque bearer tokens |
| Session expiry | Configurable TTL (default 72 h) checked on every authenticated request |
| Role enforcement | Server-side `roleGuard()` middleware per route — not per view |
| SQL safety | Parameterised `node:sqlite` prepared statements throughout |
| Path traversal | Static server rejects paths containing `..` |
| Input validation | All POST/PUT/PATCH bodies validated before hitting business logic |

---

## Contact

| Channel | Details |
|---|---|
| Security email | [info@spmanchester.com](mailto:info@spmanchester.com) |
| General support | [info@spmanchester.com](mailto:info@spmanchester.com) |
| Website | [www.spmanchester.com](https://spmanchester.com) |
| GitHub org | [github.com/serviceprovidermanchester](https://github.com/serviceprovidermanchester) |

---

<div align="center">

**SPManchester Private Limited** · Manchester, UK · © 2026

</div>
