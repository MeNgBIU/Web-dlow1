# មគ្គុទ្ទេសក៍ម្ចាស់គេហទំព័រ Dlowfinancial

ពាក្យបញ្ជាទាំងអស់រត់លើ **PC** ក្នុងថតគម្រោង លើកលែងតែពាក្យដែលសរសេរថា «លើ VPS»។

**កុំសរសេរលេខសម្ងាត់ណាមួយក្នុង chat ឬក្នុងពាក្យបញ្ជា។** លេខសម្ងាត់វាយតែក្នុងទំព័រគេហទំព័រប៉ុណ្ណោះ។

## អ្នកណាជាអ្នកណា

| ឈ្មោះ | អត្ថន័យ |
|---|---|
| **Guest** | អ្នកមើលដែលមិនបានចូលគណនី។ មើលក្រាហ្វ ព័ត៌មាន ប្រតិទិនសេដ្ឋកិច្ច និងមេរៀនបាន |
| **USER** | គណនីគេហទំព័រធម្មតា។ ភ្ជាប់ MT5 របស់ខ្លួន និងមើល P&L របស់ខ្លួន |
| **ADMIN** | ម្ចាស់គេហទំព័រ។ គ្រប់គ្រង User, MT5, VPS, មេរៀន |
| **MT5 Demo / Real** | ប្រភេទគណនីនៅ Lirunex។ **មិនទាក់ទងនឹង ADMIN ឬ USER ទេ** |
| **PILOT MODE** | សាកល្បង៖ លេខ MT5 នីមួយៗត្រូវឱ្យ Admin បន្ថែមជាមុន |
| **PRODUCTION MODE** | បើកពិត៖ User ភ្ជាប់គណនី Demo ដោយខ្លួនឯង |

## 1. ខ្ញុំចូលជា Admin ដោយរបៀបណា

ធ្វើម្ដងគត់៖

1. បង្កើតគណនីគេហទំព័រដូច User ធម្មតា (ផ្នែក 2) បើមិនទាន់មាន។
2. មើលបញ្ជីគណនី ហើយចម្លង `id` របស់អ្នក (ចាប់ផ្ដើមដោយ `user-`)៖

   ```powershell
   node scripts/mt5-pilot.mjs account list
   ```

3. ប្ដូរគណនីនោះទៅជា ADMIN។ ជំនួស `USER-ID`៖

   ```powershell
   node scripts/mt5-pilot.mjs account admin USER-ID
   ```

បន្ទាប់មក រាល់ពេលចូល៖ បើក `/admin/login` ហើយប្រើអ៊ីមែល និងលេខសម្ងាត់គេហទំព័ររបស់អ្នក។

- គ្មានលេខសម្ងាត់ Admin លំនាំដើមទេ។ គ្មានទំព័រណាអាចផ្ដល់តួនាទី Admin បានទេ។
- ដកតួនាទីវិញ៖ `node scripts/mt5-pilot.mjs account user USER-ID`
- ភ្លេចលេខសម្ងាត់៖ `node scripts/mt5-pilot.mjs account reset-link USER-ID` បង្កើតតំណប្រើបានម្ដង ក្នុង 1 ម៉ោង។

## 2. User ធម្មតាចុះឈ្មោះ និងចូលដោយរបៀបណា

1. បើកគេហទំព័រ ចុច **គណនីរបស់ខ្ញុំ** រួច **បង្កើតគណនី** (`/account/register`)។
2. ចូលលើកក្រោយនៅ `/account/login`។
3. ចុច **ភ្ជាប់ MT5** → ជ្រើស Demo → Server → លេខ MT5 → Investor Password → **ភ្ជាប់គណនី**។
4. ប្រតិទិន P&L បើកដោយខ្លួនឯង។
5. ប្ដូរឈ្មោះ លេខសម្ងាត់គេហទំព័រ ឬរូបប្រវត្តិរូប៖ ចុចរូបនៅខាងលើស្ដាំ → **គណនីរបស់ខ្ញុំ** → **ប្ដូររូប**។ រូបថត JPG, PNG ឬ WebP មិនលើស 5 MB។

ក្នុង PILOT MODE អ្នកត្រូវបន្ថែមលេខ MT5 ជាមុន៖ **Admin → គណនី MT5 → អនុញ្ញាតគណនី Demo**។ មិនចាំបាច់រត់ពាក្យបញ្ជា ឬបើកគេហទំព័រឡើងវិញទេ។

## 3. ខ្ញុំភ្ជាប់គណនី MT5 Real របស់ខ្ញុំដោយរបៀបណា

សាកល្បង **គណនីតែមួយ** អានតែប៉ុណ្ណោះ។ ប្រើតែ **Investor Password**។ Master Password ត្រូវបានបដិសេធ តែ MT5 លើ VPS នឹងមានសិទ្ធិជួញដូរមួយរយៈខ្លីមុននោះ។

