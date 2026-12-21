# POWERBUILDING TRACKER 4.0 — první lokální verze

Mobilní webová aplikace (PWA) bez serverové databáze a bez externích knihoven.
**Tréninková data v tomto balíčku nejsou.** Importují se ze souboru POWERBUILDING_TRACKER_3.0.json (nebo jeho novějšího exportu) přímo v aplikaci.

## 1. Nasazení na GitHub Pages

1. Rozbal ZIP do počítače.
2. Otevři svůj veřejný GitHub repozitář.
3. Klikni **Add file → Upload files**. Nahraj obsah rozbalené složky tak, aby index.html byl v kořenovém adresáři repozitáře. Ikony icon-192.png a icon-512.png patří do kořenového adresáře. Nenahrávej osobní JSON s tréninkovými daty.
4. Klikni **Commit changes**.
5. Otevři **Settings → Pages**.
6. V **Build and deployment** vyber **Deploy from a branch**, větev **main** a složku **/(root)**. Klikni **Save**.
7. Vyčkej na nasazení a otevři URL zobrazenou v Pages.

## 2. Instalace na iPhone

1. Ulož původní JSON do aplikace Soubory na iPhonu.
2. Otevři URL GitHub Pages v Safari.
3. Klepni na **Sdílet → Přidat na plochu** (podle rozložení Safari může být Sdílet v nabídce stránky).
4. Zapni **Otevřít jako webovou aplikaci**, zvol **Přidat**.
5. Otevři ikonu **PB 4.0** na ploše s připojením k internetu, aby se uložily soubory pro offline režim.
6. V samotné aplikaci použij **Načíst JSON** a vyber svůj soubor. Import v Safari a import ve webové aplikaci na ploše nemusí sdílet stejná data, proto importuj až z ikony.
7. Zkus zavřít aplikaci, zapnout letový režim a znovu otevřít. Pokud je vše v pořádku, plán se zobrazí offline.

## 3. Používání

- **Přehled:** výsledky, referenční maxima a rychlý vstup do vybraného dne.
- **Plán:** všechny týdny, včetně předběžných. Tlačítko + Týden kopíruje vybranou šablonu za poslední týden; nepřenáší výsledky ani externí plánované váhy.
- **Trénink:** tlačítkem + otevřeš zápis série. Zaškrtnutá série je dokončená a lze ji upravit. Vždy ulož skutečnou váhu a opakování. RPE může být rozsah jako 8–8,5 nebo prázdné. Pro dipy vyber vlastní váhu a přidanou zátěž. Tlačítko Upravit cíl série mění plán, nikoli výsledek.
- **Deník dne:** hmotnost, spánek, pocit, energie a poznámky.
- **Vyhodnocení:** porovnává se stejný typ tréninku a odpovídající série. Umí zobrazit původní archivované hodnocení, pravidlové návrhy a zkopírovat recap pro ChatGPT.
- **Historie:** zaznamenané tréninky a regenerace.
- **Progres:** graf nejvyšších pracovních vah, referenční maxima, tonáž a kalkulačka procent / odhad 1RM.
- **Nastavení:** import, export zálohy JSON a smazání místních dat.

## 4. Důležité

- IndexedDB ukládá data do konkrétního prohlížeče / webové aplikace. Není zde cloudová synchronizace ani AI API. Data se neodesílají na GitHub ani jiný server.
- Pokud iPhone odstraní data webu, odinstaluješ webovou aplikaci, změníš adresu hostingu nebo vymažeš úložiště, můžeš o záznamy přijít. **Pravidelně exportuj zálohu JSON**, ideálně do iCloud Drive. Import nahrazuje celou lokální databázi, nikoli slučuje dvě historie.
- Prázdné položky se nepovažují za dokončené. Neúplné a nepotvrzené historické položky jsou zachovány jako zvláštní hlášení.
- Prvotní maxima v přehledu mají status podle importu; referenční údaj není automaticky ověřený PR. Graf pracovní zátěže není měřením 1RM.
- Automatické hodnocení není LLM ani trenér. Doporučení jsou pravidlová, orientační; techniku a stav regenerace musí posoudit uživatel. Původní hodnocení jsou archivována, ne přepisována novými výsledky.
- Při další aktualizaci souborů zvyš verzi v konstantě CACHE v sw.js, aby se stáhla nová offline verze. Databáze je oddělená od cache. Neměň název IndexedDB ani URL bez zálohy.

## Lokální spuštění při vývoji

V kořeni složky spusť python -m http.server 8000, následně otevři http://localhost:8000. Pro instalaci na iPhonu použij HTTPS hosting (GitHub Pages). Spuštění index.html jako samotného souboru nestačí pro service worker.
