# Repeatable setup
Reusable prompt for a coding assistant with terminal access

> In StockPilot, take my HTTPS brand URL, a new SQLite database filename, catalog CSV and optional sales CSV. Verify the exact headers against sample-data. Run node backend/setup.js URL NEW_DB CATALOG_CSV SALES_CSV with my supplied values. Never overwrite an existing database. Confirm that admin sign-in works and that GET /agent/inventory with the private reader key matches the catalog. Test tools/list at /mcp. Do not print credentials.

Example from the repository root

    node backend/setup.js https://www.nike.com/in/men nike-demo.db sample-data/catalog.csv sample-data/sales.csv

The URL supplies the workspace hostname. Supply an authorised export as CSV. There is no arbitrary site scraper. The server imports data on first start and serves the admin application and JSON/MCP interfaces together. Omit sales CSV to simulate 30 days. Use a separate deployment per brand. To reopen an existing database, set DB and BRAND_URL in .env and run npm start. The initial schema and seed transaction are in backend/server.js. This is a custom admin app without a consumer storefront.
