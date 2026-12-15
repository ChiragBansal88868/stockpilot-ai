# Access model
Set independent random credentials of at least 12 characters in environment variables admin, analyst, reader and writer. Local first start generates a private .env. Keep this file outside version control. Never use real customer data.

POST /login with JSON username field named user and a password. The response key is an opaque bearer session kept in sessionStorage for up to eight hours. Logout invalidates it. Restart clears sessions. Admin can modify stock, products, imports and transfers. Analyst can inspect, query and export. Both can see recent changes.

Agent login uses a static API key in Authorization: Bearer KEY on each request. GET /agent/me verifies identity. Reader can access inventory, products, sales and recommend. Writer can additionally POST /agent/set_stock with {"sku":"MAX95","city":"Delhi","qty":25}. Rotate keys by replacing environment values and restarting. Human sessions cannot access agent routes. MCP uses the same key checks, including write restrictions. Missing credentials return 401. A prohibited REST write returns 403 and an authenticated prohibited tool returns isError.

For evaluation only. Use HTTPS, a single instance and dedicated demo keys. Add rate limits, managed identities and asynchronous file processing before production. Optional AI translation sends the typed prompt to the configured model provider.
