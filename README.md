# POWERBUILDING TRACKER 4.1 – Body & Recovery

Aktualizace stávající PWA verze 4.0. Všechny soubory v tomto ZIP patří do kořene GitHub repozitáře, žádná vnořená složka není potřeba. Osobní JSON s daty do GitHubu nenahrávej.

## Aktualizace z 4.0
1. Na zařízení, kde máš aktuální tréninky, nejdřív v Nastavení vytvoř export JSON a bezpečně jej ulož.
2. Rozbal aktualizační ZIP. V GitHubu použij Add file → Upload files a nahraj všechny rozbalené soubory, včetně nových JS a ikon. Commit directly to main.
3. Počkej na nasazení Pages a otevři aplikaci znovu. Pokud se ukazuje stará verze, obnov stránku / zavři aplikaci a otevři ji znovu s internetem.
4. Adresa, manifest ID i název IndexedDB zůstávají stejné. Data se mají zachovat, pokud je stále používána stejná instalace a úložiště. **Aplikaci neodinstalovávej a pokud se data zobrazují, znovu je neimportuj.** Záloha je pro případ selhání aktualizace.
5. Ověř přehled, otevři Tělo a zkus zapsat dnešní hmotnost.

## Co je nové
- Ranní hmotnost v přehledu a samostatná sekce Tělo. Zápis i ve dnech volna.
- Denní záznamy váhy, spánku, energie, únavy, svalové bolesti, stresu a poznámek.
- Graf hmotnosti a sedmidenního průměru z dostupných měření; graf únavy/energie.
- Časovač pauz na tréninkové obrazovce. Funguje při běžící aplikaci; není zaručený alarm na pozadí nebo po zavření.
- Výslovné ukončení tréninku; nezapsané série nejsou označeny jako dokončené.
- Volitelný cloudový účet s automatickou synchronizací během používání a sdíleným přehledem pro widget.
- Stávající historie, PR reference, plán a pravidla zůstávají. Původní BW v deníku tréninku nepředstírá ranní měření.

## Cloud
Aplikace funguje lokálně i bez cloudu. Pokud chceš synchronizaci a funkční widget, použij samostatný balíček PB41_CLOUD_WIDGET.zip a jeho návod. Projekt Supabase musí patřit tobě; do kódu ani GitHubu se nedává heslo, secret key ani service_role key. Při přihlášení do vlastního projektu je uživatelským rozhodnutím odeslána kompletní tréninková historie i denní záznamy do této databáze.

Synchronizace používá zabezpečený přístup účtu a soukromou tabulku. Pokud se data na dvou zařízeních liší, nepřepisuje je automaticky: v Nastavení se nabídne výběr lokální/cloudové verze po zálohování. Nedochází k automatickému sloučení různých historií. Pro první spojení používej nejdříve zařízení s nejnovější historií. Neprováděj souběžné editace, dokud není cloud u obou zařízení synchronizovaný.

## Důležité
- Individuální denní záznamy a historie se ukládají do IndexedDB. Export zálohy nosí celý tracker včetně Body & Recovery, nikoli přihlašovací údaje ke cloudu.
- Aktualizace nemění lokální databázi, ale prohlížeč / iOS může její data smazat. Zálohuj.
- Samostatný widget je skript pro aplikaci Scriptable, nikoli nativní widget vytvořený webovou aplikací. iOS rozhoduje o čase obnovování.
- Automatická doporučení jsou stále orientační pravidlové hodnocení, nikoli AI nebo měření zdravotního stavu.
