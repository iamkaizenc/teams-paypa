# PAYPA Teams Bot

Microsoft Teams platformu için finansal raporlama ve kasa yönetimi botu. Mevcut PayPa Telegram Bot'un Teams karşılığıdır.

## Kurulum

### 1. Bağımlılıklar
```bash
cd paypa-teams-bot
npm install
```

### 2. Azure Bot Registration
1. [Azure Portal](https://portal.azure.com) → Bot Channels Registration oluşturun
2. **App ID** ve **Password** alın
3. Bot Channel → **Microsoft Teams** ekleyin

### 3. Ortam Değişkenleri
`.env.example` dosyasını `.env` olarak kopyalayın ve değerleri doldurun:
```bash
cp .env.example .env
```

Gerekli değişkenler:
- `MICROSOFT_APP_ID` — Azure Bot Registration App ID
- `MICROSOFT_APP_PASSWORD` — Azure Bot Registration Password
- `SUPABASE_URL` — Supabase proje URL'i
- `SUPABASE_ANON_KEY` — Supabase anon key

### 4. Veritabanı
`supabase_migrations/001_create_teams_channels.sql` migration'ını Supabase'de çalıştırın.

### 5. Başlat
```bash
npm run dev
```
Bot `http://localhost:3978` adresinde çalışacaktır.

### 6. Test (Bot Framework Emulator)
1. [Bot Framework Emulator](https://github.com/Microsoft/BotFramework-Emulator) indirin
2. Endpoint: `http://localhost:3978/api/messages`
3. App ID ve Password boş bırakılabilir (lokal test için)

## Komutlar

| Komut | Açıklama | Durum |
|-------|----------|-------|
| `/start` | Hoş geldin + komut listesi | ✅ Aktif |
| `/id` | Kanal ve kullanıcı bilgisi | ✅ Aktif |
| `/kurulum [TIP]` | Kanalı DB'ye kaydet | ✅ Aktif |
| `/kasa` | Kasa raporu | 🚧 Yakında |
| `/site` | Tüm site kasaları | 🚧 Yakında |
| `/departman` | Tüm departman kasaları | 🚧 Yakında |
| `/anlik` | Anlık kasa | 🚧 Yakında |
| `/uygunluk` | Uygunluk değeri | 🚧 Yakında |
| `/bloke` | Bloke değeri | 🚧 Yakında |
| `/gunsonu` | Gün sonu mütabakatı | 🚧 Yakında |

## Mimari

```
src/
├── index.ts              # Entry point (restify server)
├── config.ts             # Artisan config
├── config-legacy.ts      # Legacy config
├── bot/
│   ├── activityHandler.ts # TeamsActivityHandler (komut router)
│   ├── commands/
│   │   └── index.ts       # Komut handler'ları
│   └── middleware/
│       ├── auth.ts         # Admin + rate limit
│       └── channelGuard.ts # Kanal tipi kontrolü
├── cards/
│   └── cardBuilder.ts     # Adaptive Card oluşturucular
└── services/
    └── supabase.ts        # DB operasyonları
```

## İlişkili Proje
- [paypa-paypa-bot](../README.md) — Telegram versiyonu
