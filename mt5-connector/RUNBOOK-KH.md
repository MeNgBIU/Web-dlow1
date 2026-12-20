# មគ្គុទ្ទេសក៍ដំឡើង MT5 Connector លើ Windows VPS (សម្រាប់ម្ចាស់)

ស្ថានភាព៖ **សាកល្បងឯកជន**។ គណនី Live បិទតាមលំនាំដើម (ផ្នែក G)។ មិនទាន់បានសាកជាមួយ broker ពិតទេ។ កុំបើកឱ្យសាធារណជនប្រើ។

**ច្បាប់សុវត្ថិភាព**

- ប្រើតែ **Investor Password** (គណនី Demo ឬគណនី Live របស់ម្ចាស់តាមផ្នែក G)។ កុំបញ្ចូល Master, Trading, Client Portal ឬលេខសម្ងាត់ដកប្រាក់។
- កុំផ្ញើលេខសម្ងាត់ `worker.secret` ឬ Access code ក្នុង chat, email ឬរូបថត។
- កុំបើក port ថ្មី។ Connector ហៅចេញទៅគេហទំព័រតាម HTTPS ដោយខ្លួនឯង។
- កុំប្រើ terminal MT5 ដែលអ្នកកំពុងជួញដូរ ឬដាក់ EA។ Connector ប្រើថតដាច់ដោយឡែក។

## A. អ្វីដែលត្រូវមានជាមុន

1. Windows VPS **x64** (Windows Server ឬ Pro, មិនមែន Home) មានទំហំ RAM ទំនេរយ៉ាងតិច 2 GB និង disk ទំនេរ 5 GB។
2. Python 3.13 **64-bit** ពី python.org។ ពេលដំឡើង ជ្រើស **Install for all users**។
3. MT5 ពីគេហទំព័រផ្លូវការរបស់ Lirunex និង Exness (ដំឡើងធម្មតា តែ **កុំ** ចូលគណនីក្នុងនោះ)។
4. អាសយដ្ឋានគេហទំព័រ **HTTPS** ដែលទូរស័ព្ទ និង VPS បើកបានទាំងពីរ។ `http://localhost:3000` ប្រើមិនបានទេ។
   **មិនទាន់មានអាសយដ្ឋានក៏ដំឡើងបាន** (ផ្នែក B ជំហាន 4)។ មិនចាំបាច់ទិញ domain ទេ។
   ជម្រើសឥតគិតថ្លៃសម្រាប់ការសាកល្បង៖ **Tailscale Serve** (ឯកជន ឃើញតែឧបករណ៍ក្នុង tailnet របស់អ្នក)។ កុំប្រើ Funnel។
   ដំឡើង Tailscale លើម៉ាស៊ីនគេហទំព័រ, VPS និង iPhone រួចរត់លើម៉ាស៊ីនគេហទំព័រ៖

   ```powershell
   tailscale serve --bg 3010
   ```

   វាបង្ហាញអាសយដ្ឋាន `https://…ts.net`។ បិទវិញដោយ `tailscale serve reset`។ Port 3010 ជាគេហទំព័រសាកល្បងក្នុង C1។ (បានសាកលើ PC របស់ម្ចាស់ 2026-12-19; មិនទាន់សាកពី VPS ឬ iPhone ទេ។)
5. គណនី Demo របស់អ្នកផ្ទាល់៖ ឈ្មោះ Server ពិតប្រាកដ, Login និង Investor Password។

## B. ដំឡើងលើ VPS

1. ចម្លងឯកសារ `mt5-connector\dist\angkor-mt5-vps.zip` ទៅ VPS រួច Extract។ (បង្កើតវាឡើងវិញដោយ `npm run mt5:pack`។)
2. ចុច Start → វាយ `PowerShell` → ចុចស្ដាំ → **Run as administrator**។
3. ចូលទៅថតនោះ រួចពិនិត្យដោយមិនផ្លាស់ប្ដូរអ្វី៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -CheckOnly
   ```

   សាក package ដោយគណនីសាកល្បង មិនត្រូវការ SiteUrl ឬលេខសម្ងាត់ ហើយមិនដំឡើងអ្វីទេ៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -LocalTest
   ```

