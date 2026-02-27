import {
    TeamsActivityHandler,
    TurnContext,
    MessageFactory,
} from 'botbuilder';
import { handleStart, handleId, handleKurulum } from './commands';
import { createStatusCard } from '../cards/cardBuilder';

/**
 * PayPaTeamsBot — TeamsActivityHandler.
 * 
 * Telegram botundaki registerAllCommands + middleware chain'in Teams karşılığı.
 * Gelen mesajları parse eder, komut / metin ayrımı yapar ve ilgili handler'a yönlendirir.
 */
export class PayPaTeamsBot extends TeamsActivityHandler {

    constructor() {
        super();

        // ─── Mesaj geldiğinde ──────────────────────────────
        this.onMessage(async (context: TurnContext, next) => {
            const text = (context.activity.text || '').trim();

            // Bot mention'ını temizle (@PayPaBot kasa → kasa)
            const cleanedText = this.removeMention(context, text);

            console.log(`📥 [MESSAGE] Gelen: "${cleanedText}"`);
            console.log(`👤 [MESSAGE] User: ${context.activity.from?.name} (${context.activity.from?.id})`);
            console.log(`💬 [MESSAGE] Conv: ${context.activity.conversation?.id}`);

            // Komutu parse et
            const { command, args } = this.parseCommand(cleanedText);

            if (command) {
                await this.routeCommand(context, command, args);
            } else {
                // Komut değilse bilgi mesajı
                await context.sendActivity(
                    'ℹ️ Komut tanınmadı. Kullanılabilir komutları görmek için `/start` yazın.'
                );
            }

            await next();
        });

        // ─── Bot kanala eklendiğinde ──────────────────────
        this.onMembersAdded(async (context, next) => {
            const membersAdded = context.activity.membersAdded || [];
            for (const member of membersAdded) {
                if (member.id !== context.activity.recipient?.id) {
                    continue; // Sadece bot eklendiğinde mesaj gönder
                }
                const card = createStatusCard(
                    'success',
                    'PAYPA Bot Aktif',
                    'Bot bu kanala başarıyla eklendi. Başlamak için `/kurulum [TIP]` komutunu kullanın.'
                );
                await context.sendActivity({ attachments: [card] });
            }
            await next();
        });

        // ─── Hata yakalama ────────────────────────────────
        this.onTurnError = async (context: TurnContext, error: Error) => {
            console.error(`❌ [ERROR] Hata:`, error);
            try {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'Bot Hatası', `Bir hata oluştu: ${error.message}`)
                    ]
                });
            } catch (sendError) {
                console.error('❌ [ERROR] Hata mesajı gönderilemedi:', sendError);
            }
        };
    }

    /**
     * Bot mention'ını metinden temizle.
     * Teams'te mesajlar genelde "<at>BotName</at> komut" formatında gelir.
     */
    private removeMention(context: TurnContext, text: string): string {
        // Activity'deki entities'den mention'ı bul
        const mentions = context.activity.entities?.filter(e => e.type === 'mention') || [];
        let cleanText = text;
        for (const mention of mentions) {
            if (mention.mentioned?.id === context.activity.recipient?.id) {
                // Bot'un mention'ını kaldır
                const mentionText = mention.text || '';
                cleanText = cleanText.replace(mentionText, '').trim();
            }
        }
        // HTML tag'lerini de temizle (<at>...</at>)
        cleanText = cleanText.replace(/<at[^>]*>.*?<\/at>/gi, '').trim();
        return cleanText;
    }

    /**
     * Metni komut + argüman olarak parse et.
     * "/" ön eki opsiyoneldir (Teams'te genellikle mention ile kullanılır).
     */
    private parseCommand(text: string): { command: string | null; args: string } {
        if (!text) return { command: null, args: '' };

        // "/" ile başlıyorsa veya düz komut
        const match = text.match(/^\/?(\w+)\s*(.*)/s);
        if (!match) return { command: null, args: '' };

        return {
            command: match[1].toLowerCase(),
            args: match[2]?.trim() || '',
        };
    }

    /**
     * Komut yönlendirici — Telegram botundaki registerAllCommands karşılığı.
     */
    private async routeCommand(context: TurnContext, command: string, args: string): Promise<void> {
        console.log(`🎯 [COMMAND] Routing: /${command} args="${args}"`);

        switch (command) {
            case 'start':
            case 'baslat':
                await handleStart(context);
                break;

            case 'id':
                await handleId(context);
                break;

            case 'kurulum':
            case 'setup':
                await handleKurulum(context, args);
                break;

            // ─── Faz 3'te eklenecek komutlar ─────────────────
            case 'kasa':
                await context.sendActivity('🚧 `/kasa` komutu yakında aktif olacak.');
                break;

            case 'site':
            case 'siteler':
                await context.sendActivity('🚧 `/site` komutu yakında aktif olacak.');
                break;

            case 'departman':
            case 'departmanlar':
                await context.sendActivity('🚧 `/departman` komutu yakında aktif olacak.');
                break;

            case 'anlik':
                await context.sendActivity('🚧 `/anlik` komutu yakında aktif olacak.');
                break;

            // ─── Faz 4'te eklenecek komutlar ─────────────────
            case 'uygunluk':
                await context.sendActivity('🚧 `/uygunluk` komutu yakında aktif olacak.');
                break;

            case 'bloke':
                await context.sendActivity('🚧 `/bloke` komutu yakında aktif olacak.');
                break;

            case 'gunsonu':
                await context.sendActivity('🚧 `/gunsonu` komutu yakında aktif olacak.');
                break;

            case 'partner':
                await context.sendActivity('🚧 `/partner` komutu yakında aktif olacak.');
                break;

            case 'provider':
                await context.sendActivity('🚧 `/provider` komutu yakında aktif olacak.');
                break;

            case 'yardim':
            case 'help':
                await handleStart(context);
                break;

            default:
                await context.sendActivity(
                    `⚠️ \`/${command}\` tanınmayan bir komut. \`/start\` yazarak komut listesini görebilirsiniz.`
                );
                break;
        }
    }
}
