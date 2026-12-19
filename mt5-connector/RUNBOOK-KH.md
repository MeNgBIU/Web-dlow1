# មគ្គុទ្ទេសក៍ដំឡើង MT5 Connector លើ Windows VPS (សម្រាប់ម្ចាស់)

ស្ថានភាព៖ **សាកល្បង Demo ប៉ុណ្ណោះ**។ មិនទាន់បានសាកជាមួយ broker ពិតទេ។ កុំបើកឱ្យសាធារណជនប្រើ។

**ច្បាប់សុវត្ថិភាព**

- ប្រើតែ **Investor Password** របស់គណនី **Demo**។ កុំបញ្ចូល Master, Trading, Client Portal ឬលេខសម្ងាត់ដកប្រាក់។
- កុំផ្ញើលេខសម្ងាត់ `worker.secret` ឬ Access code ក្នុង chat, email ឬរូបថត។
- កុំបើក port ថ្មី។ Connector ហៅចេញទៅគេហទំព័រតាម HTTPS ដោយខ្លួនឯង។
- កុំប្រើ terminal MT5 ដែលអ្នកកំពុងជួញដូរ ឬដាក់ EA។ Connector ប្រើថតដាច់ដោយឡែក។

## A. អ្វីដែលត្រូវមានជាមុន

1. Windows VPS **x64** មានទំហំ RAM ទំនេរយ៉ាងតិច 2 GB និង disk ទំនេរ 5 GB។
2. Python 3.13 **64-bit** ពី python.org។ ពេលដំឡើង ជ្រើស **Install for all users**។
3. MT5 ពីគេហទំព័រផ្លូវការរបស់ Lirunex និង Exness (ដំឡើងធម្មតា តែ **កុំ** ចូលគណនីក្នុងនោះ)។
4. អាសយដ្ឋានគេហទំព័រ **HTTPS** ដែលទូរស័ព្ទ និង VPS បើកបានទាំងពីរ។ `http://localhost:3000` ប្រើមិនបានទេ។
5. គណនី Demo របស់អ្នកផ្ទាល់៖ ឈ្មោះ Server ពិតប្រាកដ, Login និង Investor Password។

## B. ដំឡើងលើ VPS

1. ចម្លងថត `mt5-connector` ទៅ VPS (មិនយក `.venv`)។
2. ចុច Start → វាយ `PowerShell` → ចុចស្ដាំ → **Run as administrator**។
3. ចូលទៅថតនោះ រួចពិនិត្យដោយមិនផ្លាស់ប្ដូរអ្វី៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -CheckOnly
   ```

4. បើបាន `PASS` ដំឡើង (ជំនួសអាសយដ្ឋាន)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -SiteUrl https://YOUR-SITE
   ```

   វាសួរឱ្យអ្នកបង្កើតលេខសម្ងាត់ Windows សម្រាប់ user ថ្មី `angkor-mt5` (គ្មានសិទ្ធិ admin)។

5. បង្កើត slot មួយសម្រាប់ broker នីមួយៗ (កែឈ្មោះថតតាមអ្វីដែលមានពិត)៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\New-AngkorSlot.ps1 -Id slot-1 -Source "C:\Program Files\LIRUNEX-MT5-FOLDER"
   ```

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\New-AngkorSlot.ps1 -Id slot-2 -Source "C:\Program Files\EXNESS-MT5-FOLDER"
   ```

   Slot មួយ = សមាជិកម្នាក់ក្នុងពេលតែមួយ។ បន្ថែម slot បានតាម RAM ដែលមាន ហើយបន្ថែមវាក្នុង `slots` នៃ `config.json`។

