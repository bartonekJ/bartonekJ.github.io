# Návštěvnost JB_Drill

Lokální ukázka na Node.js 24 se SQLite v paměti. Spusť `node _traffic/demo.mjs` a otevři vypsanou adresu. Volba `--empty` spustí ukázku bez předvyplněných čísel. Produktová stránka náhledu měří až po potvrzení souhlasu. Ukázka nepoužívá produkční data.

Report zobrazuje souhrny po dnech v čase Europe/Prague. Overview a Features jsou dva panely jedné stránky. Přepnutí panelu po souhlasu se počítá samostatně. Download se počítá při zobrazení stránky. Obchody se počítají při aktivaci odkazu. Jedna osoba může vytvořit víc zobrazení či kliknutí. Pro Apple instalace slouží existující report App Store Connect. Filtr Demand Gen vychází z označení v cílových adresách kampaně.

Odkaz „Vyloučit tento prohlížeč“ nastaví místní volbu na doméně webu. Otevři ho ve všech používaných prohlížečích či profilech. Vymazání dat webu volbu odstraní. Volba nevstupuje do databáze. Pro měření se odesílá pouze druh události a kategorie zdroje, bez adresy stránky nebo identifikátoru kliknutí. Worker ukládá den a souhrnný počet. Okrajová síť stále zpracovává běžné údaje pro doručení požadavku. Origin a pevný seznam událostí filtrují chyby v klientovi, veřejný sběr nemusí zachytit všechna automatizovaná zobrazení.

Pro produkci vytvoř samostatnou Cloudflare D1 databázi, nahraj `schema.sql` a vytvoř Worker podle `wrangler.toml.example`. Nastav silný náhodný `REPORT_PASSWORD` jako Worker secret a HTTPS adresu. Ověř přístup k `/report` a `/report/data` po přihlášení uživatelem `report`, odpověď 401 bez přihlášení a 404 při přímé žádosti o `/report.html`. Na veřejném webu je sběr vypnutý prázdným `data-traffic-endpoint`. Při zapojení vyplň přesný produkční endpoint `/collect` ve dvou anglických HTML stránkách, použij verzi v URL skriptu a doplň níže uvedený text do zásad webu. Ověř souhlas, odmítnutí, vyloučení prohlížeče a stávající měřicí odkaz App Store.

Text pro zásady webu při aktivaci měření:

> With your permission, we count views of JB_Drill Overview, Features and Download and clicks to each store. Our reporting endpoint uses Cloudflare Workers and D1. The browser sends the type of action and whether the link came from the Demand Gen campaign. We keep daily totals. The report does not store individual click identifiers, IP addresses, or browsing histories. You can turn measurement off at any time using Privacy choices in the footer.