4. បើបាន `PASS` ដំឡើង (ជំនួសអាសយដ្ឋាន)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -SiteUrl https://YOUR-SITE
   ```

   **មិនទាន់មានអាសយដ្ឋាន?** លុប `-SiteUrl https://YOUR-SITE` ចេញ។ វាដំឡើង និងសាកដោយគណនីសាកល្បង តែ connector មិនទាន់ចាប់ផ្ដើម។
   ពេលមានអាសយដ្ឋាន សូមរត់ពាក្យបញ្ជាខាងលើម្ដងទៀត។

   វាសួរឱ្យអ្នកបង្កើតលេខសម្ងាត់ Windows សម្រាប់ user ថ្មី `angkor-mt5` (គ្មានសិទ្ធិ admin)។

   បើអ្នកចូល VPS តាម Remote Desktop សូមបន្ថែម `-AllowRemoteDesktop` នៅចុងពាក្យបញ្ជា។ វាអនុញ្ញាតឱ្យតែ user
   `angkor-mt5` ចូលតាម Remote Desktop ហើយមិនបើក port ថ្មីទេ។ ត្រូវប្រើលេខសម្ងាត់វែង និងខ្លាំង។

5. បង្កើត slot មួយសម្រាប់ broker នីមួយៗ (កែឈ្មោះថតតាមអ្វីដែលមានពិត)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\New-AngkorSlot.ps1 -Id slot-1 -Source "C:\Program Files\LIRUNEX-MT5-FOLDER"
   ```

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\New-AngkorSlot.ps1 -Id slot-2 -Source "C:\Program Files\EXNESS-MT5-FOLDER"
   ```

   រត់វាដោយ Windows user ដែលធ្លាប់បើក MT5 នោះ ដើម្បីឱ្យវាចម្លងបញ្ជី Server របស់ broker (`servers.dat`, គ្មានគណនី)។
   ក្នុង `slots` នៃ `config.json` ទុកតែ slot ដែលបានបង្កើតរួច បើមិនដូច្នោះ connector មិនចាប់ផ្ដើមទេ។

   Slot មួយ = សមាជិកម្នាក់ក្នុងពេលតែមួយ។ ដើម្បីឱ្យមនុស្ស ២ នាក់ប្រើ broker តែមួយព្រមគ្នា ត្រូវមាន ២ slot សម្រាប់ broker នោះ។ បន្ថែម slot បានតាម RAM ដែលមាន ហើយបន្ថែមវាក្នុង `slots` នៃ `config.json`។

6. បើក `C:\AngkorMT5\config.json` ដោយ Notepad (Run as administrator)៖
   - `server`៖ ពិនិត្យឱ្យដូចឈ្មោះ Server ក្នុង email ឬ MT5 របស់គណនី Demo **គ្រប់តួអក្សរ**។
     ឈ្មោះដែលមានស្រាប់ត្រូវបានឃើញក្នុងកំណត់ហេតុ MT5 លើកុំព្យូទ័ររបស់អ្នក ប៉ុន្តែគណនីរបស់អ្នកអាចប្រើ Server ផ្សេង។
   - `verified`៖ ប្ដូរទៅ `true` តែពេលឈ្មោះត្រូវហើយ។ បើ Exness មិនទាន់មាន ទុក `false`។
   - `server_timezone`៖ មើលផ្នែក E។

   បន្ថែម Server Demo របស់ Exness ទាំង ១៦ ម្ដង (ដកវិញដោយ `-Remove`)។ ឈ្មោះមកពីបញ្ជីសាធារណៈ មិនមែនពី Exness ផ្ទាល់ទេ៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Add-DemoServers.ps1
   ```

7. វាស់ថា VPS អាចបើក MT5 បានប៉ុន្មាន (connector ត្រូវ Stop សិន, មិនចូលគណនីណាមួយទេ)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Test-AngkorMT5.ps1 -Benchmark
   ```

   បន្ថែម slot ម្ដងមួយ ហើយមើល CPU និង RAM ក្នុងទំព័រ `/admin`។

## C. កំណត់គេហទំព័រ

### C1. គេហទំព័រសាកល្បងលើ PC របស់ម្ចាស់ (ណែនាំ)

មាន database, សមាជិក និងការកំណត់ដាច់ដោយឡែកក្នុង `data/mt5-pilot/`។ មិនប៉ះគេហទំព័រលើ port 3000 ទេ។

1. ចម្លងឯកសារ `C:\AngkorMT5\worker.secret` ពី VPS ទៅ `data\mt5-pilot\worker.secret` ដោយខ្លួនឯង (តាម Remote Desktop)។
   កុំផ្ញើតាម chat ឬ email។
