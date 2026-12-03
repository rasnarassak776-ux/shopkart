# Phase 4 Playwright Smoke Tests

The browser smoke tests live in `apps/web/e2e/` and use the existing npm
workspaces and root `package-lock.json`. The Playwright configuration is
`apps/web/playwright.config.ts`; it runs Chromium and writes an HTML report,
JUnit XML, screenshots on failure, and traces/videos for failed tests.

## Environment

Set these variables for authenticated smoke tests:

| Variable | Purpose |
| --- | --- |
| `SHOPKART_BASE_URL` | Deployed storefront URL. Omit locally to use `http://127.0.0.1:3000` and start the web dev server automatically. |
| `SHOPKART_TEST_EMAIL` | Email for a dedicated customer test account. |
| `SHOPKART_TEST_PASSWORD` | Password for that account; keep it in a secret store. |
| `SHOPKART_TEST_ACCOUNT_IS_DEDICATED` | Must be exactly `true` to allow cart cleanup or other cart mutations. Defaults to disabled. |
| `SHOPKART_NON_PRODUCTION_APPROVED` | Must be exactly `true` to allow cart cleanup or other cart mutations, and only after confirming the target is an approved non-production environment. Defaults to disabled. |
| `SHOPKART_ALLOW_TEST_ORDERS` | Must be exactly `true` in addition to both safety flags above to create a persistent COD order. Defaults to disabled. |

Do not use production customer credentials. The account used for cart and
checkout scenarios should be dedicated to smoke testing because those scenarios
modify its cart. The opt-in order scenario may also create a synthetic delivery
address if none exists and leaves a COD order in the account's order history.
Cart cleanup and cart mutation tests are skipped unless the dedicated-account
and non-production approval variables are both exactly `true`. Order creation
also requires `SHOPKART_ALLOW_TEST_ORDERS=true`.

Without customer credentials, public storefront tests still run; authenticated
tests are reported as skipped. The Azure DevOps template requires only the
target URL. Configure the credentials as secret pipeline variables to enable
login tests; leaving them unset does not fail public smoke tests.

## Local setup and execution

From the repository root:

```powershell
npm ci
npx playwright install chromium
$env:SHOPKART_BASE_URL = "http://127.0.0.1:3000"
$env:SHOPKART_TEST_EMAIL = "your-dedicated-test-account@example.invalid"
$env:SHOPKART_TEST_PASSWORD = "<secret>"
npm run test:e2e --workspace=web
```

When `SHOPKART_BASE_URL` is unset, Playwright starts the frontend using
`npm run dev --workspace=web`. Local authenticated runs also need the
application's backend services available. To run against a deployed test
environment, set `SHOPKART_BASE_URL` to that storefront URL instead.

Run one scenario by title:

```powershell
npm run test:e2e --workspace=web -- --grep "product listing"
```

Run headed for interactive debugging:

```powershell
npm run test:e2e:headed --workspace=web
```

The HTML report is written to `apps/web/playwright-report/`; open it with:

```powershell
npx playwright show-report apps/web/playwright-report
```

JUnit results are written to `apps/web/test-results/junit.xml`. The report
includes passed, failed, and skipped tests and is suitable for Azure DevOps
test-result publication. Failure screenshots, traces, and videos are saved
under `apps/web/test-results/`.

To exercise the full COD order confirmation and My Orders scenario, first
confirm that the target is an approved non-production environment and the
dedicated test account is allowed to modify its cart and place persistent
orders, then explicitly enable all three safeguards:

```powershell
$env:SHOPKART_TEST_ACCOUNT_IS_DEDICATED = "true"
$env:SHOPKART_NON_PRODUCTION_APPROVED = "true"
$env:SHOPKART_ALLOW_TEST_ORDERS = "true"
npm run test:e2e --workspace=web -- --grep "permitted COD test order"
```

All safeguards default to disabled to prevent accidental cart cleanup or real
orders. No registration scenario is automated because it creates another
persistent account; use the approved seeded test customer instead.

## Azure DevOps template

The reusable job template is at
`.azuredevops/templates/playwright-smoke.yml`. It checks out the repository,
uses the `ubuntu-latest` hosted agent, uses Node 22, runs `npm ci` and installs
Chromium, validates the configured target URL, executes the smoke tests, and
publishes JUnit results and the HTML report even if the tests fail. Credentials
are optional; authenticated tests skip when they are not configured. A non-zero
Playwright result remains a failed pipeline task.

After AKS deployment and the existing application availability/readiness checks
succeed, Member 2 can include the template under `jobs:` and make the smoke job
depend on those deployment/availability jobs:

```yaml
jobs:
  - template: .azuredevops/templates/playwright-smoke.yml
    parameters:
      jobName: shopkartPostDeploySmoke
      dependsOn:
        - DeployToAKS
        - VerifyApplicationAvailability
      baseUrl: $(SHOPKART_BASE_URL)
      testAccountIsDedicated: 'false'
      nonProductionApproved: 'false'
      allowTestOrders: 'false'
```

The root pipeline defines `SHOPKART_BASE_URL` as the current deployed frontend
URL (`http://20.187.233.154:3000`); update that value when the endpoint changes.
The template rejects empty, unresolved, or non-HTTP(S) URLs. Define
`SHOPKART_TEST_EMAIL` and `SHOPKART_TEST_PASSWORD` as secret pipeline variables
(or link them from an approved variable group) when authenticated coverage is
desired. Public checks still run without them. Keep all three safety parameters
`'false'` for production. In an approved non-production stage, set
`testAccountIsDedicated: 'true'` and `nonProductionApproved: 'true'` to enable
cart cleanup and cart/checkout tests. Set `allowTestOrders: 'true'` only when
persistent test orders are explicitly permitted. Use the actual job names from
the CD pipeline in `dependsOn`; place the template in the same stage as those
jobs (or in a later stage with an explicit stage dependency). Its failing
Playwright task will fail the deployment stage. The template does not alter or
replace the main CD pipeline.

## Coverage and limitations

The suite checks the homepage, product listing and prices, customer login and
dashboard, product details, adding a product to cart and verifying its line
total, checkout delivery/payment options, and (opt-in) COD order confirmation
and order history. It selects a live catalog product rather than assuming a
specific product name or price.

The checkout smoke test does not submit an order. Cart cleanup/mutation tests
require explicit dedicated-account and non-production approvals. The order
confirmation and order history scenario additionally requires the exact
`SHOPKART_ALLOW_TEST_ORDERS=true` setting because an order persists in the
backend. Catalog availability, stock, test-account credentials, and a
functional deployed frontend/API stack are required for the corresponding
authenticated tests.
