// Newest first. `who` is a champion id or null; `kind`: "guc" stronger, "zayif" weaker,
// "yeni" new, "duzen" changed.
export const PATCH_NOTES = [
  {
    name: "Yama 1.5",
    title: "Akıcı hareketler, spiker ve deniz",
    date: "25 Aralık 2026",
    notes: [
      [
        null,
        "yeni",
        "Karakterler artık dizinden, belinden ve omzundan bükülüyor. Koşu, vuruş ve yetenek hareketleri baştan ayarlandı.",
      ],
      [
        null,
        "yeni",
        "Spiker geldi: ilk kan, double kill, seriler, kuleler, victory ve defeat. Sesi ayrı ayarlanıyor.",
      ],
      [null, "yeni", "Her devirmede kimin kimi devirdiğini gösteren şerit çıkıyor."],
      [
        null,
        "duzen",
        "Haritalarda boş kar ve çimen kalmadı. PEPI Meydanı’nın etrafı uçurum ve kemerli duvar, Yeditepe’nin etrafı deniz ve fakülteler.",
      ],
      [null, "duzen", "Duvarın arkasındaki avlu iki yandan daraldı, artık taş döşeli."],
      ["mehmet", "duzen", "R: Kepçenin tavanından dışarı çıkmıyor."],
    ],
  },
  {
    name: "Yama 1.4",
    title: "Kar, taş ve Taş Devri kavgası",
    date: "25 Aralık 2026",
    notes: [
      [
        null,
        "yeni",
        "Yeni görünüm: PEPI Meydanı karlı bir uçurumun üstünde, Yeditepe’de akşam güneşi var. Işık, sis ve arayüz baştan yapıldı.",
      ],
      [null, "yeni", "Karakter seçme ekranı geldi. Oyunu başlatınca açılır, süre bitince maça geçilir."],
      [null, "yeni", "Her karakterin artık bir pasifi var. Q’nun solundaki küçük düğmeden okunur."],
      ["bora", "yeni", "R: Rakip takım mağara adamı olup dört saniye birbirini dövüyor."],
      ["kemal", "guc", "R: Kemal de sürüyle birlikte atlıyor. Hedef devrilirse bir kez daha atlayabiliyor."],
      [
        "baris",
        "duzen",
        "Q’lar arasında kısa bir bekleme var. Uzun bekleme 14 saniyeden 12’ye indi, hasarı ve canı arttı.",
      ],
      ["berkay", "guc", "Sürüşü ve yakın vuruşları daha sert, canı biraz daha fazla."],
      ["ikiz", "guc", "Q ve W hasarı ile canı arttı."],
      ["emre", "zayif", "Çizimlerinin ve boya patlamasının hasarı biraz düştü."],
      ["kaan", "zayif", "Nerf okunun ve dördüncü vuruşun hasarı biraz düştü."],
      [null, "duzen", "Haritalar sadeleşti: renkler sakin, koridorun üstü altı boş."],
      [null, "yeni", "Menüde ve maçta sakin müzik çalıyor. PEPI şarkıları karakter seçiminde."],
    ],
  },
  {
    name: "Yama 1.3",
    title: "Çapraz harita ve kötü ikizler",
    date: "25 Aralık 2026",
    notes: [
      ["berkay", "yeni", "Q: Tek teker kalkıp gittikçe hızlanıyor, sert dönünce drift atıyor."],
      ["bora", "yeni", "W: Case hardened keleşle koşarak tarıyor. Q ısırıp can çalıyor."],
      ["cihan", "yeni", "Baştan yapıldı: şırınga, röntgen, serum hattı ve muayene."],
      ["mehmet", "yeni", "Sarı kola, inşaat demiri ve çimento."],
      ["ozan", "duzen", "Tank oldu. Q’da içine çekiyor, sonra geğiriyor."],
      ["kaan", "duzen", "Nişancı oldu. Ultide konsola hile yazıyor."],
      [null, "yeni", "Çalılar, üslerde bekçi, beş kötü karakter boss’u, maç geçmişi."],
    ],
  },
  {
    name: "Yama 1.2",
    title: "Kombo, kelle ve öfke",
    date: "25 Aralık 2026",
    notes: [
      ["baris", "yeni", "Üç kere basılan Q, kırık klavye ve Full Build."],
      ["bora", "yeni", "Kafasını söküp yuvarlıyor."],
      ["berkay", "yeni", "Öfke dolunca ayağa kalkıyor."],
      [null, "yeni", "Boss’lar rastgele geliyor. Yeditepe kampüsü yenilendi."],
    ],
  },
];
