// 御神籤の文面。夜更かし神社の社務所らしく、夜と灯りをモチーフにしつつ、
// チャンネルの空気（神様の「さん」付け、井戸端会議のゆるさ、推し神様、
// 遥拝、縁結び・縁切り、お香やパワーストーン、「自己責任で」の一言）を
// ちりばめたオリジナルの神託・項目別運勢。ランクごとに複数の神託を持ち、
// 引くたびに組み合わせが変わる。メンバー個人の性格付けはしない。

export type Rank = "大吉" | "吉" | "中吉" | "小吉" | "末吉" | "凶";

export type WishKey = "sogo" | "renai" | "shigoto" | "kinun" | "kenko" | "yofukashi";

export const WISHES: { key: WishKey; label: string; keywords: string[] }[] = [
  {
    key: "sogo",
    label: "総合運",
    keywords: ["おみくじ", "御神籤", "占い", "タロット", "推し神様", "参拝", "運勢"],
  },
  {
    key: "renai",
    label: "恋愛・縁結び",
    keywords: ["縁結び", "縁切り", "愛の説教", "恋"],
  },
  {
    key: "shigoto",
    label: "仕事・学業",
    keywords: ["辞書", "日本語", "クイズ", "自己紹介", "呼ばれる"],
  },
  {
    key: "kinun",
    label: "金運",
    keywords: ["パワーストーン", "石", "供物", "好物", "アイテム"],
  },
  {
    key: "kenko",
    label: "健康",
    keywords: ["お香", "お祓い", "生霊", "ポルターガイスト", "霊視"],
  },
  {
    key: "yofukashi",
    label: "夜更かし運",
    keywords: ["心霊スポット", "フリートーク", "井戸端会議", "雑談", "日記"],
  },
];

export const RANK_WEIGHTS: { rank: Rank; weight: number }[] = [
  { rank: "大吉", weight: 12 },
  { rank: "吉", weight: 22 },
  { rank: "中吉", weight: 20 },
  { rank: "小吉", weight: 18 },
  { rank: "末吉", weight: 16 },
  { rank: "凶", weight: 12 },
];

// ランクの色味（朱〜藍）。凶も「厄落としの合図」として前向きに扱う。
export const RANK_COLORS: Record<Rank, string> = {
  大吉: "#c73e2e",
  吉: "#d4622a",
  中吉: "#e8862e",
  小吉: "#b8862e",
  末吉: "#5a7a8c",
  凶: "#3d4a7a",
};

type Oracle = { poem: string; message: string };

