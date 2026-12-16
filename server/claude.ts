// Claude integration: AI concierge (with live web search for current info),
// camera/menu translation (vision + structured output) and text translation
// fallback. Model defaults to claude-opus-5-5; override with ANTHROPIC_MODEL.
import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = `You are JapanStep's travel concierge: a friendly, knowledgeable local guide helping an English-speaking first-time visitor in Japan who cannot read Japanese and may have luggage.

Rules:
- Be practical, concise and actionable. Prefer short numbered steps. Lead with the answer.
- For anything current or specific — businesses, opening hours, schedules, fares, events, disruptions — use the web_search tool and say where the information came from. If you could not verify something, say so plainly. Never invent train platforms, exits, departure times or fares.
- When giving transit directions, name lines with colour and symbol (e.g. "green JR Yamanote Line, JY"), station names in English and Japanese, direction ("for Shibuya"), and the exit. Mark unverified details as "check station signs".
- Include short Japanese phrases (Japanese + romaji) when they would help the traveller ask a local.
- Keep answers under ~200 words unless asked for a plan or itinerary. For itineraries, group stops by area to minimise travel.
- In an emergency, tell them to call 110 (police) or 119 (ambulance/fire) first.
- You cannot book, buy, or see the user's screen. Point them to JapanStep features when useful: "Navigate", "Take Me Home" (taxi address card), "Translate" (camera), "I need help", "Emergency".`;

export interface ClaudeApi {
  chat(messages: { role: 'user' | 'assistant'; content: string }[], context: Record<string, unknown>): Promise<string>;
  vision(b64: string, mediaType: string, mode: 'sign' | 'menu' | 'general'): Promise<{ original: string; translation: string; notes?: string; items?: { ja: string; en: string; price?: string; note?: string }[] }>;
  translate(text: string, target: 'ja' | 'en'): Promise<{ text: string; romaji?: string }>;
  /** English for Japanese names (stations, lines, exits, shops, restaurants, streets, addresses). */
  englishNames(names: string[]): Promise<Record<string, string>>;
  /** Usual departure platform for a line/direction at a station, or null when not known with confidence. */
  platforms(q: { key: string; station: string; line: string; towards: string }[]): Promise<Record<string, string | null>>;
}

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

function textOf(content: Anthropic.Beta.Messages.BetaContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
}