6. បើក `C:\AngkorMT5\config.json` ដោយ Notepad (Run as administrator)៖
   - `server`៖ ពិនិត្យឱ្យដូចឈ្មោះ Server ក្នុង email ឬ MT5 របស់គណនី Demo **គ្រប់តួអក្សរ**។
     ឈ្មោះដែលមានស្រាប់ត្រូវបានឃើញក្នុងកំណត់ហេតុ MT5 លើកុំព្យូទ័ររបស់អ្នក ប៉ុន្តែគណនីរបស់អ្នកអាចប្រើ Server ផ្សេង។
   - `verified`៖ ប្ដូរទៅ `true` តែពេលឈ្មោះត្រូវហើយ។ បើ Exness មិនទាន់មាន ទុក `false`។
   - `server_timezone`៖ មើលផ្នែក E។

## C. កំណត់គេហទំព័រ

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

វាបង្ហាញ `Member id` និង `Access code` ម្ដងប៉ុណ្ណោះ។ បន្ទាប់មកបង្កើត `data/mt5-pilots.json` ដើម្បីអនុញ្ញាតគណនីនីមួយៗ៖

```json
[
  { "user": "pilot-XXXXXXXX", "server": "lirunex-demo", "login": "YOUR-DEMO-LOGIN" }
]
```

`login` ជាលេខគណនី មិនមែនលេខសម្ងាត់ទេ។ `server` ជា `key` ក្នុង `config.json`។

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
   - ខុសគ្នា 0 → `UTC`។ ខុស +3 ថេរពេញឆ្នាំ → `UTC+3`។
   - ខុស +2 រដូវរងា និង +3 រដូវក្ដៅ → `NY+7` (តាមម៉ោងសន្សំពន្លឺអាមេរិក) ឬ `Europe/Athens` (តាមអឺរ៉ុប)។
2. ដាក់ក្នុង `server_timezone` → Stop → Start → ភ្ជាប់ម្ដងទៀត។
3. ក្នុង MT5 → **History** → ចុចស្ដាំ → **Report**។ ប្រៀបធៀបយ៉ាងតិច ៣ ថ្ងៃ៖ Profit + Commission + Swap + Fee គិតតាមម៉ោងកម្ពុជា ជាពិសេសប្រតិបត្តិការជិតម៉ោង 00:00។
4. ត្រូវគ្នាទាំងអស់ទើបដាក់ `timezone_verified` ជា `true`។ បើគណនីគ្មានប្រតិបត្តិការ មិនអាចផ្ទៀងផ្ទាត់បានទេ។ កុំបើក trade ដើម្បីបង្កើតទិន្នន័យ។

## F. បញ្ឈប់ និងត្រឡប់ក្រោយ

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Stop
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Start
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Remove
```

លើគេហទំព័រ ដាក់ `ATC_MT5_SELFHOST=0` រួច restart។ Manual, Windows Bridge និងមុខងារផ្សេងនៅដដែល។
ដកសមាជិក៖ `node scripts/pilot-user.mjs revoke pilot-XXXXXXXX` និងលុបបន្ទាត់របស់គាត់ពី `mt5-pilots.json`។

## G. ដោះស្រាយបញ្ហា

| សារ | មូលហេតុ / ដំណោះស្រាយ |
|---|---|
| ម៉ាស៊ីន MT5 មិនឆ្លើយតប | user `angkor-mt5` មិនទាន់ចូល Windows ឬ `site_url`/secret ខុស។ រត់ Test script។ |
| Broker បដិសេធការចូល | Login ឬ Investor Password ខុស។ ក្រោយខុស ៣ ដង ត្រូវរង់ចាំ ១ ម៉ោង។ |
| MT5 ឆ្លើយតបយឺតពេក | ឈ្មោះ Server ខុស ឬ slot ចម្លងពី MT5 របស់ broker ផ្សេង។ |
| មិនអាចបញ្ជាក់អានតែប៉ុណ្ណោះ | MT5 មិនបានសរសេរ `investor mode` ក្នុង journal។ ទុកបិទ ហើយរាយការណ៍។ |
| កន្លែង MT5 ទាំងអស់កំពុងប្រើ | Slot ពេញ។ រង់ចាំ ឬបន្ថែម slot។ |