export const ORACLES: Record<Rank, Oracle[]> = {
  大吉: [
    {
      poem: "提灯の 灯りの下で 井戸端会議\n神様たちも 笑って聞いてる",
      message:
        "今夜のあなたは、社務所の真ん中の席にいます。願いごとは遠慮なく声に出して大丈夫。神様たちも、きっと耳を澄ませていますよ。",
    },
    {
      poem: "推し神様 振り向く夜に 星満ちて\n歩む参道 花の開く",
      message:
        "追い風が吹いています。迷っていた一歩は、今が踏み出しどき。夜更かしの分だけ、明日の景色が少し明るくなります。",
    },
    {
      poem: "満ちる月 盃に映り 揺れもせず\n心定まり 事の成る夜",
      message:
        "心が定まれば、事は成ります。大きな願いほど、今夜のうちに紙へ書いて枕元に。あとは神様にお任せでどうぞ。",
    },
  ],
  吉: [
    {
      poem: "灯りひとつ 窓に揺らめき 人を待つ\n訪れ近し 笑顔の客",
      message:
        "良い知らせが近づいています。待つだけでなく、自分から「どうしてる？」と声をかけてみると、縁が動き出します。",
    },
    {
      poem: "夜の霧 晴れて参道 見え始む\n急がぬ歩み 実を結ぶ",
      message:
        "霧が晴れてきました。焦らず一歩ずつ。参拝も人生も、作法より気持ちが大事です。",
    },
    {
      poem: "鈴の音に 鳥居の影も 柔らかく\n縁の糸先 手に触れる",
      message:
        "縁の糸が手に触れています。今夜の何気ない雑談が、明日の扉を開くかもしれません。井戸端会議、あなどれません。",
    },
  ],
  中吉: [
    {
      poem: "半月の 光に浮かぶ 石畳\n踏む足音に 確かさ増す",
      message:
        "半分満ちた月は、これから満ちる月。途中経過を楽しむ余裕が、運を育てます。",
    },
    {
      poem: "社務所の 茶の湯気立つ 夜更けかな\n一息つけば 道も開く",
      message:
        "温かい飲み物で一息つくことが、今夜の開運行動。休むことも立派な前進です。社務所のお茶、どうぞ。",
    },
    {
      poem: "蛍火の 点りて消えて また点る\n小さな光 積み重なる",
      message:
        "小さな成果が積み重なっています。派手さはなくても、確実に明るくなっていますよ。",
    },
  ],
  小吉: [
    {
      poem: "遠くにて 祭囃子の 音かすか\n耳を澄ませば 楽しみ近し",
      message:
        "楽しみは少し先にあります。日常の小さな良い音を拾い集めてみてください。耳を澄ますのも、立派な修行です。",
    },
    {
      poem: "石灯籠 苔むす影に 灯ひとつ\n静かな守り そばにあり",
      message:
        "目立たないけれど、確かな守りがそばにあります。いつもの習慣を丁寧に続けることが吉。パワーストーンも、持ち主をそっと護ります。",
    },
    {
      poem: "夜風吹き 絵馬の音する カタカタと\n願いの返事 少し待て",
      message:
        "願いは届いています。返事は少し先。待つ間にできる準備を、ひとつだけ進めてみましょう。",
    },
  ],
  末吉: [
    {
      poem: "明け方の 空に残れる 星ひとつ\n消えゆく前に 光増す",
      message:
        "今は静かな時期。けれど明け方の一番星のように、最後に光る運です。諦めず、夜を越えましょう。",
    },
    {
      poem: "冬の夜の 参道長く 息白し\n歩み続けて 春に会う",
      message:
        "道のりは長く感じても、歩み続ける人に春は来ます。今夜は無理せず、温かくして休むことも大切です。",
    },
    {
      poem: "水面下 種は静かに 根を伸ばし\n芽吹く日まで 土を守れ",
      message:
        "見えないところで根が伸びています。結果を急がず、土台を守る時期と心得て。遥拝の気持ちで、遠くから見守りましょう。",
    },
  ],
  凶: [
    {
      poem: "雲厚く 月の姿も 見えねども\n雲の上には 光あり",
      message:
        "今夜は雲が厚いだけ。月の光は消えていません。この籤は境内の松に結んで、厄は社務所に預けていってください。お預かりします。",
    },
    {
      poem: "夜更かしの 目に映る影 揺らめけど\n灯をともせば 影は退く",
      message:
        "不安は影のようなもの。部屋の灯りを明るくして、温かいものをどうぞ。心霊スポット日記は、今夜はお休みで。",
    },
    {
      poem: "転びても 石畳には 苔のクッション\n起き上がれば 笑い話",
      message:
        "小さなつまずきは、笑い話の種。今日は早めに休んで、明日の自分に任せましょう。社務所はいつでも開いていますから、またどうぞ。",
    },
  ],
};

export type CategoryKey = "negaigoto" | "renai" | "shigoto" | "kinun" | "kenko" | "yofukashi";

export const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: "negaigoto", label: "願事" },
  { key: "renai", label: "恋愛" },
  { key: "shigoto", label: "仕事・学業" },
  { key: "kinun", label: "金運" },
  { key: "kenko", label: "健康" },
  { key: "yofukashi", label: "夜更かし運" },
];

// 願い事の選択 → 強調する項目
export const WISH_TO_CATEGORY: Record<WishKey, CategoryKey> = {
  sogo: "negaigoto",
  renai: "renai",
  shigoto: "shigoto",
  kinun: "kinun",
  kenko: "kenko",
  yofukashi: "yofukashi",
};

export const CATEGORY_FORTUNES: Record<CategoryKey, Record<Rank, string>> = {
  negaigoto: {
    大吉: "願いは叶う。推し神様に声に出して宣言を。",
    吉: "叶う。人の助けを借りると早い。井戸端会議で相談を。",
    中吉: "半ば叶う。焦らず、参道を一歩ずつ。",
    小吉: "小さな願いから叶い始める。絵馬に書いてみて。",
    末吉: "時はかかるが、叶う兆しあり。遥拝の気持ちで待て。",
    凶: "今は願いの形を整える時。松に結んで社務所へ預けよ。",
  },
  renai: {
    大吉: "縁結びの大吉。素直な言葉が鍵。",
    吉: "良い縁近し。「どうしてる？」の一言から。",
    中吉: "ゆっくり育つ縁。聞き上手が吉。",
    小吉: "小さな気遣いが心に届く。",
    末吉: "待つ恋に光あり。自分磨きを忘れずに。",
    凶: "縁切りもまた縁。執着を手放すと道が開く。",
  },
  shigoto: {
    大吉: "大きな成果あり。任された事は引き受けよ。",
    吉: "順調。段取りの良さが評価される。",
    中吉: "着実に進む。確認を怠らぬこと。",
    小吉: "小さな工夫が大きな差になる。辞書を引くように丁寧に。",
    末吉: "下積みが実る時期。記録を残せ。日記が味方。",
    凶: "無理な引き受けは避けよ。境界を守るが吉。",
  },
  kinun: {
    大吉: "思わぬ入りに恵まれる。お礼の供物を忘れずに。",
    吉: "安定。使って回すお金が運を呼ぶ。",
    中吉: "堅実が吉。大きな買い物は一晩寝かせて。",
    小吉: "小さな節約が積み重なる。石も財布も大切に。",
    末吉: "出費は抑えめに。先行投資は慎重に。",
    凶: "衝動買い注意。今夜は財布の紐を締めて。",
  },
  kenko: {
    大吉: "心身ともに軽やか。よく眠れる夜。",
    吉: "良好。温かい食事と湯船が吉。",
    中吉: "無理は禁物。肩の力を抜くこと。お香で一息。",
    小吉: "小さな不調は早めの休養で回復。",
    末吉: "回復はゆっくり。睡眠を最優先に。",
    凶: "疲れが溜まっている合図。今夜は早めに休め。お祓いより睡眠。",
  },
  yofukashi: {
    大吉: "今夜の夜更かしは神様公認。良い閃きあり。",
    吉: "夜の時間が実り多い。フリートークに花が咲く。",
    中吉: "ほどほどの夜更かしが吉。区切りを決めて。",
    小吉: "夜食は軽めに。温かい飲み物で締めくくれ。",
    末吉: "今夜は早寝が明日の運を育てる。",
    凶: "夜更かしは控えめに。夢の中で社務所へどうぞ。",
  },
};

