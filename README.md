# ParaBank QA & Security Automation (`parabank-qa-security`)

Playwright (JavaScript) test suite using the **Page Object Model (POM)** for authentication, session protection after logout, negative login flows, and SQLi-style username payload checks.

## What Was Actually Tested
- **Initial live runs (`https://parabank.parasoft.com`):** Automated runs encountered Cloudflare bot verification (`Performing security verification`) and `AUTH-01` registration flow failures.
- **Local mocked runs (`tests/01-auth-security.spec.js`):** All 4 specs passed locally in Chromium (`--headed` and headless) using Playwright `page.route()` mocks on `/parabank/*` auth/session routes.
- **Not verified here:** Unmocked live banking flows (Accounts Overview balance calculations, Open New Account, Funds Transfer, Bill Pay) and hosted GitHub Actions CI execution.

## Project Files
- `pages/LoginPage.js` — Page Object Model for login, logout, and registration helpers
- `test-data/users.json` — Dummy user fixtures, invalid credentials, boundary values, and security payloads
- `tests/01-auth-security.spec.js` — `AUTH-01`, `AUTH-02`, `SEC-01`, and `SEC-02` specs with route mocks
- `docs/security-observations.md` — Notes on the Cloudflare blocker and local mock verification
- `playwright.config.js` — Playwright config (`chromium`, `workers: 1`, `BASE_URL` fallback)
- `.gitignore` — Excludes `node_modules/`, `test-results/`, and `playwright-report/`

## Test Results (Local Mocked Run)
| ID | Scenario | Type | Result |
| :--- | :--- | :--- | :--- |
| `AUTH-01` | Register dummy user and login | Functional | Passed (mocked) |
| `AUTH-02` | Invalid and blank credentials | Negative | Passed (mocked) |
| `SEC-01` | Protected `/overview.htm` after logout | Session Security | Passed (mocked) |
| `SEC-02` | SQLi-like username login payload | Security / Negative | Passed (mocked) |

## Run Locally
```bash
npm install
npx playwright install chromium
npx playwright test tests/01-auth-security.spec.js --headed --reporter=line
npx playwright show-report
