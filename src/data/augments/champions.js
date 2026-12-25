// Four for every champion, one per skill: one Dumb Ass, two Normal Ass, one Smart Ass each.
// They are only offered to that champion. The skill itself looks at `me.aug.<id>`.
const own = (champ, tier, key, n, d, more = {}) => ({ c: champ, t: tier, k: key, n, d, ...more });

export const CHAMPION_AUGMENTS = {
  baris_q: own(
    "baris",
    2,
    "q",
    "Q Q Q Q",
    "Q’ya dördüncü kez basabilirsin. En sert o iner. Q %20 daha çabuk dolar.",
    { mod: { cdq: 0.2 } },
  ),
  baris_w: own(
    "baris",
    1,
    "w",
    "Mekanik Klavye",
    "Klavye Kır %40 daha geniş vurur, sersemletmesi 0,4 saniye uzar.",
  ),
  baris_e: own("baris", 0, "e", "Flash’ım Yine Var", "E %30 daha çabuk dolar, kalkanı %40 büyür.", {
    mod: { cde: 0.3 },
  }),
  baris_r: own(
    "baris",
    1,
    "r",
    "GG WP",
    "Full Build 18 saniye sürer, GG EZ beş dalga halinde gider, iki kere fırlatılır.",
  ),

  berkay_q: own(
    "berkay",
    1,
    "q",
    "Nitro",
    "Tam Gaz fişek gibi başlar, 3 saniye uzun sürer, çarpması %35 daha sert.",
  ),
  berkay_w: own("berkay", 0, "w", "Kurumayan Oje", "Oje gölü 6 saniye kalır, %25 daha geniş olur."),
  berkay_e: own("berkay", 1, "e", "Sonsuz Patinaj", "El Freni iki yerine dört kere biçer."),
  berkay_r: own(
    "berkay",
    2,
    "r",
    "Seçilmiş Kişi",
    "Ayaktayken öfke yarı hızda azalır, Işın Kılıcı ileriye ışın da fırlatır.",
  ),

  bora_q: own("bora", 1, "q", "Powerbank", "Şarj Isırığı’nın şifası %50 artar, dolu canı kalkana çevirir."),
  bora_w: own(
    "bora",
    2,
    "w",
    "Sınırsız Şarjör",
    "Keleş 5,5 saniye sürer, mermiler rakibin içinden geçer ve %25 sert vurur.",
  ),
  bora_e: own("bora", 0, "e", "Yedek Kafa", "E %35 daha çabuk dolar, kafa daha hızlı büyür.", {
    mod: { cde: 0.35 },
  }),
  bora_r: own("bora", 1, "r", "Buzul Çağı", "Taş Devri 1,5 saniye uzar, sopalar %30 sert iner."),

  cihan_q: own("cihan", 1, "q", "Üçlü Aşı", "Şırınga üç tane birden çıkar."),
  cihan_w: own("cihan", 0, "w", "Panoramik Röntgen", "Röntgen iki kat geniş çeker."),
  cihan_e: own(
    "cihan",
    1,
    "e",
    "Aile Hekimi",
    "Serum 14 saniye sürer, daha uzağa yetişir, Cihan’ı da iyileştirir.",
  ),
  cihan_r: own(
    "cihan",
    2,
    "r",
    "Check-up",
    "Muayene %40 sert olur, Cihan o sırada kalkan alır. Hasta devrilirse R hemen dolar.",
  ),

  emre_q: own("emre", 0, "q", "Kalın Uç", "Yere çizdiklerin %30 büyür, Q %20 daha çabuk dolar.", {
    mod: { cdq: 0.2 },
  }),
  emre_w: own(
    "emre",
    1,
    "w",
    "Çatal Çizgi",
    "Tek Çizgi üç çizgiye ayrılır, yandakiler üçte bir hasar verir.",
  ),
  emre_e: own(
    "emre",
    1,
    "e",
    "Büyük Dalga",
    "Boya gölü %30 geniş olur, 2 saniye uzun kalır, dostları da iyileştirir.",
  ),
  emre_r: own("emre", 2, "r", "Kişisel Sergi", "Tablodan iki tane canlanır."),

  kaan_q: own("kaan", 1, "q", "Hotfix Paketi", "Nerf üç ok birden atar, yandakiler yarı hasar verir."),
  kaan_w: own("kaan", 0, "w", "Global Buff", "Buff yakındaki bütün dostlara birden gider."),
  kaan_e: own(
    "kaan",
    1,
    "e",
    "Ctrl+Z",
    "E’ye dört saniye içinde tekrar basınca eski yerine dönersin, canının %12’si dolar.",
  ),
  kaan_r: own(
    "kaan",
    2,
    "r",
    "Root Yetkisi",
    "Hileler 14 saniye sürer. Öldürme ve asist R’yi %35 doldurur.",
    {
      slain: (game, me, o) => o.kind === "c" && (me.cd.r *= 0.65),
      assist: (game, me) => (me.cd.r *= 0.65),
    },
  ),

  kemal_q: own("kemal", 0, "q", "Uzun Prompt", "Prompt %35 uzağa gider, Q %20 daha çabuk dolar.", {
    mod: { cdq: 0.2 },
  }),
  kemal_w: own(
    "kemal",
    1,
    "w",
    "Limitsiz Plan",
    "Token Kalkanı %45 büyür, agent’lar 6 saniye %45 sert ısırır.",
  ),
  kemal_e: own("kemal", 1, "e", "CI/CD", "Deploy’a dört saniye içinde ikinci kez basabilirsin."),
  kemal_r: own("kemal", 2, "r", "AGI", "İki agent daha taşırsın, hepsi %50 daha canlı ve daha sert olur."),

  mehmet_q: own("mehmet", 0, "q", "Gazı Kaçmamış", "Sarı Kola patladığı yerdekileri havaya kaldırır."),
  mehmet_w: own(
    "mehmet",
    1,
    "w",
    "Kaçak Kat",
    "Demir 9 saniye elinde kalır, vuruşların yandakilere de değer.",
  ),
  mehmet_e: own("mehmet", 1, "e", "Hazır Beton", "Çimento bir saniye erken donar, yapışma 0,8 saniye uzar."),
  mehmet_r: own(
    "mehmet",
    2,
    "r",
    "Kentsel Dönüşüm",
    "Ekskavatör 18 saniye kalır, kalkanı ve inişi %40 büyür.",
  ),

  ozan_q: own(
    "ozan",
    1,
    "q",
    "Süpürge Ciğer",
    "Hüüüp %30 uzağa yetişir, geğirme %50 sert vurur ve sersemletir.",
  ),
  ozan_w: own("ozan", 0, "w", "Nargile", "Duman %50 geniş olur, şifa 2 saniye uzar."),
  ozan_e: own(
    "ozan",
    1,
    "e",
    "Yağlı Güreş",
    "Göbek Kaydırağı’na dört saniye içinde ikinci kez basabilirsin.",
  ),
  ozan_r: own("ozan", 2, "r", "Aile Kovası", "Açlık 16 saniye sürer, üç yerine altı lokma yersin."),

  ikiz_q: own("ikiz", 1, "q", "Dörtlü Vardiya", "Kazma üç yerine beş kere iner."),
  ikiz_w: own("ikiz", 0, "w", "Köstebek", "Yeraltı çıkışı %45 geniş patlar, W %20 daha çabuk dolar.", {
    mod: { cdw: 0.2 },
  }),
  ikiz_e: own("ikiz", 2, "e", "Üçüz", "İki kardeş birden gelir, 14 saniye kalırlar."),
  ikiz_r: own("ikiz", 1, "r", "Maden Ruhsatı", "Çukur %35 geniş olur, 2 saniye uzun açık kalır."),
};
