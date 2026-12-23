# Playwright + TypeScript sample

[`tests/registration-checkout.spec.ts`](tests/registration-checkout.spec.ts) covers registration and checkout on a small demo shop. It is a rewrite of the riskiest parts of an AI-generated test script:

- an assertion that could never fail now checks the exact message and its state
- `try/catch` and `waitForTimeout` are replaced by auto-waiting assertions
- the expected balance is calculated independently of the app

Written with AI assistance. Test titles and comments are in Indonesian.

![9 passing tests in Chromium, Firefox and WebKit](playwright-run.png)

## Running it

The demo app is not included. Point `TOKO_URL` at a copy of it:

```
npm install
npx playwright install
TOKO_URL=<app address> npm test
```
