import * as restify from 'restify';
import {
  CloudAdapter,
  ConfigurationBotFrameworkAuthentication,
  ConfigurationBotFrameworkAuthenticationOptions,
} from 'botbuilder';
import { PayPaTeamsBot } from './bot/activityHandler';
import { MICROSOFT_APP_ID, MICROSOFT_APP_PASSWORD, PORT } from './config';

// ─── Bot Framework Authentication ────────────────────
const botFrameworkAuthentication = new ConfigurationBotFrameworkAuthentication(
  {} as ConfigurationBotFrameworkAuthenticationOptions,
  {
    MicrosoftAppId: MICROSOFT_APP_ID,
    MicrosoftAppPassword: MICROSOFT_APP_PASSWORD,
    MicrosoftAppType: 'MultiTenant',
  } as any
);

// ─── Adapter ─────────────────────────────────────────
const adapter = new CloudAdapter(botFrameworkAuthentication);

// Global error handler
adapter.onTurnError = async (context, error) => {
  console.error(`❌ [ADAPTER] Hata:`, error);
  try {
    await context.sendActivity('❌ Bir hata oluştu. Lütfen tekrar deneyin.');
  } catch {
    console.error('❌ [ADAPTER] Hata mesajı gönderilemedi');
  }
};

// ─── Bot Instance ────────────────────────────────────
const bot = new PayPaTeamsBot();

// ─── HTTP Server ─────────────────────────────────────
const server = restify.createServer();
server.use(restify.plugins.bodyParser());

// Webhook endpoint — Teams'in mesaj göndereceği adres
server.post('/api/messages', async (req, res) => {
  try {
    await adapter.process(req, res, (context) => bot.run(context));
  } catch (error: any) {
    console.error('❌ [WEBHOOK] Mesaj işleme hatası:', error);
    res.send(500, { error: error.message });
  }
});

// Health check / ping
server.get('/api/ping', (req, res, next) => {
  res.send(200, {
    ok: true,
    message: 'Pong',
    timestamp: new Date().toISOString(),
    bot: 'PAYPA Teams Bot',
  });
  next();
});

// Risk cron — Vercel cron veya harici scheduler tarafından çağrılır
server.get('/api/risk-cron', async (req, res, next) => {
  try {
    const { handleRiskCron } = await import('./api/cron');
    const result = await handleRiskCron();
    res.send(result.ok ? 200 : 500, result);
  } catch (error: any) {
    res.send(500, { ok: false, error: error.message });
  }
  next();
});

// Health check — detaylı hata istatistikleri
server.get('/api/health', async (req, res, next) => {
  try {
    const { handleHealthCheck } = await import('./api/cron');
    const result = await handleHealthCheck();
    res.send(200, result);
  } catch (error: any) {
    res.send(500, { ok: false, error: error.message });
  }
  next();
});

// Status page
server.get('/', (req, res, next) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PAYPA Teams Bot</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #000;
    }
    .card {
      background: #fff;
      padding: 60px 40px;
      border: 1px solid #000;
      max-width: 400px;
      width: 100%;
      text-align: center;
    }
    h1 {
      font-size: 24px;
      font-weight: 400;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 20px;
    }
    .badge {
      background: #000;
      color: #fff;
      padding: 8px 16px;
      display: inline-block;
      font-size: 14px;
      font-weight: 300;
      letter-spacing: 1px;
    }
    p {
      margin: 10px 0;
      font-size: 14px;
      font-weight: 300;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>PAYPA Teams Bot</h1>
    <div class="badge">Aktif</div>
    <p>Microsoft Teams Financial Reporting Bot</p>
    <p style="font-size:11px; color:#999;">${new Date().toISOString()}</p>
  </div>
</body>
</html>`);
  next();
});

// ─── Start ───────────────────────────────────────────
server.listen(PORT, () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🤖 PAYPA Teams Bot');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`🔗 Listening: http://localhost:${PORT}`);
  console.log(`📡 Webhook:   http://localhost:${PORT}/api/messages`);
  console.log(`🏓 Health:    http://localhost:${PORT}/api/ping`);
  console.log(`🔑 App ID:    ${MICROSOFT_APP_ID ? 'Configured ✅' : 'NOT SET ❌'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Bot çalışıyor!');
});
