# PAYPA Teams Bot

Microsoft Teams versiyonu — PayPa finansal raporlama botu.

## Durum

| Faz | İçerik | Durum |
|-----|--------|-------|
| 1 | Altyapı + /start /id /kurulum | ✅ |
| 2 | API servisleri + formatters | ✅ |
| 3 | /kasa /site /departman | ✅ |
| 4 | /uygunluk /bloke /gunsonu /partner /provider | ✅ |
| 5 | Risk poller + /anlik + cron + error tracker | ✅ |
| 6 | Azure Bot + Teams Manifest + Deploy | 🚧 |

## Hızlı Başlangıç

```bash
# Bağımlılıkları yükle
npm install

# .env dosyasını düzenle
cp .env.example .env

# Geliştirme sunucusu
npx ts-node src/index.ts
```

Bot `http://localhost:3978` adresinde çalışır.

## API Endpoints

| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/messages` | POST | Teams webhook |
| `/api/ping` | GET | Basit health check |
| `/api/health` | GET | Detaylı hata istatistikleri |
| `/api/risk-cron` | GET | Risk poller tick |

## Komutlar

| Komut | Açıklama |
|-------|----------|
| `/start` | Komut listesi |
| `/id` | Kanal/kullanıcı ID |
| `/kurulum [TIP]` | Kanal tipi kaydet (SITE/DEPARTMAN/DEVIR_KASA/GUN_SONU) |
| `/kasa` | Detaylı kasa raporu |
| `/site` | Tüm site bakiyeleri |
| `/departman` | Tüm departman bakiyeleri |
| `/uygunluk 80k+70k` | Uygunluk bildirimi |
| `/bloke 20k+30k` | Bloke bildirimi |
| `/gunsonu SITE` | Gün sonu mütabakat |
| `/partner` | Legacy partner kasaları |
| `/provider` | Legacy sağlayıcı kasaları |
| `/anlik` | Anlık risk durumu |

## Ortam Değişkenleri

```bash
MICROSOFT_APP_ID=       # Azure Bot Registration
MICROSOFT_APP_PASSWORD= # Azure Bot Password
SUPABASE_URL=           # Supabase URL
SUPABASE_ANON_KEY=      # Supabase anon key
API_BASE_URL=           # Artisan API
BACKEND_BASE_URL=       # Backend base
LEGACY_API_BASE=        # Legacy API
ADMIN_IDS=              # Admin user IDs (virgülle ayrılmış)
PORT=3978               # HTTP port
```

## Deploy

1. **Supabase:** `supabase_migrations/001_create_teams_channels.sql` çalıştır
2. **Azure:** Bot Services → Create → App ID/Password al
3. **Vercel:** `vercel --prod` ile deploy et, env değişkenlerini ekle
4. **Teams:** App Manifest yükle, botu takıma ekle
