# StockPilot
A two-warehouse inventory admin system. Spot imbalances, compare demand, transfer surplus stock and let authorised agents use the same records.

## Hosted demo
- [Admin dashboard](https://stockpilot-ai-ce85.onrender.com)
- [Agent JSON base](https://stockpilot-ai-ce85.onrender.com/agent/) with authenticated GET inventory, sales, me or recommend
- [MCP endpoint](https://stockpilot-ai-ce85.onrender.com/mcp) for authenticated HTTP POST
- [Five-minute captioned walkthrough](https://github.com/ChiragBansal88868/stockpilot-ai/releases/tag/v1.0.0-demo)

Use the credentials supplied privately. The free service can take a minute to wake up. SQLite changes may reset on restart. Try the example commands using Run. AI translate requires a separately configured provider.

## Run locally
Install Node.js 24 and Python 3.10+ with python on PATH. From the repository root run

    python -m pip install -r requirements.txt
    npm test
    npm start

No npm dependencies. If needed set PYTHON to the Python executable path. Windows users with the Codex runtime can double-click Start.cmd. Open http://127.0.0.1:3000 unless PORT is set. The first local start creates .env containing random passwords for admin and analyst and API keys for reader and writer. Supply test credentials privately. Run tests with the server port 3198 free.

## Try it
1. Sign in as admin. Run Upload inventory and choose sample-data/inventory.csv. Imports replace matching keys. Upload sales accepts sample-data/sales.csv. Day, SKU and city identify one daily sales total. Download inventory Excel or Download sales CSV exports the complete table.
2. Run each of the following in order. Confirm writes. Delete is limited to records without linked sales.

       Add RUN9 Demo Runner price 4999 Delhi 50 Mumbai 5
       Show RUN9
       Set RUN9 Mumbai to 20
       Delete RUN9
       Show inventory below 10 in Delhi
       Show sales dashboard for Mumbai last 7 days
       Show units sold last 14 days
       Recommend transfers

3. Approve a transfer and inspect History. Repeat a write as analyst to see the denial. Inventory metrics use current counts. Sales metrics use the displayed date and warehouse filters.
4. In Agents paste reader, select tools/list then tools/call. API paths use the same origin. Example for a POSIX shell with READER set privately

       curl -H "Authorization: Bearer $READER" http://127.0.0.1:3000/agent/inventory
       curl -H "Authorization: Bearer $READER" -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"recommend","arguments":{}}}' http://127.0.0.1:3000/mcp

HTTP MCP uses stateless JSON responses, protocol 2025-03-26. See mcp-server/mcp.json for a client template. Change URL and key in your private client configuration.

Run uses deterministic command patterns. Optional AI translate needs MODEL_KEY and an available MODEL_NAME for Gemini or an OpenAI-compatible MODEL_URL. Check the generated command before running it. The core workflows work offline.

## Deploy
Build the Dockerfile on a Node-compatible Docker host. Configure four distinct random secrets named admin, analyst, reader and writer. HOST_PUBLIC=1 is already set in the image. Attach a writable persistent volume at /data and set DB=/data/pilot.db. Serve one replica behind HTTPS. Verify the root, /agent/me and /mcp.

## Data and design
Eight product names and example INR price snapshots from [Nike India](https://www.nike.com/in/men). SKUs, inventories and sales are synthetic. No brand affiliation. Sample dates are fixed. The default seed generates rolling dates.

[Architecture](docs/architecture.md) · [Access](docs/auth-rbac.md) · [Setup workflow](docs/setup-prompt.md)

