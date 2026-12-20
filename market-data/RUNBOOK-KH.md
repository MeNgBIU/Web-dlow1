# ដំឡើង Market Data នៅលើ VPS (ជាភាសាខ្មែរ)

កម្មវិធីនេះអានតម្លៃពី MT5 មួយដាច់ដោយឡែក ហើយផ្ញើទៅក្រាហ្វ Native របស់ Dlowfinancial។ វាមិនធ្វើ Trade ទេ។
វាមិនប៉ះ `C:\AngkorMT5` (P&L), MT5 ផ្ទាល់ខ្លួន ឬ EA របស់អ្នកទេ។

**ត្រូវមានជាមុន**
- គណនី **Lirunex MT5 Demo** របស់អ្នក និងលេខសម្ងាត់ **Investor**។ កុំប្រើ Master Password។
- កម្មវិធី MT5 របស់ Lirunex ដំឡើងនៅលើ VPS ពីគេហទំព័ររបស់ Lirunex។

កុំផ្ញើលេខសម្ងាត់ ឬឯកសារ `bridge.secret` តាម Chat ឬ Email។

## ក. ចម្លងឯកសារទៅ VPS

1. នៅ PC នេះ ឯកសារ ZIP គឺ `market-data\dist\dlow-market-vps.zip`។
2. Copy ហើយ Paste ចូល VPS តាម Remote Desktop។
3. ចុចស្ដាំលើ ZIP → Extract All → ដាក់ទៅ `C:\Install`។ ត្រូវឃើញ `C:\Install\market-data\INSTALL.cmd`។

## ខ. ដំឡើង (ចូល Windows ជា Administrator)

Start → វាយ `cmd` → ចុចស្ដាំ → **Run as administrator**។ បន្ទាប់មកវាយម្ដងមួយបន្ទាត់៖

```bat
cd /d C:\Install\market-data
```

```bat
CHECK.cmd
```

គ្រប់បន្ទាត់ត្រូវជា PASS។ បើវាបង្ហាញ MT5 ច្រើន សូមចម្លងឈ្មោះ Folder របស់ Lirunex មកដាក់៖

```bat
CHECK.cmd -Source "C:\Program Files\ឈ្មោះ FOLDER MT5 របស់ LIRUNEX"
```

បន្ទាប់មកដំឡើង (បន្ថែម `-Source` ដដែល បើបានប្រើខាងលើ)៖

```bat
INSTALL.cmd
```

## គ. ចូលគណនី Demo (ចូល Windows ជា `angkor-mt5`)

```bat
C:\DlowMarketData\SIGN-IN.cmd
```

1. ក្នុង MT5៖ File → Login to Trade Account។
2. ដាក់ Login Demo, លេខសម្ងាត់ **Investor**, Server Demo របស់ Lirunex ហើយធីក **Save password**។
3. ជ្រុងខាងក្រោមស្ដាំត្រូវមានលេខ មិនមែន "No connection"។ បន្ទាប់មកបិទ MT5 នេះ។
4. សាកល្បង (ប្រហែល ២ នាទី មិនផ្ញើទិន្នន័យទៅណាទេ)៖

```bat
C:\DlowMarketData\TEST.cmd
```

ទុកលទ្ធផលនេះ។ ថ្ងៃទីផ្សារបិទ សារ "No new price came" ជារឿងធម្មតា។

5. បិទបង្អួច Remote Desktop ដោយ **Disconnect**។ **កុំ Sign out** ព្រោះ P&L Connector ដំណើរការក្នុង Session នេះ។

## ឃ. ឯកសារសម្ងាត់

Copy `C:\DlowMarketData\bridge.secret` ពី VPS មក PC នេះ ក្នុង Folder `data\market\` របស់ Project។

## ង. បើក ពិនិត្យ បិទ (Administrator)

បើកបន្ទាប់ពី Website នៅ PC ត្រូវបាន Build និងបើកឡើងវិញ។

```bat
C:\DlowMarketData\START.cmd
```

```bat
C:\DlowMarketData\STATUS.cmd
```

```bat
C:\DlowMarketData\STOP.cmd
```

## ច. ធ្វើបច្ចុប្បន្នភាពទៅ 1.1.0 (Timeframe ទាំង 21)

ធ្វើបន្ទាប់ពី Website នៅ PC ត្រូវបានបើកឡើងវិញ។ គណនី, `config.json` និង `bridge.secret` នៅដដែល។ P&L Connector មិនត្រូវបានប៉ះទេ។

1. Copy `market-data\dist\dlow-market-vps.zip` ថ្មី ចូល VPS → ចុចស្ដាំ → Extract All → `C:\Install-110`។
2. ចូល Windows ជា `angkor-mt5`។ Start → វាយ `cmd` → ចុចស្ដាំ → **Run as administrator** (ដាក់លេខសម្ងាត់ Administrator)។ វាយម្ដងមួយបន្ទាត់៖

```bat
C:\DlowMarketData\STOP.cmd
```

```bat
cd /d C:\Install-110\market-data
```

```bat
INSTALL.cmd
```

3. បើក CMD ធម្មតាមួយទៀត (មិនមែន Administrator) ហើយសាកល្បង។ ត្រូវឃើញ Timeframe 21 បន្ទាត់៖

```bat
C:\DlowMarketData\TEST.cmd
```

4. ក្នុង CMD Administrator បើកវិញ៖

```bat
C:\DlowMarketData\START.cmd
```

5. រង់ចាំ ២០ វិនាទី។ `STATUS.cmd` ត្រូវបង្ហាញ `version 1.1.0`។ បន្ទាប់មក **Disconnect** កុំ Sign out។

| សារ | អត្ថន័យ |
|---|---|
| `not-demo` | បានចូលគណនីលុយពិត។ សូមប្រើ Demo |
| `not-read-only` | បានប្រើ Master Password។ សូមចូលម្ដងទៀតដោយ Investor |
| `wrong-broker` | គណនីមិនមែនរបស់ Lirunex |
| `not-connected` | MT5 មិនទាន់ភ្ជាប់។ បើក `SIGN-IN.cmd` ម្ដងទៀត |
| `symbol-ambiguous` | មាន XAUUSD ច្រើនប្រភេទ។ ផ្ញើបញ្ជីឈ្មោះមកខ្ញុំ |