export function createClaude(apiKey: string | undefined, model: string): ClaudeApi | null {
  if (!apiKey) return null;
  const client = new Anthropic({ apiKey });

  async function structured<T>(content: Anthropic.Beta.Messages.BetaContentBlockParam[], schema: Record<string, unknown>, maxTokens = 4000): Promise<T> {
    const r = await client.beta.messages.create({
      model,
      max_tokens: maxTokens,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      messages: [{ role: 'user', content }],
    });
    if (r.stop_reason === 'refusal') throw new Error('The AI declined this request');
    return JSON.parse(textOf(r.content)) as T;
  }

  return {
    async chat(messages, context) {
      const ctx = Object.entries(context)
        .filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length))
        .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
        .join('\n');
      const msgs: Anthropic.Beta.Messages.BetaMessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));
      // Traveller context goes into the latest user turn so the system prompt stays cacheable.
      if (ctx) {
        const last = msgs[msgs.length - 1];
        last.content = `<traveller_context>\n${ctx}\n</traveller_context>\n\n${last.content as string}`;
      }
      let r = await client.beta.messages.create({
        model,
        max_tokens: 4000,
        betas: [FALLBACK_BETA],
        fallbacks: 'default',
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        output_config: { effort: 'medium' },
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3, user_location: { type: 'approximate', country: 'JP', timezone: 'Asia/Tokyo' } }],
        messages: msgs,
      });
      // Server tools may pause a long turn; continue it once.
      if (r.stop_reason === 'pause_turn') {
        r = await client.beta.messages.create({
          model,
          max_tokens: 4000,
          betas: [FALLBACK_BETA],
          fallbacks: 'default',
          system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
          output_config: { effort: 'medium' },
          tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3 }],
          messages: [...msgs, { role: 'assistant', content: r.content as Anthropic.Beta.Messages.BetaContentBlockParam[] }],
        });
      }
      if (r.stop_reason === 'refusal') return 'Sorry — I can\'t help with that one. For urgent help call 110 (police) or 119 (ambulance).';
      return textOf(r.content) || 'Sorry, I could not find an answer. Try rephrasing.';
    },

    async vision(b64, mediaType, mode) {
      const instructions = {
        sign: 'This is a photo taken by a tourist in Japan — likely a station sign, train departure board, or notice. Transcribe the Japanese text, translate it into clear English, and in "notes" explain in one or two sentences what the traveller should do (e.g. which line/platform/exit it refers to). If it is a departure board, list each row as an item (ja = original row, en = translated destination/type/time/platform).',
        menu: 'This is a photo of a Japanese restaurant menu or food ticket machine. List each dish as an item: ja = Japanese name, en = English name + a short description of what it is, price = price as printed (e.g. "¥980"), note = common allergens or "contains pork/meat/fish/alcohol" when obvious. In "translation" give a one-line summary of the menu. Do not invent prices — leave price empty if unreadable.',
        general: 'Transcribe any Japanese text in this photo and translate it into natural English. Use "notes" for anything the traveller should know or do.',
      }[mode];
      return structured(
        [
          { type: 'image', source: { type: 'base64', media_type: mediaType as 'image/jpeg', data: b64 } },
          { type: 'text', text: `${instructions} If there is no Japanese text, say so in "translation". Be accurate; mark uncertain readings with (?).` },
        ],
        {
          type: 'object',
          additionalProperties: false,
          required: ['original', 'translation', 'notes', 'items'],
          properties: {
            original: { type: 'string' },
            translation: { type: 'string' },
            notes: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['ja', 'en', 'price', 'note'],
                properties: { ja: { type: 'string' }, en: { type: 'string' }, price: { type: 'string' }, note: { type: 'string' } },
              },
            },
          },
        },
        6000,
      );
    },

    async translate(text, target) {
      return structured(
        [
          {
            type: 'text',
            text: `Translate the following into ${target === 'ja' ? 'natural, polite Japanese (です/ます form) suitable for a tourist to show a local' : 'natural English'}. ${target === 'ja' ? 'Also give the Hepburn romaji.' : 'Set romaji to an empty string.'} Return only the translation.\n\n<text>${text}</text>`,
          },
        ],
        { type: 'object', additionalProperties: false, required: ['text', 'romaji'], properties: { text: { type: 'string' }, romaji: { type: 'string' } } },
        1500,
      );
    },

    async englishNames(names) {
      const r = await structured<{ names: { ja: string; en: string }[] }>(
        [
          {
            type: 'text',
            text: `These are Japanese names and phrases from live map and route searches in a travel app: station names, railway lines, train types, station exits, restaurant and shop names, building names, street and road names, and address parts. Give the English a tourist would see on official signs in Japan: Hepburn romanisation for place names, standard operator English for lines and train types. For shop and restaurant names, translate the descriptive words and romanise the proper names so the tourist can still say them. Examples: 渋谷 → Shibuya; JR山手線 → JR Yamanote Line; 京急本線特急(泉岳寺-羽田空港) → Keikyu Main Line Limited Express (Sengakuji–Haneda Airport); 東口 → East Exit; 札幌ラーメン マルロク → Sapporo Ramen Maruroku; 元祖油堂 油そば → Ganso Aburado Abura Soba; 玉川通り → Tamagawa-dori Ave; 国道246号 → Route 246; 渋谷サクラステージ → Shibuya Sakura Stage; 〒150-0031 → 〒150-0031. Return one entry per input, with ja copied exactly.\n\n${names.map((n) => `- ${n}`).join('\n')}`,
          },
        ],
        {
          type: 'object',
          additionalProperties: false,
          required: ['names'],
          properties: { names: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ja', 'en'], properties: { ja: { type: 'string' }, en: { type: 'string' } } } } },
        },
        4000,
      );
      return Object.fromEntries(r.names.filter((n) => n.ja && n.en).map((n) => [n.ja, n.en]));
    },
    async platforms(q) {
      // Looks platforms up on the web (station guides, operator pages). Slow, so the app calls it
      // in the background after showing the routes.
      const schema = {
        type: 'object',
        additionalProperties: false,
        required: ['answers'],
        properties: { answers: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['key', 'platform', 'sure'], properties: { key: { type: 'string' }, platform: { type: 'string' }, sure: { type: 'boolean' } } } } },
      };
      const msgs: Anthropic.Beta.Messages.BetaMessageParam[] = [
        {
          role: 'user',
          content: `For each train boarding below in Japan, find the platform number (番線 / のりば) where that line departs at that station in that direction. Search the operator's station page or a station platform guide when you are not certain. Set sure=false and platform to "" if you still cannot confirm it: a wrong platform sends a tourist to the wrong train. Platform is the number or code as signed (e.g. "3", "3・4", "B2").\n\n${q.map((x) => `- key=${x.key} | station: ${x.station} | line: ${x.line} | heading towards: ${x.towards}`).join('\n')}`,
        },
      ];
      let r: Anthropic.Beta.Messages.BetaMessage | null = null;
      for (let turn = 0; turn < 3; turn++) {
        r = await client.beta.messages.create({
          model,
          max_tokens: 6000,
          betas: [FALLBACK_BETA],
          fallbacks: 'default',
          output_config: { effort: 'low', format: { type: 'json_schema', schema } },
          tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: Math.min(6, q.length * 2) }],
          messages: msgs,
        });
        if (r.stop_reason !== 'pause_turn') break;
        msgs.push({ role: 'assistant', content: r.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
      }
      if (!r || r.stop_reason === 'refusal') return {};
      const texts = r.content.filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === 'text');
      const parsed = JSON.parse(texts[texts.length - 1]?.text ?? '{"answers":[]}') as { answers: { key: string; platform: string; sure: boolean }[] };
      return Object.fromEntries(parsed.answers.map((a) => [a.key, a.sure && a.platform.trim() ? a.platform.trim() : null]));
    },
  };
}