1. **រកឈ្មោះ Server ពិត។** បើក MT5 របស់អ្នកដែលបានចូលគណនី Real។ ឈ្មោះ Server នៅលើរបារចំណងជើង ឬ File → Login to Trade Account។ ចម្លងឱ្យត្រូវគ្រប់តួអក្សរ។
   `LirunexLimited-Live-MT5` និង `LirunexLimited-Live-MT5-2` **មិនទាន់ត្រូវបានផ្ទៀងផ្ទាត់ទេ** កុំប្រើដោយទាយ។
2. **លើ VPS** ដោយ Run as administrator។ ជំនួស `EXACT-SERVER-NAME`។ ពាក្យនេះបិទ និងបើក Connector វិញ ដូច្នេះវគ្គ P&L ដែលកំពុងបើកនឹងចប់។ វាមិនប៉ះ `C:\DlowMarketData` ទេ៖

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Add-LiveServers.ps1 -Broker Lirunex -Names "EXACT-SERVER-NAME"
   ```

   ពាក្យបញ្ជាបង្ហាញ `key`។ ចម្លងវា។
3. **លើ PC** អនុញ្ញាតគណនីតែមួយនេះ។ ជំនួស `USER-ID`, `KEY` និងលេខ MT5 (មិនមែនលេខសម្ងាត់)៖

   ```powershell
   node scripts/mt5-pilot.mjs real test USER-ID KEY MT5-NUMBER
   ```

4. បើកគេហទំព័រ 3010 ឡើងវិញ។ (ស្នើ Claude)
5. លើគេហទំព័រ៖ ភ្ជាប់ MT5 → **គណនីពិត** → Server → លេខ MT5 → Investor Password។
6. **ពិនិត្យ៖** សមតុល្យ និង Equity ត្រូវនឹង MT5; ចុច Refresh; ទុកបើកលើសពី 1 ម៉ោងដើម្បីឃើញ Sync ដោយស្វ័យប្រវត្តិ។
7. **ប្រៀបធៀប P&L៖** ក្នុង MT5 (ភាសាអង់គ្លេស) History → All History → Report → HTML រួច៖

   ```powershell
   node scripts/mt5-pilot.mjs reconcile "C:\PATH\ReportHistory.html" --zone UTC+2 --member USER-ID
   ```

   ម៉ោង Server របស់ Lirunex Demo គឺ UTC+2 (វាស់នៅ 2026-12-20)។ ត្រូវដាក់ម៉ោងដូចគ្នាលើ VPS ជាមុន (RUNBOOK ផ្នែក E)។ Server Real ត្រូវពិនិត្យម៉ោងដាច់ដោយឡែក។

បិទ Real វិញគ្រប់ពេល៖ `node scripts/mt5-pilot.mjs real off` រួចបើកគេហទំព័រឡើងវិញ។

## 4. ខ្ញុំគ្រប់គ្រង VPS Worker ដោយរបៀបណា

- មើល៖ **Admin → VPS និង Worker**។ ឃើញ Online/Offline, Worker, CPU, RAM, ជួររង់ចាំ និងបញ្ចប់វគ្គបាន។
- Worker (slot) មួយបម្រើគណនី MT5 មួយក្នុងពេលតែមួយ។ ឥឡូវមាន slot តែមួយ។
- បើក បិទ ឬមើលស្ថានភាព **លើ VPS**៖

  ```powershell
  powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Status
  ```

- បន្ថែម Worker និងវាស់សមត្ថភាព៖ `mt5-connector/RUNBOOK-KH.md` ផ្នែក I និង J។

## 5. ខ្ញុំបើក PRODUCTION MODE ដោយរបៀបណា

មើលអ្វីដែលនៅខ្វះ (ពាក្យនេះមិនប្ដូរអ្វីទេ)៖

```powershell
node scripts/mt5-pilot.mjs mode
```

ពាក្យបញ្ជា **បដិសេធ** រហូតដល់របាយការណ៍ MT5 Demo ត្រូវគ្នា និងមានគណនី Admin។ អ្នកក៏ត្រូវអនុម័តលទ្ធផលសុវត្ថិភាព និងសមត្ថភាព VPS ដោយខ្លួនឯង។ បន្ទាប់មក៖

```powershell
node scripts/mt5-pilot.mjs mode production --approved
```

- រួចបើកគេហទំព័រឡើងវិញ។ User ភ្ជាប់គណនី **Demo** ដោយខ្លួនឯង។ គណនី Real **នៅបិទ**។
- បើក Real សម្រាប់ User ទាំងអស់ ត្រូវការរបាយការណ៍ Real ដែលត្រូវគ្នា រួច `node scripts/mt5-pilot.mjs real everyone --approved`។
- ត្រឡប់ក្រោយ៖ `node scripts/mt5-pilot.mjs mode pilot`

Production mode មិនមែនជាការដាក់គេហទំព័រជាសាធារណៈទេ។ ការនោះនៅត្រូវការ Domain, អ៊ីមែល, ការការពារបន្ថែម និងការអនុញ្ញាតរបស់ Lirunex ឱ្យបង្ហាញតម្លៃ។
