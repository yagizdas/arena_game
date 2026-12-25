# Arena Game

Tarayıcıda oynanan 3B arena oyunu: https://yagizdas.github.io/arena_game/

Kod `src/`, model, doku, müzik ve fontlar `assets/` içinde. Build hepsini tek bir `index.html` dosyasına gömer, GitHub Pages de onu yayınlar.

> **`index.html` elle düzenlenmez.** `src/` içini değiştir, sonra `npm run build` çalıştır.

## Başlangıç

Node 20 veya üstü gerekir.

```bash
npm install
npm run dev      # http://localhost:8080, kaydet ve sayfayı yenile
npm test         # oyun motoru, ağ paketi ve çizim tanıma testleri
npm run build    # kökteki index.html'i yeniden üretir
```

| Komut            | Ne yapar                                   |
| ---------------- | ------------------------------------------ |
| `npm run check`  | `index.html` `src/` ile aynı mı diye bakar |
| `npm run format` | Kodu tek biçime sokar                      |

## Birlikte çalışma

1. `git pull`, sonra kendi dalını aç: `git switch -c yeni-karakter`.
2. `src/` veya `assets/` içinde değişikliğini yap, `npm run dev` ile dene.
3. `npm run format`, `npm test`, `npm run build`.
4. `src/` ile birlikte yeni `index.html`'i de commit'le ve pull request aç.

`index.html` çakışırsa içini birleştirmeye çalışma. Önce `src/` çakışmalarını çöz, sonra `npm run build` çalıştır, çıkan dosyayı commit'le.

## Ne nerede

```
src/
  index.html          sayfanın iskeleti (menü, oyun arayüzü, pencereler)
  main.js             başlangıç
  styles/             main.css ana stiller, shop.css dükkân, scores.css skor ve maç geçmişi,
                      lobby.css menü ve karakter seçimi, augments.css augment ve stat paneli,
                      social.css profil ve arkadaşlar, forged.css çerçevelerin çelik ve bronz görünümü
  data/               sayılar ve metinler
    champions/        her karakter kendi dosyasında: can, yetenek, bekleme, söz
    augments/         140 augment: dumb.js, normal.js, smart.js ve karaktere özel olanlar (champions.js)
    items.js          eşyalar
    bosses.js         bosslar ve verdikleri güçler
    arena.js          koridor, duvar, kule, çalı ve bekçi yerleri
    rules.js          seviye, XP, eşya satın alma kuralları
    patch-notes.js    menüdeki yama notları
    fan-art.js        menüdeki fan art
  engine/             oyunun kendisi. Ekran ve ses bilmez, Node'da da çalışır
    game.js           createGame: maç durumu ve temel yardımcılar
    tick.js           saniyede 30 kez çalışan adım
    combat.js         hasar, ölüm, ödül
    abilities.js      yeteneklerin kullandığı araçlar (koni, daire, mermi, atılma...)
    champions.js      stat, seviye, dükkan, yetenek basma
    augments.js       augment sırası, kart çekme, seçme, etkilerini çalıştırma
    packs.js          koridordaki can çayları
    attacks.js        düz vuruş, hedef seçme, karakterin her adımı
    momentum.js       hızlanarak giden her şey: Berkay’ın sürüşü, Bora’nın keleşi
    grounds.js        çalıda saklanma ve üsteki bekçi
    units.js          minyon, kule, çağrılan birim, boss
    boss-moves.js     her bossun kendi büyük saldırısı
    bots.js           bot kararları
  render/             three.js ile çizim
    view.js           kameranın çapraz açısı, ekran yönünü sahaya çevirme
    surface.js        her modele vuran kenar ışığı
    post.js           son kat: parıltı, renk tonu, köşe karartma
    actors/           karakterler, animasyonlar, bosslar, bekçi
    effects/          mermi, patlama, yazı, yer işareti
    map/              PEPI Meydanı (winter.js: uçurum, kemerler, kar) ve Yeditepe (yeditepe.js, sea.js). Karanın sınırı land.js içinde
    buildings/        kuleler ve ana binalar
    lobby/            menünün arkasındaki sahne
    minion/           koridordaki minyonlar
  ui/                 oyun içi arayüz, dükkan, skor tablosu, Emre'nin çizimleri
  client/             menü, oda, karakter seçimi (select.js), profil (career.js), arkadaşlar (friends.js),
                      ses ayarı, girdi, kamera, kare döngüsü
  net/                eşler arası bağlantı, maç görüntüsünün gönderilmesi, süreli seçim (draft.js), arkadaş mesajları (mailbox.js)
  audio/              müzik, spiker (announcer.js), ses efektleri (synth.js çizer, recipes.js tarifleri)
assets/               models, textures, music, fonts, art, announcer (spiker, Kokoro ile üretildi, Apache 2.0)
tests/                npm test ile çalışanlar
tools/build.mjs       tek dosya üreten build
tools/turn/worker.js  yakın aktarma için Cloudflare Worker
tools/balance.mjs     botları birbirine oynatıp kazanma oranlarını yazan denge testi
```

## Sık yapılan işler

**Yetenek dengelemek.** `src/data/champions/<ad>.js` dosyasını aç. `cd` bekleme süreleri, `range` menzil, `d` açıklama. Yeteneğin ne yaptığı `go(game, me, rank, x, z)` içinde. `perRank(rank, 60, 25)` birinci seviyede 60, her seviyede 25 fazla demek.

**Pasif değiştirmek.** Aynı dosyada `p` adını ve açıklamasını tutar. Ne yaptığı `hit`, `dealt`, `cast`, `slain`, `stats` veya `tick` içinde yazar.