2. បើក PowerShell ក្នុងថតគេហទំព័រ រួចចាប់ផ្ដើម ហើយទុកបង្អួចនោះបើក៖

   ```powershell
   npm run mt5:pilot
   ```

3. បើក PowerShell មួយទៀត។ បង្កើតសមាជិក (Access code បង្ហាញម្ដងប៉ុណ្ណោះ)៖

   ```powershell
   node scripts/mt5-pilot.mjs member add "Owner"
   ```

4. អនុញ្ញាតគណនី Demo (ជំនួស id និងលេខគណនី)៖

   ```powershell
   node scripts/mt5-pilot.mjs member approve pilot-XXXXXXXX lirunex-demo YOUR-DEMO-LOGIN
   ```

សមាជិកអាចបង្កើតគណនីដោយអ៊ីមែលក្នុង `/account` ដែរ។ មើល id និងបញ្ជាក់អ៊ីមែលរបស់គាត់ (រួចអនុញ្ញាតគណនី MT5 ដូចជំហាន 4)៖

```powershell
node scripts/mt5-pilot.mjs account list
```

```powershell
node scripts/mt5-pilot.mjs account verify EMAIL
```

បើកទំព័រ `/admin` ឱ្យខ្លួនឯង៖ ប្រើ `account admin EMAIL`។ ភ្លេចលេខសម្ងាត់៖ ប្រើ `account reset-link EMAIL`។

មើលអាសយដ្ឋាន HTTPS៖ `tailscale serve status`។ បិទវា៖ `tailscale serve reset`។
ក្នុងផ្នែក E ប្រើ `node scripts/mt5-pilot.mjs reconcile "…" --zone …` ជំនួស `node scripts/mt5-reconcile.mjs`។

### C2. ដាក់ក្នុងគេហទំព័រធម្មតា (ពេលក្រោយ មិនចាំបាច់សម្រាប់ការសាកល្បង)

ក្នុង `.env.local` របស់គេហទំព័រ (កុំដាក់ក្នុង chat)៖

```text
ATC_MT5_SELFHOST=1
ATC_MT5_WORKER_SECRET=   (ចម្លងពី C:\AngkorMT5\worker.secret)
ATC_MT5_PUBLIC_ORIGIN=https://YOUR-SITE
ATC_PILOT_AUTH=1
ATC_LOCAL_AUTH=0
```

បន្ទាប់មក `npm run build` ហើយបើក **process តែមួយ**។ គេហទំព័រស្ដាប់តែ `127.0.0.1` នៅក្រោយ HTTPS proxy៖

```powershell
npx next start -p 3000 -H 127.0.0.1
```

បើកគេហទំព័រម្ដង រួចបង្កើតសមាជិក៖

```powershell
node scripts/pilot-user.mjs add "Owner"
```

វាបង្ហាញ `Member id` និង `Access code` ម្ដងប៉ុណ្ណោះ។ បន្ទាប់មកអនុញ្ញាតគណនី Demo នីមួយៗ (ជំនួស id និងលេខគណនី)៖

```powershell
node scripts/pilot-user.mjs approve pilot-XXXXXXXX lirunex-demo YOUR-DEMO-LOGIN
```

`YOUR-DEMO-LOGIN` ជាលេខគណនី មិនមែនលេខសម្ងាត់ទេ។ `lirunex-demo` ជា `key` ក្នុង `config.json`។
មើលបញ្ជី៖ `node scripts/pilot-user.mjs list`។ ដកការអនុញ្ញាត៖ ប្រើ `unapprove` ជំនួស `approve`។

## D. ចាប់ផ្ដើម និងពិនិត្យ

1. ចូល Windows ដោយ user `angkor-mt5` ម្ដង។ Connector ចាប់ផ្ដើមដោយស្វ័យប្រវត្តិ។ បន្ទាប់មក **Disconnect** (កុំ Sign out)។
   MT5 ជាកម្មវិធី desktop ដូច្នេះក្រោយ VPS restart ត្រូវចូល user នេះម្ដងទៀត។
