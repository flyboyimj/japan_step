// Built-in phrasebook — works fully offline.
import type { Phrase } from '../lib/types';

type Row = [en: string, ja: string, romaji: string];

const CATS: Record<string, Row[]> = {
  Greetings: [
    ['Hello', 'こんにちは', 'Konnichiwa'],
    ['Good morning', 'おはようございます', 'Ohayou gozaimasu'],
    ['Good evening', 'こんばんは', 'Konbanwa'],
    ['Thank you very much', 'ありがとうございます', 'Arigatou gozaimasu'],
    ['Excuse me / Sorry', 'すみません', 'Sumimasen'],
    ['Yes / No', 'はい / いいえ', 'Hai / Iie'],
    ['I don\'t understand Japanese', '日本語がわかりません', 'Nihongo ga wakarimasen'],
    ['Do you speak English?', '英語を話せますか？', 'Eigo o hanasemasu ka?'],
    ['Please write it down', '書いてください', 'Kaite kudasai'],
    ['Goodbye', 'さようなら', 'Sayounara'],
  ],
  Transportation: [
    ['Where is the station?', '駅はどこですか？', 'Eki wa doko desu ka?'],
    ['Which platform for this train?', 'この電車は何番線ですか？', 'Kono densha wa nan-ban-sen desu ka?'],
    ['Does this train stop at ___?', 'この電車は___に止まりますか？', 'Kono densha wa ___ ni tomarimasu ka?'],
    ['I want to go to ___', '___に行きたいです', '___ ni ikitai desu'],
    ['One ticket to ___, please', '___まで一枚お願いします', '___ made ichi-mai onegai shimasu'],
    ['I missed my stop', '降りる駅を乗り過ごしました', 'Oriru eki o norisugoshimashita'],
    ['I took the wrong train', '電車を間違えました', 'Densha o machigaemashita'],
    ['Where is the elevator?', 'エレベーターはどこですか？', 'Erebeetaa wa doko desu ka?'],
    ['Where are the coin lockers?', 'コインロッカーはどこですか？', 'Koin rokkaa wa doko desu ka?'],
    ['My IC card doesn\'t work', 'ICカードが使えません', 'IC kaado ga tsukaemasen'],
    ['Please take me to this address', 'この住所までお願いします', 'Kono juusho made onegai shimasu'],
    ['Please stop here', 'ここで止めてください', 'Koko de tomete kudasai'],
  ],
  Restaurants: [
    ['A table for ___ people, please', '___人です', '___ nin desu'],
    ['Do you have an English menu?', '英語のメニューはありますか？', 'Eigo no menyuu wa arimasu ka?'],
    ['What do you recommend?', 'おすすめは何ですか？', 'Osusume wa nan desu ka?'],
    ['This one, please', 'これをお願いします', 'Kore o onegai shimasu'],
    ['I am allergic to ___', '___アレルギーがあります', '___ arerugii ga arimasu'],
    ['I don\'t eat meat or fish', '肉と魚は食べられません', 'Niku to sakana wa taberaremasen'],
    ['No pork, please', '豚肉なしでお願いします', 'Butaniku nashi de onegai shimasu'],
    ['Water, please', 'お水をください', 'Omizu o kudasai'],
    ['The check, please', 'お会計お願いします', 'Okaikei onegai shimasu'],
    ['Can I pay by card?', 'カードで払えますか？', 'Kaado de haraemasu ka?'],
    ['It was delicious', 'ごちそうさまでした', 'Gochisousama deshita'],
  ],
  Shopping: [
    ['How much is this?', 'これはいくらですか？', 'Kore wa ikura desu ka?'],
    ['Can I try this on?', '試着してもいいですか？', 'Shichaku shite mo ii desu ka?'],
    ['Do you have a larger size?', 'もっと大きいサイズはありますか？', 'Motto ookii saizu wa arimasu ka?'],
    ['Tax-free, please (show passport)', '免税でお願いします', 'Menzei de onegai shimasu'],
    ['I don\'t need a bag', '袋はいりません', 'Fukuro wa irimasen'],
    ['Just looking, thank you', '見ているだけです', 'Mite iru dake desu'],
    ['Can I pay by card?', 'カードで払えますか？', 'Kaado de haraemasu ka?'],
  ],
  Hotels: [
    ['I have a reservation', '予約しています', 'Yoyaku shite imasu'],
    ['Check-in, please', 'チェックインお願いします', 'Chekku-in onegai shimasu'],
    ['Can you keep my luggage?', '荷物を預かってもらえますか？', 'Nimotsu o azukatte moraemasu ka?'],
    ['What is the Wi-Fi password?', 'Wi-Fiのパスワードは何ですか？', 'Waifai no pasuwaado wa nan desu ka?'],
    ['What time is checkout?', 'チェックアウトは何時ですか？', 'Chekku-auto wa nan-ji desu ka?'],
    ['Please call a taxi', 'タクシーを呼んでください', 'Takushii o yonde kudasai'],
  ],
  Medical: [
    ['I feel sick', '気分が悪いです', 'Kibun ga warui desu'],
    ['I need a doctor', '医者が必要です', 'Isha ga hitsuyou desu'],
    ['Where is a pharmacy?', '薬局はどこですか？', 'Yakkyoku wa doko desu ka?'],
    ['It hurts here', 'ここが痛いです', 'Koko ga itai desu'],
    ['I have a fever', '熱があります', 'Netsu ga arimasu'],
    ['I am diabetic', '糖尿病です', 'Tounyoubyou desu'],
    ['I am allergic to penicillin', 'ペニシリンアレルギーがあります', 'Penishirin arerugii ga arimasu'],
    ['Is there an English-speaking doctor?', '英語を話せる医者はいますか？', 'Eigo o hanaseru isha wa imasu ka?'],
  ],
  Emergencies: [
    ['Help!', '助けて！', 'Tasukete!'],
    ['Please call an ambulance', '救急車を呼んでください', 'Kyuukyuusha o yonde kudasai'],
    ['Please call the police', '警察を呼んでください', 'Keisatsu o yonde kudasai'],
    ['I lost my passport', 'パスポートをなくしました', 'Pasupooto o nakushimashita'],
    ['I lost my wallet', '財布をなくしました', 'Saifu o nakushimashita'],
    ['I am lost', '道に迷いました', 'Michi ni mayoimashita'],
    ['Fire!', '火事だ！', 'Kaji da!'],
    ['Where is the evacuation area?', '避難所はどこですか？', 'Hinanjo wa doko desu ka?'],
  ],
  Directions: [
    ['Where is ___?', '___はどこですか？', '___ wa doko desu ka?'],
    ['Is it far?', '遠いですか？', 'Tooi desu ka?'],
    ['Can I walk there?', '歩いて行けますか？', 'Aruite ikemasu ka?'],
    ['Please show me on the map', '地図で教えてください', 'Chizu de oshiete kudasai'],
    ['Right / Left / Straight', '右 / 左 / まっすぐ', 'Migi / Hidari / Massugu'],
    ['Where is the restroom?', 'トイレはどこですか？', 'Toire wa doko desu ka?'],
  ],
  Everyday: [
    ['Is it okay to take a photo?', '写真を撮ってもいいですか？', 'Shashin o totte mo ii desu ka?'],
    ['Please speak slowly', 'ゆっくり話してください', 'Yukkuri hanashite kudasai'],
    ['One more time, please', 'もう一度お願いします', 'Mou ichido onegai shimasu'],
    ['Is there free Wi-Fi?', '無料Wi-Fiはありますか？', 'Muryou waifai wa arimasu ka?'],
    ['Where can I charge my phone?', '携帯を充電できる場所はありますか？', 'Keitai o juuden dekiru basho wa arimasu ka?'],
    ['It\'s okay / No problem', '大丈夫です', 'Daijoubu desu'],
  ],
};

