// 潮よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、気象庁「潮汐の仕組み」と、国立天文台 暦計算室「暦Wiki」の潮汐のページ（しくみ・大潮小潮・月潮間隔・日潮不等）に
// 書いてあることだけ（2026-11-28・11-30 に読んだ。要点は共有フォルダ games/shio-research.md）。
// 中潮・長潮・若潮は読んだページに無いので扱わない。潮の時刻・高さの予報（潮位表）も扱わない。
// 月の形よみ（tsuki-katachi：月の満ち欠け）・しけよみ（波の高さ）とは重ねない。
// 1問は、手がかり（月の形・説明・英語の呼び方・数）から潮の言葉（9つ）を選ぶ（正解したら2段目「そうなるわけは？」）か、
// 潮の決まりの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    jma: ["気象庁「潮汐の仕組み」", "https://ds.data.jma.go.jp/gmd/kaiyou/db/tide/knowledge/tide/choseki.html"],
    shikumi: ["国立天文台 暦Wiki「潮汐/しくみ」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/C4ACBCAE2FA4B7A4AFA4DF.html"],
    oshio: ["国立天文台 暦Wiki「潮汐/大潮小潮」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/C4ACBCAE2FC2E7C4ACBEAEC4AC.html"],
    getcho: ["国立天文台 暦Wiki「潮汐/月潮間隔」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/C4ACBCAE2FB7EEC4ACB4D6B3D6.html"],
    nicho: ["国立天文台 暦Wiki「潮汐/日潮不等」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/C4ACBCAE2FC6FCC4ACC9D4C5F9.html"],
  };

  // 1段目の答えになる潮の言葉（9つ）
  const TERMS = ["大潮", "小潮", "満潮", "干潮", "潮差", "潮齢", "月潮間隔", "日潮不等", "潮汐力"];
  // まぎらわしい相手（むずかしいは必ず選び肢に入れる）
  const PAIR = { 0: 1, 1: 0, 2: 3, 3: 2, 4: 7, 7: 4, 5: 6, 6: 5, 8: 0 };

  // 2段目「そうなるわけは？」の6つ。名前と sub に1段目の答えの言葉を書かない（書くと1段目の答えから2段目が見えてしまう）
  const GROUPS = {
    kasanaru: { name: "月と太陽の力が重なる", sub: "そろうか、反対向き" },
    yowameau: { name: "月と太陽の力が弱め合う", sub: "向きが直角にずれる" },
    nobiru: { name: "地球が引き伸ばされる", sub: "陸より海が動く" },
    chijimu: { name: "地球の中心へ縮められる", sub: "伸びる向きと直角" },
    okure: { name: "海水の動きが遅れる", sub: "すぐには動けない" },
    sekido: { name: "月が赤道面から離れる", sub: "北や南に寄る" },
  };
  const GRP_WHY = {
    kasanaru: "新月（朔）と満月（望）のころは、月と太陽の力が重なり合うので大潮になります。",
    yowameau: "上弦と下弦のころは、月と太陽の向きが直角にずれて力が弱め合うので小潮になります。",
    nobiru: "月の引力の差で、地球は月の側とその反対側へ引き伸ばされます。陸より海が動きやすいので、満潮として現れます。",
    chijimu: "引き伸ばされる向きと直角の向きでは、地球の中心のほうへ縮められます。これが干潮として現れます。",
    okure: "海水は月に合わせてすぐには動けず、動くのに時間がかかります。そのずれが月潮間隔です。",
    sekido: "月が赤道面の上にあると日潮不等は小さく、赤道面から北に寄ると大きくなります。",
  };
  const GK = Object.keys(GROUPS);
  const GOF = { 0: "kasanaru", 1: "yowameau", 2: "nobiru", 3: "chijimu", 6: "okure", 7: "sekido" };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { tsuki: "月と潮", setsumei: "潮の説明", eigo: "英語の名前", kimari: "潮の決まり" };

  // 言葉の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手（PAIR）を必ず入れる
  function distract(R, a, lv) {
    const all = TERMS.map((_, i) => i).filter((i) => i !== a);
    if (lv === 0) return pickN(R, all, 2);
    if (lv === 2) { const p = PAIR[a]; return [p, ...pickN(R, all.filter((i) => i !== p), 2)]; }
    return pickN(R, all, 3);
  }
  // 言葉を選ぶ問題。st：答えの番号（TERMS）、sit：問いの言い方、col：MEDIA の名前
  function act(st, sit, col) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, st, lv);
      return { type: "act", media: MEDIA[col], q: sit[si], opts: shuffle(R, [st, ...ds]).map((i) => TERMS[i]), ans: TERMS[st], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // A：言葉を答える問題。two：2段目（そうなるわけ）を出すか。手がかりがわけを言ってしまう問題と、わけを1つに決められない言葉（潮差・潮齢・潮汐力）は出さない
  const A = (id, lv, st, col, src, name, look, key, why, sit, two = true) =>
    ({ id, lv, a: st, ans: TERMS[st], grp: two ? GOF[st] : null, col, name, look, key, why, src: [src], make: act(st, sit, col) });
  const Q = (c, w = "潮") => [`${c}。この${w}は？`, `「${c}」。どれ？`, `${c}。当てはまる言葉は？`, `${c}。何という？`];
  const E = (c) => [`英語で ${c}。日本語では？`, `${c} を日本語にすると？`, `「${c}」。どの言葉？`, `英語の ${c}。当てはまる言葉は？`];

  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, src, name, look, key, why, sit, ans, ws) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: [src], make: fact(col, sit, ans, ws) });

  const KINDS = [
    // ---- やさしい ----
    A("o1", 0, 0, "tsuki", "jma", "新月のころ：大潮", "月と太陽が同じ向きにそろうころです。", "新月と満月のころは大潮、上弦と下弦のころは小潮です。",
      "気象庁のページでは、新月と満月の頃には大潮、上弦の月と下弦の月の頃には小潮になるとしています。", Q("新月のころの潮")),
    A("k1", 0, 1, "tsuki", "jma", "上弦のころ：小潮", "半月のころです。", "新月と満月のころは大潮、上弦と下弦のころは小潮です。",
      "気象庁のページでは、上弦の月と下弦の月の頃には小潮になるとしています。", Q("上弦の月のころの潮")),
    A("m1", 0, 2, "setsumei", "shikumi", "引き伸ばされた所：満潮", "海面が高くなる方です。", "引き伸ばされると満潮、縮められると干潮です。",
      "暦Wiki「潮汐/しくみ」では、陸より海のほうが動きやすいので、引き伸ばされると満潮、縮められると干潮として現れるとしています。", Q("地球が引き伸ばされた所で現れる潮"), false),
    A("h1", 0, 3, "setsumei", "shikumi", "縮められた所：干潮", "海面が低くなる方です。", "引き伸ばされると満潮、縮められると干潮です。",
      "暦Wiki「潮汐/しくみ」では、地球の中心のほうへ縮められると干潮として現れるとしています。", Q("地球の中心のほうへ縮められた所で現れる潮"), false),
    A("s1", 0, 4, "setsumei", "oshio", "満潮と干潮の差：潮差", "「差」という字が入ります。", "満潮と干潮の差を潮差といいます。",
      "暦Wiki「潮汐/大潮小潮」では、満潮と干潮の差を潮差（Tidal range）としています。", Q("満潮と干潮の高さの差", "差"), false),
    // ---- ふつう ----
    A("o2", 1, 0, "tsuki", "jma", "満月のころ：大潮", "月と太陽が反対向きに並ぶころです。", "新月と満月のころは大潮、上弦と下弦のころは小潮です。",
      "気象庁のページでは、新月と満月の頃には大潮になるとしています。", Q("満月のころの潮")),
    A("k2", 1, 1, "tsuki", "jma", "下弦のころ：小潮", "半月のころです。", "新月と満月のころは大潮、上弦と下弦のころは小潮です。",
      "気象庁のページでは、上弦の月と下弦の月の頃には小潮になるとしています。", Q("下弦の月のころの潮")),
    A("o3", 1, 0, "setsumei", "oshio", "潮差が大きい：大潮", "満ち干がいちばん大きいころです。", "大潮では潮差が大きく、小潮では小さくなります。",
      "暦Wiki「潮汐/大潮小潮」では、大潮では満潮と干潮の差（潮差）が大きくなるとしています。", Q("満潮と干潮の差が大きくなるころの潮")),
    A("k3", 1, 1, "setsumei", "oshio", "潮差が小さい：小潮", "満ち干が小さいころです。", "大潮では潮差が大きく、小潮では小さくなります。",
      "暦Wiki「潮汐/大潮小潮」では、小潮では潮差が小さくなるとしています。", Q("満潮と干潮の差が小さくなるころの潮")),
    A("m2", 1, 2, "setsumei", "shikumi", "月の側と反対側：満潮", "海が高くなる方です。", "月の側と反対側は伸ばされ、直角の向きは縮められます。",
      "暦Wiki「潮汐/しくみ」では、地球は月に向かう側とその逆側へ伸ばされ、伸ばされると満潮として現れるとしています。", Q("月に向かう側と、その反対側で起きる潮")),
    A("h2", 1, 3, "setsumei", "shikumi", "月と直角の向き：干潮", "海が低くなる方です。", "月の側と反対側は伸ばされ、直角の向きは縮められます。",
      "暦Wiki「潮汐/しくみ」では、月に向かう向きと直角の方向では地球の中心方向へ縮められ、干潮として現れるとしています。", Q("月の向きと直角の方向で起きる潮")),
    A("r1", 1, 5, "setsumei", "oshio", "大潮になるまでのずれ：潮齢", "「齢」は、年の数のことです。", "朔や望から大潮になるまでの時間差が潮齢です。",
      "暦Wiki「潮汐/大潮小潮」では、朔や望の瞬間に大潮になるのではなく、日本付近では1～2日ほど後で、この時間差を潮齢としています。", Q("新月や満月から、実際に大潮になるまでの時間差", "時間差"), false),
    A("g1", 1, 6, "setsumei", "getcho", "月の南中から満潮まで：月潮間隔", "「月」と「間」が入ります。", "月の南中から満潮（または干潮）までの時間差が月潮間隔です。",
      "暦Wiki「潮汐/月潮間隔」では、月の南中から満潮あるいは干潮までの時間差を月潮間隔としています。", Q("月が南中してから満潮になるまでの時間差", "時間差")),
    A("n1", 1, 7, "setsumei", "nicho", "満潮どうしの差：日潮不等", "1日に2回ある満潮の高さくらべです。", "1日2回の満潮どうし・干潮どうしの差が日潮不等です。",
      "暦Wiki「潮汐/日潮不等」では、1日2回ずつ起こる満潮どうし、干潮どうしの差を日潮不等としています。", Q("1日に2回ある満潮どうしの高さの差", "差")),
    A("c1", 1, 8, "setsumei", "shikumi", "地球を伸ばす力：潮汐力", "「力」という字が入ります。", "月の引力の差で地球を伸ばす力が潮汐力です。",
      "暦Wiki「潮汐/しくみ」では、月の引力の影響で地球が月に向かう側とその逆側へ伸ばされ、このような力を潮汐力と呼ぶとしています。", Q("月の引力の差で、地球を月の側と反対側へ伸ばす力", "力"), false),
    F("taiyo", 1, "kimari", "oshio", "太陽の力は月の約半分", "月のほうが近くにあります。", "太陽の影響は月の約半分ほどです。",
      "暦Wiki「潮汐/大潮小潮」では、潮汐力は質量に比例し距離の3乗に反比例するので、太陽の影響は月の約半分ほどとしています。",
      ["太陽が潮を起こす力は、月のおよそ何倍？", "潮への太陽の影響は、月にくらべてどれくらい？", "月と太陽、潮への力。太陽は月の？"], "約半分", ["約2倍", "約10倍", "ほぼ同じ", "約100分の1"]),
    F("kaisu", 1, "kimari", "jma", "大潮と小潮はひと月に2回ずつ", "新月と満月、上弦と下弦で数えます。", "大潮と小潮は、新月から次の新月までにほぼ2回ずつです。",
      "気象庁のページでは、大潮と小潮は新月から次の新月までの間にほぼ2回ずつ現れるとしています。",
      ["大潮と小潮は、新月から次の新月までに何回ずつ？", "ひと月（新月から新月）に、大潮は何回ほど？", "新月から次の新月まで。小潮は何回ほど来る？"], "ほぼ2回ずつ", ["ほぼ1回ずつ", "ほぼ4回ずつ", "毎日1回ずつ", "決まっていない"]),
    F("umi", 1, "kimari", "shikumi", "海は陸より動きやすい", "陸と海、どちらが形を変えやすい？", "陸より海が動きやすいので、満潮・干潮として現れます。",
      "暦Wiki「潮汐/しくみ」では、陸よりも海のほうが動きやすいので、引き伸ばされると満潮、縮められると干潮として現れるとしています。",
      ["地球が伸び縮みすると、なぜ海の満ち干になる？", "潮の満ち干が海で目に見えるわけは？", "地球が引き伸ばされると、海が満潮になるのはなぜ？"], "陸より海のほうが動きやすいから", ["海のほうが陸より重いから", "太陽が海を温めるから", "風が海水を運ぶから", "海の底が深いから"]),
    F("hiku", 1, "kimari", "shikumi", "引力は近いほど強い", "月の側の海と地球の中心、どちらが月に近い？", "引力は距離の2乗に反比例し、近いほど強くなります。",
      "暦Wiki「潮汐/しくみ」では、引力は距離の2乗に反比例し、近いほど強く、遠いほど弱くなるとしています。",
      ["引力は、距離が近いほどどうなる？", "月の引力。月に近い所ほど？", "引力の強さと距離。近いと？"], "強くなる", ["弱くなる", "変わらない", "向きが逆になる", "なくなる"]),
    // ---- むずかしい ----
    A("o4", 2, 0, "eigo", "oshio", "Spring tide：大潮", "春のことではありません。", "大潮は Spring tide、小潮は Neap tide です。",
      "暦Wiki「潮汐/大潮小潮」では、大潮を Spring tide、小潮を Neap tide としています。", E("Spring tide")),
    A("k4", 2, 1, "eigo", "oshio", "Neap tide：小潮", "Spring tide の反対です。", "大潮は Spring tide、小潮は Neap tide です。",
      "暦Wiki「潮汐/大潮小潮」では、小潮を Neap tide としています。", E("Neap tide")),
    A("s2", 2, 4, "eigo", "oshio", "Tidal range：潮差", "range は「はば」のことです。", "潮差は Tidal range、潮齢は Age of tide です。",
      "暦Wiki「潮汐/大潮小潮」では、満潮と干潮の差＝潮差を Tidal range としています。", E("Tidal range"), false),
    A("r2", 2, 5, "eigo", "oshio", "Age of tide：潮齢", "Age は「年れい」のことです。", "潮差は Tidal range、潮齢は Age of tide です。",
      "暦Wiki「潮汐/大潮小潮」では、朔や望から大潮までの時間差を潮齢（Age of tide）としています。", E("Age of tide"), false),
    A("g2", 2, 6, "setsumei", "getcho", "東京では5時間以上：月潮間隔", "月と満潮のずれです。", "月潮間隔は港ごとにちがい、東京では5時間以上です。",
      "暦Wiki「潮汐/月潮間隔」では、月潮間隔の平均値は地点ごとにちがい、東京では5時間以上ずれているとしています。", Q("東京では5時間以上ある、月の南中と満潮のずれ", "ずれ")),
    A("g3", 2, 6, "setsumei", "getcho", "潮汐表に港ごと：月潮間隔", "月と満潮のずれです。", "月潮間隔の平均値は、海上保安庁の潮汐表に港ごとにのっています。",
      "暦Wiki「潮汐/月潮間隔」では、海上保安庁の潮汐表に月潮間隔の平均値が港ごとに載っているとしています。", Q("海上保安庁の潮汐表に、港ごとの平均値がのっている時間差", "時間差")),
    A("g4", 2, 6, "eigo", "getcho", "Lunitidal interval：月潮間隔", "interval は「あいだ」のことです。", "月潮間隔は Lunitidal interval です。",
      "暦Wiki「潮汐/月潮間隔」の見出しは、月潮間隔（Lunitidal interval）です。", E("Lunitidal interval")),
    A("n2", 2, 7, "eigo", "nicho", "Diurnal inequality：日潮不等", "inequality は「等しくない」ことです。", "日潮不等は Diurnal inequality です。",
      "暦Wiki「潮汐/日潮不等」では、日潮不等を Diurnal inequality としています。", E("Diurnal inequality")),
    A("n3", 2, 7, "setsumei", "nicho", "1日1回潮のもと：日潮不等", "2回の満潮の高さがちがうことです。", "日潮不等が大きいと、1日1回潮になることがあります。",
      "暦Wiki「潮汐/日潮不等」では、日潮不等が大きいと低い満潮と高い干潮の差がなくなり、1日1回だけ満潮と干潮が起こる（1日1回潮）としています。", Q("大きくなると、満潮と干潮が1日1回になることがあるもの", "もの")),
    A("n4", 2, 7, "setsumei", "nicho", "赤道面で小さい：日潮不等", "1日2回の満潮の高さくらべです。", "月が赤道面上だと日潮不等は小さく、北側だと大きくなります。",
      "暦Wiki「潮汐/日潮不等」では、月が赤道面上にあると日潮不等は小さく、北側にあると大きくなるとしています。", Q("月が赤道面の上にあると小さく、北側にあると大きくなるもの", "もの"), false),
    A("c2", 2, 8, "setsumei", "oshio", "距離の3乗に反比例：潮汐力", "「力」という字が入ります。", "潮汐力は質量に比例し、距離の3乗に反比例します。",
      "暦Wiki「潮汐/大潮小潮」では、潮汐力は天体の質量に比例し、距離の3乗に反比例するとしています。", Q("天体の質量に比例し、距離の3乗に反比例する力", "力"), false),
    A("k5", 2, 1, "setsumei", "jma", "直角にずれる：小潮", "力が打ち消し合います。", "月と太陽が直角方向にずれると、潮位差がいちばん小さい小潮です。",
      "気象庁のページでは、月と太陽が互いに直角方向にずれているときは力を打ち消す形となり、満干潮の潮位差は最も小さくなり、この時期を小潮としています。", Q("月と太陽が直角の向きにずれているころの潮"), false),
    F("nanchu", 2, "kimari", "getcho", "月の南中は1日約50分おそくなる", "1時間より少し短いです。", "月の南中時刻は、1日約50分ずつ遅くなります。",
      "暦Wiki「潮汐/月潮間隔」では、月の南中時刻は1日約50分ずつ遅くなるとしています。",
      ["月の南中の時刻は、1日にどれくらい遅くなる？", "月が南中する時刻。次の日はどれくらいずれる？", "月の南中時刻のずれは、1日あたり？"], "約50分", ["約10分", "約30分", "約2時間", "ずれない"]),
    F("bunten", 2, "kimari", "nicho", "赤道面の上：分点潮", "春分・秋分の「分」の字です。", "月が赤道面上なら分点潮、北側なら回帰潮です。",
      "暦Wiki「潮汐/日潮不等」では、月が赤道面上にあるときを分点潮としています。",
      ["月が赤道面の上にあるときの潮の呼び方は？", "日潮不等が小さい、月が赤道面上のときの潮は？", "月が赤道面上。このときの潮は何という？"], "分点潮", ["回帰潮", "1日1回潮", "大潮", "小潮"]),
    F("kaiki", 2, "kimari", "nicho", "赤道面の北側：回帰潮", "北回帰線の「回帰」です。", "月が赤道面上なら分点潮、北側なら回帰潮です。",
      "暦Wiki「潮汐/日潮不等」では、月が北側にあるときを回帰潮としています。",
      ["月が赤道面より北にあるときの潮の呼び方は？", "日潮不等が大きい、月が北側のときの潮は？", "月が赤道面の北側。このときの潮は何という？"], "回帰潮", ["分点潮", "1日1回潮", "大潮", "小潮"]),
    F("shunbun", 2, "kimari", "nicho", "春分・秋分の新月満月は不等が小さい", "太陽も月も赤道面のあたりです。", "春分・秋分の朔望は日潮不等がとくに小さく、夏至・冬至の朔望はとくに大きくなります。",
      "暦Wiki「潮汐/日潮不等」では、春分・秋分の朔・望のころは月も赤道面付近にあり、日潮不等はとくに小さくなるとしています。",
      ["春分・秋分の新月や満月のころ、日潮不等は？", "秋分のころの満月。日潮不等はどうなる？", "春分のころの新月。2回の満潮の高さの差は？"], "とくに小さくなる", ["とくに大きくなる", "1日1回潮になる", "満潮が1日3回になる", "毎日同じになる"]),
    F("geshi", 2, "kimari", "nicho", "夏至・冬至の新月満月は不等が大きい", "太陽も月も赤道面から離れています。", "春分・秋分の朔望は日潮不等がとくに小さく、夏至・冬至の朔望はとくに大きくなります。",
      "暦Wiki「潮汐/日潮不等」では、夏至・冬至の朔・望のころは月も赤道面から離れていて、日潮不等はとくに大きくなるとしています。",
      ["夏至・冬至の新月や満月のころ、日潮不等は？", "冬至のころの満月。日潮不等はどうなる？", "夏至のころの新月。2回の満潮の高さの差は？"], "とくに大きくなる", ["とくに小さくなる", "なくなる", "満潮が1日3回になる", "毎日同じになる"]),
    F("taigo", 2, "kimari", "getcho", "大潮のあとは月潮間隔が短い", "合わさった山が、月の山より前に来ます。", "大潮のあとは短く、小潮のあとは長く、大潮・小潮のときはほぼ平均値です。",
      "暦Wiki「潮汐/月潮間隔」では、大潮のあとは合成したピークが月のピークより前になるので、月潮間隔は短くなるとしています。",
      ["大潮のあと、月潮間隔はどうなる？", "大潮が過ぎたころ。月の南中から満潮までの時間は？", "大潮のあとの月潮間隔は、平均とくらべて？"], "短くなる", ["長くなる", "ほぼ平均値になる", "なくなる", "毎日1時間ずつのびる"]),
    F("shogo", 2, "kimari", "getcho", "小潮のあとは月潮間隔が長い", "合わさった山が、月の山より後に来ます。", "大潮のあとは短く、小潮のあとは長く、大潮・小潮のときはほぼ平均値です。",
      "暦Wiki「潮汐/月潮間隔」では、小潮のあとは合成したピークが月のピークより後になるので、月潮間隔は長くなるとしています。",
      ["小潮のあと、月潮間隔はどうなる？", "小潮が過ぎたころ。月の南中から満潮までの時間は？", "小潮のあとの月潮間隔は、平均とくらべて？"], "長くなる", ["短くなる", "ほぼ平均値になる", "なくなる", "毎日1時間ずつ縮む"]),
    F("heikin", 2, "kimari", "getcho", "大潮・小潮のときは月潮間隔が平均", "2つの山がそろいます。", "大潮のあとは短く、小潮のあとは長く、大潮・小潮のときはほぼ平均値です。",
      "暦Wiki「潮汐/月潮間隔」では、大潮や小潮のときは2つのピークがそろうので、月潮間隔はほぼ平均値になるとしています。",
      ["大潮や小潮のとき、月潮間隔はどうなる？", "ちょうど大潮のころ。月潮間隔は平均とくらべて？", "小潮のまっただ中。月潮間隔は？"], "ほぼ平均値になる", ["とくに短くなる", "とくに長くなる", "なくなる", "1日で2倍になる"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "o1|2026-11-30:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 上級が前の日の上級と同じ種類にならないようにする（2026-12-22 ブラッシュアップ。上級の38〜56%が前の日と同じ種類だった）。
  // HARD_FROM 以降の日だけ：今日のむずかしい1問を「前の日の上級に出た種類」から選び（上級から外れる）、上級3問は前の日の上級に出ていない種類から先に選ぶ。
  // HARD_FROM より前の日は、これまでの選び方のまま（過去の日の問題を変えない）。前の日の上級は HARD_FROM から順に求めて覚える
  const HARD_FROM = "2026-12-26", hardMemo = new Map();
  const isNew = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= HARD_FROM;
  const dayBefore = (date) => new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10);
  function oldDaily(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function oldHard(date) {
    const dh = oldDaily(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h;
  }
  // 今日のむずかしい1問（前の日の上級の種類から）と、今日の上級3問（前の日の上級に出ていない種類から先に）
  const newDh = (date, pv) => pickN(rng(seedOf("dh:" + date)), pv, 1)[0];
  const newHard = (date, pv, dh) => {
    const R = rng(seedOf("hard:" + date)), pool = kindsOf(2).filter((x) => x !== dh);
    return [...pickN(R, pool.filter((x) => !pv.includes(x)), 3), ...pickN(R, pool.filter((x) => pv.includes(x)), 3)].slice(0, 3);
  };
  // 上級の種類（前の日から順に求める。深い再帰にしないよう、まだ覚えていない日を HARD_FROM の側へたどってから順に進める）
  function hardKinds(date) {
    if (!isNew(date)) return oldHard(date);
    if (!hardMemo.has(date)) {
      const todo = []; let d = date;
      while (isNew(d) && !hardMemo.has(d)) { todo.push(d); d = dayBefore(d); }
      let pv = isNew(d) ? hardMemo.get(d) : oldHard(d);
      for (let i = todo.length - 1; i >= 0; i--) { pv = newHard(todo[i], pv, newDh(todo[i], pv)); hardMemo.set(todo[i], pv); }
    }
    return hardMemo.get(date);
  }
  function dailyTags(date) {
    if (!isNew(date)) return oldDaily(date);
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), pv = hardKinds(dayBefore(date));
    return [...e, ...n, newDh(date, pv)].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardKinds(date).map((id, i) => `${id}|${date}:h${i}`); }

  const SHY = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, TERMS, ORGS: TERMS, PAIR, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SHY; else root.SHY = SHY;
})(typeof self !== "undefined" ? self : this);