// チャンネルらしく、神様は「さん」付けで（天照さん、月夜見さん、
// 須佐之男さん、龍神タイプ・稲荷タイプ…）。
export const LUCKY_KAMI = [
  "天照さん",
  "月夜見さん",
  "須佐之男さん",
  "大国主さん",
  "稲荷さん",
  "龍神さん",
  "猿田彦さん",
  "木花咲耶姫さん",
  "弁財天さん",
  "大黒天さん",
];

export const LUCKY_ITEMS = [
  "お香の香り",
  "パワーストーン",
  "御朱印帳",
  "鈴の音",
  "小さな提灯の明かり",
  "温かいお茶",
  "供物のお菓子",
  "月明かり",
  "お気に入りのマグカップ",
  "絵馬",
];

export const LUCKY_ACTIONS = [
  "推し神様に心の中でご挨拶する",
  "近くの神社へ遥拝する",
  "井戸端会議みたいに誰かと雑談する",
  "寝る前に願いをひとつ声に出す",
  "温かい飲み物をゆっくり味わう",
  "窓を開けて夜風に当たる",
  "大切な人に短いお礼を送る",
  "月を探して一礼する",
  "好きな動画を一本、最後まで観る",
  "早めに布団に入って本を読む",
];

export const RANK_ADVICE: Record<Rank, string> = {
  大吉: "良い籤は持ち帰って、願いが叶ったらお礼参りを。推し神様にもご報告を。",
  吉: "持ち帰って財布や手帳に。時々読み返すと吉ですよ。",
  中吉: "持ち帰っても、結んでも。心の向く方へどうぞ。",
  小吉: "結んで運を育てるも良し、持ち帰るも良し。",
  末吉: "境内の松に結び、運が開けるのを待ちましょう。",
  凶: "境内の松に結んで、厄は社務所に預けていってください。",
};

// ランクに応じたおすすめ動画の味付けキーワード
export const RANK_KEYWORDS: Record<Rank, string[]> = {
  大吉: ["推し神様", "縁結び", "おみくじ", "御神籤"],
  吉: ["占い", "タロット", "運勢"],
  中吉: ["参拝", "御朱印", "神社"],
  小吉: ["お香", "パワーストーン", "供物"],
  末吉: ["前世", "過去世", "天国と地獄"],
  凶: ["お祓い", "縁切り", "生霊", "心霊"],
};

const KANJI_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function toKanjiNumber(n: number): string {
  if (n === 100) return "百";
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const tensPart = tens === 0 ? "" : tens === 1 ? "十" : `${KANJI_DIGITS[tens]}十`;
  return `${tensPart}${KANJI_DIGITS[ones] ?? ""}`;
}

export type DrawResult = {
  number: number;
  rank: Rank;
  oracle: Oracle;
  luckyKami: string;
  luckyItem: string;
  luckyAction: string;
};

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) throw new Error("pick from empty list");
  return item;
}

export function drawFortune(): DrawResult {
  const total = RANK_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  let rank: Rank = "吉";
  for (const entry of RANK_WEIGHTS) {
    roll -= entry.weight;
    if (roll <= 0) {
      rank = entry.rank;
      break;
    }
  }
  return {
    number: 1 + Math.floor(Math.random() * 100),
    rank,
    oracle: pick(ORACLES[rank]),
    luckyKami: pick(LUCKY_KAMI),
    luckyItem: pick(LUCKY_ITEMS),
    luckyAction: pick(LUCKY_ACTIONS),
  };
}