**Augment eklemek.** `src/data/augments/` içinde sınıfının dosyasına yeni bir satır aç. `n` ad, `d` açıklama, `ic` ikon, `st` düz stat, `mod` kural değiştirir, geri kalanı olaylara bağlanır: `hit` normal vuruş, `dealt` verilen hasar, `taken` yenen hasar, `cast`, `slain`, `tick`... Alanların tam listesi `index.js` içinde. Karaktere özel olanlar `champions.js` içinde durur, yeteneğin kodu `me.aug.<ad>` ile sorar. Kaçıncı seviyede geleceği `AUGMENT_LEVELS`.

**Gecikme.** Oyuncular birbirine doğrudan bağlanır (`src/net/webrtc.js`). Beş saniyede olmazsa maç aracı sunucudan başlar (`relay.js`), doğrudan bağlantı arkada denenmeye devam eder ve kurulunca `channel.moveTo` ile oraya geçilir. Odaya katılan oyuncunun kendi karakterini `src/client/predict.js` önden yürütür, kurucudan gelen görüntü küçük farkları düzeltir.

**Yakın aktarma.** Doğrudan bağlanamayan oyuncular şu an uzaktaki bir sunucudan geçer. Cloudflare'in ücretsiz TURN servisi en yakın noktadan geçirir. Kurmak için: Cloudflare hesabında Realtime, TURN Server altında bir anahtar oluştur. `tools/turn/worker.js` ile bir Worker aç, `TURN_KEY_ID` ve `TURN_KEY_API_TOKEN` değerlerini gizli değişken olarak ekle. Worker adresini `src/net/config.js` içindeki `TURN_URL`'e yaz. Anahtarı repoya koyma.

**Dengeyi ölçmek.** `node tools/turn/worker.js  yakın aktarma için Cloudflare Worker
tools/balance.mjs 90 7` doksan bot maçı oynatır, karakterlerin ve augmentlerin kazanma oranını yazar. İkinci sayı tohum. Az maçla çıkan sonuç çok oynar.

**Ses değiştirmek.** `src/audio/recipes.js`. `a_baris` savurma, `h_baris` isabet, `baris_q` yetenek. Her tarif ton, gürültü ve vurulan cisim katmanlarından oluşur.

**Eşya değiştirmek.** `src/data/items.js`. `cost` toplam fiyat, `from` tarif, `st` verdiği statlar.

**Animasyon değiştirmek.** `src/render/actors/clips-skills.js`. Her satır bir an: saniye, eklemlerin açısı, geçiş türü. Yetenekteki `clip` buradaki adı gösterir. Elde tutulan şeyler `accessories-skills.js` içinde, ne zaman görünecekleri `rig-extras.js` içinde.

**Eşya resmi değiştirmek.** `src/ui/item-art.js`, her eşya 64x64 bir SVG.

**Renk ve hava değiştirmek.** Işık ve sis `src/render/map/theme.js` içinde (`LIGHTS`, `FOG_COLORS`), genel renk tonu `src/render/post.js` içinde (`GRADES`).

**Yama notu ve fan art eklemek.** `src/data/patch-notes.js` ve `src/data/fan-art.js`. Resimler `assets/art/` içinde.

**Spiker.** Hangi olayda ne dediği ve çıkan şerit `src/client/commentary.js` içinde.

**Müzik değiştirmek.** Dosyayı `assets/music/` içine koy, `src/audio/music.js` içinde `TRACKS`'e ekle. `SELECT_TRACKS` karakter seçiminde sırayla çalar, `MATCH_TRACKS`'in ilki PEPI Meydanı, ikincisi Yeditepe. Ses düzeyi `LEVELS` içinde.

**Karakter eklemek.** `src/data/champions/` altına dosya aç, `index.js`'e ekle. Modeli `assets/models/`, dokusu `assets/textures/` içinde durur ve `src/render/actors/rig-data.js`'te tanıtılır.

**Çevrimiçi oyunu etkileyen değişiklik.** Motor, karakter veya eşya değiştiyse `src/net/config.js` içindeki `PROTOCOL`'ü artır. Böylece eski sayfası açık kalan biri yeni sürümle aynı odaya giremez.

## Kısaltmalar

Maç verisi ağdan gittiği için alan adları kısa.

| Alan            | Anlamı                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| `kind`          | `c` karakter, `m` minyon, `t` kule, `n` ana bina, `s` çağrılan, `j` `b` boss                                         |
| `st`            | hesaplanmış statlar: `hp` can, `ad` vuruş, `ap` yetenek, `ar` zırh, `as` vuruş hızı, `ms` yürüme, `cdr` kısa bekleme |
| `n`, `d`, `say` | yeteneğin adı, açıklaması, karakterin söylediği söz                                                                  |
| `ic`, `ind`     | ikon ve nişan göstergesi                                                                                             |
| `buffs[].k v t` | etkinin adı, gücü, kalan süresi                                                                                      |
| `game.ents`     | sahadaki bütün birimler                                                                                              |

Motor ve çizim kodundaki büyük fonksiyonlar parçalara bölündü. `installX(sim)` şeklindeki dosyalar ortak bir nesneden ihtiyaçlarını alır, kendi fonksiyonlarını yine ona ekler.

## Bilinmesi gereken

Bu kaynak, repodaki sıkıştırılmış `index.html`'den geri çıkarıldı. Dosyalar, fonksiyonlar ve önemli değişkenler yeniden adlandırıldı ama bazı fonksiyonların içindeki geçici değişkenler hâlâ tek iki harfli. Dokunduğun yerde düzeltebilirsin. İlk sürümün orijinal kaynağı duruyorsa oradaki isimler ve notlar da buraya taşınabilir.

## Telif

© 2026 [yagizdas](https://github.com/yagizdas) ve [Badi-M](https://github.com/Badi-M).
