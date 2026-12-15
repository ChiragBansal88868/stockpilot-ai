# StockPilot architecture
```mermaid
flowchart TD
 Admin --> UI[HTML and JavaScript]
 UI --> Commands[Prompt grammar]
 UI --> Translate[Optional hosted model]
 Translate --> Commands
 Commands --> Preview[Confirm mutation]
 Preview --> API[Node HTTP API]
 UI --> API
 ExternalAgent --> JSON[Agent endpoints]
 ExternalAgent --> MCP[Stateless MCP HTTP]
 MCP --> Gate[Role and input checks]
 JSON --> Gate
 API --> Gate
 Gate --> Service[Stock, sales, audit and rebalancing]
 Service --> SQLite
 Service --> Python[CSV and XLSX conversion]
```
Single instance demo. Transfers immediately debit and credit both locations in one transaction. Seven-day demand uses UTC dates and includes today. Historical sales uploads are reporting data and never decrement stock twice.