export const PHRASE_CATEGORIES = Object.keys(CATS);

export const PHRASES: Phrase[] = Object.entries(CATS).flatMap(([category, rows]) =>
  rows.map(([en, ja, romaji], i) => ({ id: `${category}-${i}`, en, ja, romaji, category })),
);

/** Simple offline lookup: exact/fuzzy match against the phrasebook. */
export function offlineTranslate(text: string, target: 'ja' | 'en'): Phrase | null {
  const t = text.trim().toLowerCase().replace(/[?!.。？！]/g, '');
  if (!t) return null;
  const key = (p: Phrase) => (target === 'ja' ? p.en : p.ja).toLowerCase().replace(/[?!.。？！]/g, '');
  return PHRASES.find((p) => key(p) === t) ?? PHRASES.find((p) => key(p).includes(t) || t.includes(key(p))) ?? null;
}

// --- Help phrases for railway staff (Real-time assistance) ---
export const STAFF_PHRASES: Record<string, Row> = {
  right_train: ['Is this the right train to ___?', 'この電車は___に行きますか？', 'Kono densha wa ___ ni ikimasu ka?'],
  missed_stop: ['I missed my stop. How do I go back to ___?', '降りる駅を乗り過ごしました。___に戻るにはどうすればいいですか？', 'Oriru eki o norisugoshimashita. ___ ni modoru ni wa dou sureba ii desu ka?'],
  missed_train: ['I missed my train. What should I do with my ticket?', '電車に乗り遅れました。この切符はどうすればいいですか？', 'Densha ni noriokuremashita. Kono kippu wa dou sureba ii desu ka?'],
  wrong_train: ['I boarded the wrong train. I want to go to ___.', '電車を間違えました。___に行きたいです。', 'Densha o machigaemashita. ___ ni ikitai desu.'],
  lost: ['I am lost. I want to go to ___.', '道に迷いました。___に行きたいです。', 'Michi ni mayoimashita. ___ ni ikitai desu.'],
  platform: ['Which platform is the train to ___?', '___行きの電車は何番線ですか？', '___ yuki no densha wa nan-ban-sen desu ka?'],
  exit: ['Which exit is closest to ___?', '___に一番近い出口はどこですか？', '___ ni ichiban chikai deguchi wa doko desu ka?'],
  ticket: ['I would like a ticket to ___. How much is it?', '___までの切符をください。いくらですか？', '___ made no kippu o kudasai. Ikura desu ka?'],
  staff: ['Excuse me, I need help. I don\'t speak Japanese.', 'すみません、助けてください。日本語が話せません。', 'Sumimasen, tasukete kudasai. Nihongo ga hanasemasen.'],
};
