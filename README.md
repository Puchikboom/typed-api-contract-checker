# Typed API Contract Checker

A dependency-free TypeScript smoke-test runner for GET endpoints, using the native Node.js type stripping and test runner (Node.js 24+). It verifies HTTP statuses and required top-level JSON keys with strict runtime validation of contract definitions.

```bash
node check.ts https://your-api.example.com contracts.example.json
node --test tests/check.test.ts
```

Exit codes: 0 for success, 1 for failed checks, 2 for invalid configuration. The runner refuses cross-origin paths and does not follow redirects. Use a test API you own or may test. It does not send credentials, mutate data, or validate full JSON schemas. Tests use injected fake HTTP responses.

The sample contract is illustrative; customize paths and expectations to the API under test.