2. ពិនិត្យ (as administrator)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Test-AngkorMT5.ps1
   ```

   លទ្ធផលនៅ `C:\AngkorMT5\logs\status.json`។ ឯកសារនេះគ្មាន login លេខសម្ងាត់ ឬសមតុល្យ ដូច្នេះអាចផ្ញើឱ្យជំនួយបាន។
3. លើ iPhone៖ បើកគេហទំព័រ → ចូលដោយ Access code → **ប្រតិទិន P&L** → **MT5** → ជ្រើស Server → វាយ Login និង Investor Password → **ភ្ជាប់ និងធ្វើសមកាលកម្ម**។
4. បើឃើញសារ «មិនអាចបញ្ជាក់បានថាអានតែប៉ុណ្ណោះ» ឬ «អាចជួញដូរបាន» សូមឈប់។ កុំព្យាយាមដោយ Master Password។

## E. ផ្ទៀងផ្ទាត់ P&L និងម៉ោង (ចាំបាច់ មុនជឿលេខ)

ឯកសារផ្លូវការមិនបញ្ជាក់ម៉ោងនៃប្រវត្តិ MT5 ទេ។ ត្រូវផ្ទៀងផ្ទាត់ម្ដងក្នុងមួយ Server៖

1. ក្នុង MT5 របស់អ្នក មើលម៉ោង Server ក្នុង **Market Watch** ពេលទីផ្សារបើក ធៀបនឹងម៉ោង UTC។
   - ងាយជាងនេះ៖ ក្រោយភ្ជាប់ និងបើកប្រតិទិន ២ ដង មើលបន្ទាត់ `server clock is UTC+…` ក្នុង `C:\AngkorMT5\logs\connector.log`
     (ត្រូវការទីផ្សារបើក)។ វាជាម៉ោងដែល Connector វាស់បានពិត។
   - ខុសគ្នា 0 → `UTC`។ ខុស +3 ថេរពេញឆ្នាំ → `UTC+3`។
   - ខុស +2 រដូវរងា និង +3 រដូវក្ដៅ → `NY+7` (តាមម៉ោងសន្សំពន្លឺអាមេរិក) ឬ `Europe/Athens` (តាមអឺរ៉ុប)។
2. ដាក់ក្នុង `server_timezone` → Stop → Start → ភ្ជាប់ម្ដងទៀត។
3. ក្នុង MT5 របស់អ្នក (ភាសា English) → **History** → ចុចស្ដាំ → **All History** → ចុចស្ដាំ → **Report** → **HTML**។
   បើកខែដែលចង់ពិនិត្យក្នុងប្រតិទិនគេហទំព័រ រួចរត់លើម៉ាស៊ីនគេហទំព័រ (ជំនួសឈ្មោះឯកសារ និងម៉ោង)៖

   ```powershell
   node scripts/mt5-reconcile.mjs "C:\PATH\ReportHistory.html" --zone UTC+3
   ```

   វាប្រៀបធៀបគ្រប់ ticket និងគ្រប់ថ្ងៃ (Profit + Commission + Swap + Fee, ម៉ោងកម្ពុជា)។ ត្រូវឃើញ `RESULT: all … match`។
   បើឃើញ `DIFFERENT` កុំជឿលេខនោះនៅឡើយ។ បើមានសមាជិកភ្ជាប់ច្រើននាក់ បន្ថែម `--member pilot-XXXXXXXX`។
4. ត្រូវគ្នាទាំងអស់ទើបដាក់ `timezone_verified` ជា `true`។ បើគណនីគ្មានប្រតិបត្តិការ មិនអាចផ្ទៀងផ្ទាត់បានទេ។ កុំបើក trade ដើម្បីបង្កើតទិន្នន័យ។

## F. បញ្ឈប់ អាប់ដេត និងត្រឡប់ក្រោយ

`Stop` លុបទិន្នន័យគណនីចេញពី slot ទាំងអស់ មុនបញ្ចប់។ `Remove` ដកតែ startup task។ ដើម្បីអាប់ដេត៖ Stop → រត់ Setup ម្ដងទៀត
ពី zip ថ្មី **ដោយគ្មាន `-SiteUrl`** → Start។ `config.json` (រួមទាំងអាសយដ្ឋាន), `worker.secret` និង slot នៅដដែល។
កម្មវិធីចាស់ត្រូវបានទុកក្នុង `C:\AngkorMT5\previous`។ ដើម្បីត្រឡប់ទៅវាវិញ៖ Stop → រត់ពាក្យបញ្ជានេះ → Start៖

```powershell
Copy-Item C:\AngkorMT5\previous\angkor_mt5, C:\AngkorMT5\previous\vps, C:\AngkorMT5\previous\requirements.txt C:\AngkorMT5 -Recurse -Force
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Stop
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Start
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Remove
```

`-Do Restart` បិទរួចបើកវិញ។ `-Do Status` បង្ហាញស្ថានភាព និងបន្ទាត់ចុងក្រោយនៃ log។

លើគេហទំព័រ ដាក់ `ATC_MT5_SELFHOST=0` រួច restart។ Manual, Windows Bridge និងមុខងារផ្សេងនៅដដែល។
ដកសមាជិក (រួមទាំងការអនុញ្ញាតគណនីទាំងអស់របស់គាត់)៖ `node scripts/pilot-user.mjs revoke pilot-XXXXXXXX`។

## G. គណនីលុយពិត (Live) សម្រាប់តែម្ចាស់

បិទតាមលំនាំដើម។ ត្រូវបើកទាំងពីរខាង ហើយមានតែសមាជិកម្នាក់ប៉ុណ្ណោះដែលប្រើបាន។ អានតែប៉ុណ្ណោះ។
**ប្រើតែ Investor Password។** បើវាយ Master Password ខុស MT5 លើ VPS នឹងមានសិទ្ធិជួញដូរមួយរយៈខ្លី មុនពេលប្រព័ន្ធបដិសេធ។

1. លើ VPS (as administrator)៖ Stop → រត់ Setup ពី zip ថ្មី (ផ្នែក F) → បន្ថែម Server Live។ ជំនួសឈ្មោះ Server ឱ្យត្រូវគ្រប់តួអក្សរ៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Add-LiveServer.ps1 -Broker Exness -Server "EXACT-LIVE-SERVER" -Slot slot-2
   ```

   Slot ត្រូវចម្លងពី MT5 របស់ broker ដដែល។ បន្ទាប់មក Start។

   ឬបន្ថែម Server Live របស់ Exness ទាំង ៤៧ ម្ដង (ដកវិញដោយ `-Remove`)។ ក្នុងជំហាន 2 ប្រើ key ដូចជា `exness-mt5real24`៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Add-LiveServers.ps1
   ```
2. លើ PC៖ កំណត់សមាជិក អនុញ្ញាតគណនី រួចបើកគេហទំព័រសាកល្បងឡើងវិញ៖

   ```powershell
   node scripts/mt5-pilot.mjs real pilot-XXXXXXXX
   ```

   ```powershell
   node scripts/mt5-pilot.mjs member approve pilot-XXXXXXXX exness-live YOUR-LOGIN
   ```

3. ក្នុងផ្ទាំងភ្ជាប់ ជ្រើស Server ដែលមានស្លាក **Live**។
4. បិទវិញ៖ `node scripts/mt5-pilot.mjs real off` រួចបើកគេហទំព័រឡើងវិញ ហើយលើ VPS រត់ពាក្យបញ្ជាក្នុងជំហាន 1 ដោយបន្ថែម `-Remove`។

## H. ដោះស្រាយបញ្ហា

| សារ | មូលហេតុ / ដំណោះស្រាយ |
|---|---|
| ម៉ាស៊ីន MT5 មិនឆ្លើយតប | user `angkor-mt5` មិនទាន់ចូល Windows ឬ `site_url`/secret ខុស។ រត់ Test script។ |
| Broker បដិសេធការចូល | Login ឬ Investor Password ខុស។ ក្រោយខុស ៣ ដង ត្រូវរង់ចាំ ១ ម៉ោង។ |
| MT5 ឆ្លើយតបយឺតពេក | ឈ្មោះ Server ខុស ឬ slot ចម្លងពី MT5 របស់ broker ផ្សេង។ |
| មិនអាចបញ្ជាក់អានតែប៉ុណ្ណោះ | MT5 មិនបានសរសេរ `investor mode` ក្នុង journal។ ទុកបិទ ហើយរាយការណ៍។ |
| ប្រវត្តិបូកមិនត្រូវនឹងសមតុល្យ | Broker អាចរក្សាទុកតែប្រវត្តិថ្មីៗ។ ផ្ទៀងផ្ទាត់ខែនោះតាមផ្នែក E មុនជឿ។ |
| កន្លែង MT5 ទាំងអស់កំពុងប្រើ | Slot ពេញ។ រង់ចាំ ឬបន្ថែម slot។ |

## I. ប្រើ Lirunex តែមួយ (ចាប់ពី 2026-12-20)

គេហទំព័រទទួលតែគណនី Lirunex។ ផ្នែកខាងលើដែលនិយាយអំពី Exness ទុកជាប្រវត្តិ។ Script នេះមិនសុំ Login ឬលេខសម្ងាត់ មិនអាន `worker.secret`
មិនលុបប្រវត្តិ ហើយមិនប៉ះ MT5 ឬ EA ផ្សេងទេ។

1. លើ PC៖ ចម្លងឯកសារ **ពីរ** ពី `mt5-connector\vps` គឺ `Use-Lirunex.ps1` និង `Measure-AngkorMT5.ps1` ទៅ VPS ក្នុងថត `C:\AngkorMT5\vps`
   (ជំនួសឯកសារចាស់ បើមាន)។ Copy រួច Paste តាម Remote Desktop បាន។
2. គេហទំព័រសាកល្បងលើ PC (3010) ត្រូវកំពុងបើក។
3. លើ VPS៖ Start → វាយ `cmd` → ចុចស្ដាំ Command Prompt → **Run as administrator**។ ពិនិត្យសិន (មិនផ្លាស់ប្ដូរអ្វីទេ)៖

   ```bat
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Use-Lirunex.ps1 -CheckOnly
   ```

   ត្រូវឃើញ `PASS  Check only`។ បើឃើញ `FAIL  Tell me the Lirunex MT5 program folder` វាបង្ហាញបញ្ជីថត MT5។ បន្ថែម `-Source "C:\Program Files\ឈ្មោះថត Lirunex"`
   នៅចុងពាក្យបញ្ជា ទាំងជំហាននេះ ទាំងជំហាន 4។ បើឃើញសារក្រហមផ្សេង សូមឈប់ ហើយផ្ញើសារនោះមកខ្ញុំ។
4. ធ្វើពិត (Connector ឈប់មួយភ្លែត រួចបើកវិញដោយខ្លួនឯង)៖

   ```bat
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Use-Lirunex.ps1
   ```

   ត្រូវឃើញ **ពីរ** បន្ទាត់៖ `PASS  Lirunex is the only broker now` និង `PASS  The connector is online again`។
   បើឃើញ `FAIL  The connector has not reached the website`៖ ការកំណត់ត្រឹមត្រូវហើយ តែ Connector មិនទាន់ឆ្លើយ។ ចូល Windows ជា `angkor-mt5` ម្ដង រួច **Disconnect** (កុំ Sign out)។
5. ពិនិត្យទាំងមូល៖ `powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Test-AngkorMT5.ps1`។
6. លើ PC៖ អនុញ្ញាតលេខគណនី Demo (key គឺពាក្យដែល Script បង្ហាញ)៖ `node scripts/mt5-pilot.mjs member approve pilot-XXXXXXXX lirunex-demo YOUR-LOGIN`។
7. ចង់ត្រឡប់ទៅការកំណត់ចាស់៖ ពាក្យបញ្ជាជំហាន 4 ដោយបន្ថែម `-Undo`។

## J. វាស់សមត្ថភាព VPS

Slot មួយ = គណនី MT5 មួយដែលកំពុងបើក។ សមាជិកដែលចុះឈ្មោះអាចច្រើនជាងនេះ ព្រោះប្រវត្តិដែលរក្សាទុកបង្ហាញបានដោយមិនត្រូវការ Slot។
កុំបន្ថែម Slot ច្រើនម្ដង។ ប្រើតែគណនី Demo ដែលអ្នកមានសិទ្ធិ។

1. Terminal ទទេ (បិទ Connector ជាមុន រួចបើកវិញ)៖ `Control-AngkorMT5.ps1 -Do Stop` → `Test-AngkorMT5.ps1 -Benchmark` → `Control-AngkorMT5.ps1 -Do Start`។ វាបង្ហាញពេលបើក និង RAM។
2. ពេលគណនីពិតកំពុងបើក (as administrator)។ វាគ្រាន់តែមើល មិនបិទបើកអ្វីទេ៖

   ```bat
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Measure-AngkorMT5.ps1 -Minutes 10
   ```

   វាបង្ហាញ CPU, RAM និង Disk តាមចំនួន Terminal ដោយបំបែក P&L ពី Market data។ `PASS` = បន្ថែម Slot មួយបាន។ `WARN` = ឈប់បន្ថែម។
3. ពេលចូលគណនី រង់ចាំ និងសមកាលកម្ម (លើ PC)៖ `node scripts/mt5-pilot.mjs timings`។
4. បន្ថែម Slot មួយ (`New-AngkorSlot.ps1 -Id slot-N -Source "ថត MT5 Lirunex"` រួចបន្ថែម slot នោះក្នុង `config.json`) ហើយវាស់ម្ដងទៀត៖ 1 → 2 → 3 → 5។
