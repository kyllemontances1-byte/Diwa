export interface DiwaExample {
  id: string;
  title: string;
  language: string;
  description: string;
  code: string;
  files?: { name: string; code: string }[];
}

export const DIWA_EXAMPLES: DiwaExample[] = [
  {
    id: "kumusta-mundo-cli",
    title: "Hello World (Kumusta Mundo)",
    language: "Polyglot",
    description: "Traditional Hello World written in brace-free Diwa across English, Tagalog, and other languages.",
    code: `# Traditional Hello World in Diwa Code (English, Tagalog & More)
print "Hello, World!"
ipakita "Kumusta, Mundo!"
pakita "Kumusta, Kalibutan!"
mostrar "¡Hola, Mundo!"
hyouji "こんにちは、世界！"
afficher "Bonjour, le monde !"
ausgeben "Hallo, Welt!"
tampilkan "Halo, Dunia!"
`,
  },
  {
    id: "website-mode-lunas",
    title: "Website Mode (Pindutan & Kulay)",
    language: "Tagalog",
    description: "Offline Website Mode with pamagat, talata, larawan, real kulay styling, and clickable pindutan buttons.",
    code: `# Website Mode sa Diwa — walang brace, walang semicolon, 100% offline
eksena Website

baryabol numero hp = 60

pamagat "Klinika ng Mandirigma"
talata "Pindutin ang button upang magpagaling at makita ang totoong kulay."

larawan "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='96' viewBox='0 0 240 96'><rect width='240' height='96' rx='12' fill='%231E293B'/><circle cx='52' cy='48' r='22' fill='%2322C55E'/><rect x='46' y='34' width='12' height='28' rx='3' fill='%230F172A'/><rect x='38' y='42' width='28' height='12' rx='3' fill='%230F172A'/><text x='92' y='44' fill='%23F8FAFC' font-family='sans-serif' font-size='15' font-weight='bold'>Diwa Bayani</text><text x='92' y='66' fill='%2394A3B8' font-family='sans-serif' font-size='12'>Offline SVG Larawan</text></svg>", "Sagisag ng Mandirigma"

kulay "green"
ipakita "HP: {hp} / 100"
kulay "white"

pindutan "Heal"
    hp += 20
    kung hp > 100
        hp = 100
    kulay "green"
    ipakita "Gumaling! Bagong HP: {hp} / 100"
    kulay "white"
`,
  },
  {
    id: "multi-file-rpg-gamitin",
    title: "Multi-File RPG (Gamitin)",
    language: "Tagalog",
    description: "Multi-file project showing how main.diwa loads anyo structs and gawa functions from helper .diwa files via gamitin.",
    code: `# main.diwa — pangunahing script ng laro
gamitin "bayani.diwa"
gamitin "tindahan.diwa"

baryabol lakan = tawag gumawa_bayani "Lakan"
ipakita "=== BAYANI ==="
ipakita "{lakan.pangalan} | HP: {lakan.hp} | Ginto: {lakan.ginto}"

baryabol presyo = tawag presyo_ng "Espada"
ipakita "Presyo ng Espada: {presyo} ginto"

kung lakan.ginto >= presyo
    lakan.ginto -= presyo
    ipakita "Binili ang Espada! Natirang ginto: {lakan.ginto}"
`,
    files: [
      {
        name: "main.diwa",
        code: `# main.diwa — pangunahing script ng laro
gamitin "bayani.diwa"
gamitin "tindahan.diwa"

baryabol lakan = tawag gumawa_bayani "Lakan"
ipakita "=== BAYANI ==="
ipakita "{lakan.pangalan} | HP: {lakan.hp} | Ginto: {lakan.ginto}"

baryabol presyo = tawag presyo_ng "Espada"
ipakita "Presyo ng Espada: {presyo} ginto"

kung lakan.ginto >= presyo
    lakan.ginto -= presyo
    ipakita "Binili ang Espada! Natirang ginto: {lakan.ginto}"
`,
      },
      {
        name: "bayani.diwa",
        code: `# bayani.diwa — anyo at gawa para sa bayani
anyo Bayani
    pangalan = "Baguhan"
    hp = 120
    ginto = 80

gawa gumawa_bayani pangalan
    baryabol bago_hero = bagong Bayani pangalan, 120, 80
    ibalik bago_hero
`,
      },
      {
        name: "tindahan.diwa",
        code: `# tindahan.diwa — mga presyo at kagamitan
gawa presyo_ng gamit
    piliin gamit
        kaso "Espada"
            ibalik 45
        kaso "Kalasag"
            ibalik 30
        iba_pa
            ibalik 15
`,
      },
    ],
  },
  {
    id: "diwa-app-format-hub",
    title: "App Format & Tools (app.diwa)",
    language: "Tagalog",
    description: "Portable app.diwa bundle featuring oras/petsa, bersyon_check, listahan_wifi/konekta_wifi, kumuha_online, menu bar, buksan_web, at proteksyon.",
    code: `# app.diwa — Makabagong Diwa App Entry
gamitin "kagamitan.diwa"

eksena Website
proteksyon()

pamagat "Diwa App Control Center"
talata "Petsa: {petsa()} | Oras: {oras()} | Bersyon: v{bersyon_check()}"

gawa batiin_menu
    linis
    kulay "cyan"
    pamagat "Koneksyon at Seguridad"
    baryabol status = konekta_wifi("DiwaLab-5G", "diwa2025")
    ipakita "Wi-Fi: {status.mensahe}"
    baryabol info = kumuha_online("diwa://version")
    ipakita "Endpoint: {info}"
    kulay "white"

idagdag_sa_menu("Status ng Network", batiin_menu)

baryabol lihim = "Susi-2026"
baryabol nakatago = proteksyon("Handa ang Diwa App!", "encrypt", lihim)
kulay "green"
talata "Hash (SHA-256 prefix): {hiwain(proteksyon('Diwa'), 0, 16)}..."
talata "Na-decrypt: {proteksyon(nakatago, 'decrypt', lihim)}"
kulay "white"

buksan_web("https://diwa.dev")
`,
    files: [
      {
        name: "app.diwa",
        code: `# app.diwa — Makabagong Diwa App Entry
gamitin "kagamitan.diwa"

eksena Website
proteksyon()

pamagat "Diwa App Control Center"
talata "Petsa: {petsa()} | Oras: {oras()} | Bersyon: v{bersyon_check()}"

gawa buksan_network
    linis
    kulay "cyan"
    pamagat "Koneksyon at Endpoints"
    baryabol nets = listahan_wifi()
    ipakita "Mga Wi-Fi sa paligid ({haba nets}):"
    baryabol status = konekta_wifi("DiwaLab-5G", "diwa2025")
    ipakita "Status: {status.mensahe}"
    ipakita "diwa://version -> {kumuha_online('diwa://version')}"
    kulay "white"

gawa batiin_ulit
    linis
    kulay "green"
    pamagat "Diwa App Control Center"
    ipakita tawag ulat_oras(oras(), petsa())
    kulay "white"

idagdag_sa_menu("Home", batiin_ulit)
idagdag_sa_menu("Wi-Fi & Online", buksan_network)

baryabol lihim = "Susi-2026"
baryabol nakatago = proteksyon("Handa ang Diwa App!", "encrypt", lihim)
kulay "green"
talata "SHA-256 Digest prefix: {hiwain(proteksyon('Diwa'), 0, 16)}..."
talata "Proteksyon Decrypt: {proteksyon(nakatago, 'decrypt', lihim)}"
kulay "white"

buksan_web("https://diwa.dev")
`,
      },
      {
        name: "kagamitan.diwa",
        code: `# kagamitan.diwa — katulong na module ng app.diwa
gawa ulat_oras oras_str, petsa_str
    ibalik "Aktibo ngayong {petsa_str} sa ganap na {oras_str}"
`,
      },
    ],
  },
  {
    id: "tagalog-kuwadrado-basics",
    title: "Talaan ng Kuwadrado (Basics)",
    language: "Tagalog",
    description: "Console script in brace-free Tagalog with static types, functions, lists, and para_sa loops.",
    code: `# Talaan ng Kuwadrado: Brace-Free Tagalog Program
baryabol teksto pangalan = "Pilipinas"

gawin kuwadrado numero n -> numero
  ibalik n * n

ipakita """Kumusta {pangalan} mula sa Diwa!
=== Talaan ng Kuwadrado ==="""

baryabol numero bilang = 1
habang bilang <= 5
  ipakita "Kuwadrado ng {bilang} ay {kuwadrado bilang}"
  bilang += 1

baryabol listahan kalaban = ["goblin", "slime", "dragon"]
ipakita "Unang kalaban: {kalaban[0]}"
para_sa teksto k sa kalaban:
    ipakita k
`,
  },
  {
    id: "talaan-rpg-stats",
    title: "Bayani & Talaan (Dictionaries)",
    language: "Tagalog",
    description: "Create dictionaries with gumawa_talaan or shorthand baryabol talaan, and update fields cleanly.",
    code: `# Pagbuo ng Karakter gamit ang Talaan (Dictionary)
baryabol talaan player = gumawa_talaan
player hp = 100
player gold = 50
player klase = "Mandirigma"

ipakita "Klase: {player klase}"
ipakita "HP: {player hp}"
ipakita "Ginto: {player gold}"

baryabol listahan gamit = ["Espada", "Kalasag", "Lunas"]
idagdag gamit, "Susi"
ipakita "Mga Gamit ({haba gamit}): {dugtong gamit, \", \"}"
`,
  },
  {
    id: "interactive-tanong",
    title: "Interactive Prompt (Magtanong)",
    language: "Tagalog",
    description: "Interactive Console input using magtanong / input, conditionals, and string helpers.",
    code: `# Interactive Console Script gamit ang magtanong
baryabol teksto pangalan = magtanong "Ano ang pangalan mo?"
baryabol numero edad = 18

ipakita "Maligayang pagdating, {pangalan}!"
kung laman pangalan, "a"
  ipakita "May titik 'a' ang pangalan mo."
kundi
  ipakita "Maikli at malinis ang pangalan mo!"

ulitin 3
  ipakita "Hakbang para sa {pangalan}..."
`,
  },
  {
    id: "regional-dialect-macros",
    title: "Custom Dialect (Ilocano / Hiligaynon)",
    language: "Custom Dialect",
    description: "Define your own regional Philippine or custom language keywords dynamically using salita / alias / sao / pulong.",
    code: `# Custom Dialect Macros — Ilocano, Hiligaynon & Tagalog
# Define Ilocano keywords dynamically in the lexer
sao ibaga = ipakita
sao bayat = habang
sao no = kung
sao aramiden = gawin

# Define Hiligaynon & custom Tagalog aliases
pulong sugid = ipakita
salita sabihin = ipakita
salita ibigay = ibalik

aramiden doblehin x
  ibigay x * 2

ibaga "Naimbag a bigat! (Ilocano)"
sugid "Maayong aga! (Hiligaynon)"

baryabol ginto = 3
bayat ginto > 0
  sabihin "Ginto: {ginto} -> Doble: {doblehin ginto}"
  no ginto == 1
    ibaga "Huling hakbang!"
  ginto -= 1
`,
  },
  {
    id: "fibonacci-english",
    title: "Fibonacci & Algorithms",
    language: "English",
    description: "Native English Diwa syntax with recursion, loop controls (break / continue), and formatted output.",
    code: `# Fibonacci & Loop Control in English Diwa
fn fib number n -> number
  if n <= 1
    return n
  return fib(n - 1) + fib(n - 2)

let i = 0
while i < 8
  i += 1
  if i == 2
    continue
  print "fib({i}) = {fib(i)}"
  if i == 7
    break
`,
  },
  {
    id: "inventario-es",
    title: "Inventario y Mapas",
    language: "Español",
    description: "Native Spanish Diwa script compiling directly to bytecode and native machine targets.",
    code: `# Inventario en Diwa Español
variable mapa heroe = crear_mapa
heroe nombre = "Mateo"
heroe energia = 90
heroe monedas = 35

mostrar "Héroe: {heroe nombre}"
mostrar "Energía: {heroe energia} | Monedas: {heroe monedas}"

variable lista mochila = ["brújula", "antorcha", "mapa"]
cada item en mochila:
    mostrar "En mochila: " + item
`,
  },
  {
    id: "keisan-jp",
    title: "計算と配列 (Lists & Math)",
    language: "日本語",
    description: "Japanese-keyword Diwa console script compiled with native ARM64 & WASM emitters.",
    code: `# 日本語キーワードでの計算スクリプト
hensu namae = "ディワ"
hyouji "こんにちは、" + namae + "!"

hensu kazu = 1
aida kazu <= 4
    hyouji "番号: " + kazu + " -> 2倍: " + (kazu * 2)
    kazu += 1
`,
  },
  {
    id: "canvas-laro-pisika",
    title: "Canvas 2D, Pisika at Musika",
    language: "Tagalog",
    description: "Interactive 2D canvas, sprite drawing, physics step, collision check, pointer tracking, animation loop, and background music.",
    code: `# Interactive Canvas 2D, Pisika, Sprite at Animasyon sa Diwa
eksena Website

pamagat "Mini Laro sa Canvas 2D"
talata "Subukan ang galaw ng pisika, banggaan, musika, at kontrol gamit ang mouse o touch."

baryabol talaan bayani = talaan("x", 48, "y", 40, "vx", 140, "vy", 0, "w", 32, "h", 32)
baryabol talaan target = talaan("x", 180, "y", 140, "w", 32, "h", 32)

gumawa_canvas 360, 200, "#0f172a"
musika "adventure", 120, tama

gawa iguhit_eksena
    linis_canvas "#0f172a"
    bayani = pisika_galaw(bayani, 680, 0.016, 0.96, 185)
    kung nakapindot()
        bayani.x = hagod(bayani.x, pos_x() - 16, 0.2)
        bayani.y = hagod(bayani.y, pos_y() - 16, 0.2)
    iguhit_kahon target.x, target.y, target.w, target.h, "#22c55e", tama
    iguhit_sprite "🚀", bayani.x, bayani.y, 32, 32, 0, mali, ""
    iguhit_bilog 310, 46, 18, "#f59e0b", tama
    iguhit_linya 24, 186, 336, 186, "#38bdf8", 3
    iguhit_teksto "Layo: {bilugin layo(bayani, target)}", 16, 26, "#f8fafc", 14

tawag iguhit_eksena
buhayin "iguhit_eksena", 30

kung banggaan_kahon(bayani, target)
    paalala "Banggaan", "Nahuli ang target!", "success", 0
kung_hindi
    ipakita "Handa ang 2D stage! Layo sa target: {bilugin layo(bayani, target)}"

pindutan "Ihinto ang Musika"
    tigil_musika()
    ihinto_animasyon()
    paalala "Huminto", "Pinahinto ang animasyon at musika.", "info", 0
`,
  },
  {
    id: "tsart-paalala-error",
    title: "Tsart, Paalala & Error Guard",
    language: "Tagalog",
    description: "SVG charts (tsart), toast reminders (paalala), numeric saklaw ranges, and safe subukan/saluhin/ihagis/patunayan error handling.",
    code: `# Tsart, Saklaw, Paalala at Ligtas na Pagsusuri ng Error
eksena Website

pamagat "Ulat ng Pagganap at Datos"
baryabol mga_rehiyon = ["NCR", "Calabarzon", "Central Visayas", "Davao"]
baryabol mga_iskor = [92, 85, 79, 88]

tsart "bar", mga_rehiyon, mga_iskor, "Puntos Bawat Rehiyon", "#f59e0b"
paalala "Tapos na", "Naiguhit na ang interactive na tsart.", "success", 0

baryabol serye = saklaw(2, 11, 2)
ipakita "Sereng bilang: {serye} (hanapin 6 -> index {hanapin(serye, 6)})"

subukan
    patunayan bilang(mga_iskor) == 4, "Kailangang 4 ang datos"
    ihagis "Pagsubok na abiso"
saluhin err
    ipakita "Ligtas na nasalo: {err}"
`,
  },
  {
    id: "perya-fps-shooter",
    title: "🎯 Perya (1st-Person Shooter)",
    language: "Tagalog",
    description: "First-person carnival shooting booth with a parallax toy gun, recoil animation, open crosshair, swaying balloons, gravity tin cans, ₱10-for-10-shots isave/iload wallet loop, candy & teddy bear prizes, and tunog() sound effects.",
    code: `# 🎯 Perya (1st-Person Shooter) — Carnival Shooting Booth
eksena Website

pamagat "🎯 Perya (1st-Person Shooter)"
talata "I-aim ang crosshair at pindutin ang canvas (o SPACE) para tamaan ang mga lobo at lata! Bayaran ₱10 para sa 10 bala at ipalit ang puntos sa Kendi o Teddy Bear."

gawa ligtas_numero val, def_val
    kung val == wala || uri_ng(val) == "boolean"
        ibalik def_val
    subukan
        baryabol n = gawing_numero(val)
        kung n != n
            ibalik def_val
        ibalik n
    saluhin err
        ibalik def_val

baryabol pitaka = max(0, tawag ligtas_numero(iload("perya_pitaka"), 50))
baryabol kendi = max(0, tawag ligtas_numero(iload("perya_kendi"), 0))
baryabol teddy = max(0, tawag ligtas_numero(iload("perya_teddy"), 0))

baryabol bala = 0
baryabol puntos = 0
baryabol oras_t = 0
baryabol aim_x = 240
baryabol aim_y = 140
baryabol gun_x = 240
baryabol recoil = 0
baryabol hit_flash = 0
baryabol huling_ulat = "Bayaran ₱10 para sa 10 bala at magpaputok!"

baryabol presyo_bala = 10
baryabol presyo_kendi = 30
baryabol presyo_teddy = 100

gawa gawa_lobo bx, by, spd, phs, kul
    ibalik talaan("base_x", bx, "base_y", by, "x", bx, "y", by, "r", 17, "speed", spd, "phase", phs, "color", kul, "buhay", tama, "respawn", 0)

gawa gawa_lata bx, by
    ibalik talaan("base_x", bx, "base_y", by, "x", bx, "y", by, "vx", 0, "vy", 0, "w", 24, "h", 30, "natumba", mali, "respawn", 0)

baryabol mga_lobo = [gawa_lobo(95, 92, 1.8, 0.2, "#ef4444"), gawa_lobo(190, 82, 2.2, 1.4, "#38bdf8"), gawa_lobo(290, 94, 1.6, 2.7, "#facc15"), gawa_lobo(385, 84, 2.4, 4.0, "#a855f7")]
baryabol mga_lata = [gawa_lata(100, 166), gawa_lata(186, 166), gawa_lata(272, 166), gawa_lata(356, 166)]
baryabol cfg_lata = talaan("gravity", 960, "friction", 0.96, "min_x", 24, "max_x", 456, "max_y", 340, "bounce", 0.25)

gawa i_update_hud
    baguhin_teksto("perya_hud", "Pitaka: ₱{pitaka} | Bala: {bala} | Puntos: {puntos}", "amber")
    baguhin_teksto("perya_prizes", "Mga Premyo: 🍬 Kendi x{kendi} ({presyo_kendi} pts) | 🧸 Teddy Bear x{teddy} ({presyo_teddy} pts)", "cyan")
    baguhin_teksto("perya_msg", huling_ulat, "white")
    itakda_pindutan("btn_bili", "Bayaran ₱10 (10 Bala)", pitaka < presyo_bala)
    itakda_pindutan("btn_kendi", "🍬 Kunin Kendi (30 pts)", puntos < presyo_kendi)
    itakda_pindutan("btn_teddy", "🧸 Kunin Teddy Bear (100 pts)", puntos < presyo_teddy)

gawa bili_bala
    baryabol p_num = max(0, tawag ligtas_numero(pitaka, 0))
    kung p_num < presyo_bala
        huling_ulat = "Kulang ang ₱ sa pitaka! Mag-top up ng ₱50 baon."
        tunog("error")
        tawag i_update_hud
        ibalik mali
    pitaka = p_num - presyo_bala
    bala = max(0, tawag ligtas_numero(bala, 0)) + 10
    isave("perya_pitaka", pitaka)
    huling_ulat = "Bumili ng 10 bala (-₱10)! I-click ang mga target!"
    tunog("coin")
    tawag i_update_hud
    ibalik tama

gawa kunin_premyo uri
    kung uri == "kendi"
        baryabol pts_num = max(0, tawag ligtas_numero(puntos, 0))
        kung pts_num < presyo_kendi
            huling_ulat = "Kailangan ng 30 pts para sa 🍬 Kendi!"
            tunog("error")
            tawag i_update_hud
            ibalik mali
        puntos = pts_num - presyo_kendi
        kendi = max(0, tawag ligtas_numero(kendi, 0)) + 1
        isave("perya_kendi", kendi)
        huling_ulat = "Nakuha ang 🍬 Kendi! (Kabuuan: {kendi})"
        tunog("panalo")
        paalala "Premyo!", "Nakakuha ka ng 🍬 Kendi sa Perya!", "success", 0
        tawag i_update_hud
        ibalik tama
    kung uri == "teddy"
        baryabol pts_num2 = max(0, tawag ligtas_numero(puntos, 0))
        kung pts_num2 < presyo_teddy
            huling_ulat = "Kailangan ng 100 pts para sa 🧸 Teddy Bear!"
            tunog("error")
            tawag i_update_hud
            ibalik mali
        puntos = pts_num2 - presyo_teddy
        teddy = max(0, tawag ligtas_numero(teddy, 0)) + 1
        isave("perya_teddy", teddy)
        huling_ulat = "JACKPOT! Nakuha ang 🧸 Teddy Bear! (Kabuuan: {teddy})"
        tunog("panalo")
        paalala "Jackpot Premyo!", "Nakuha mo ang 🧸 Teddy Bear!", "success", 0
        tawag i_update_hud
        ibalik tama
    ibalik mali

gawa dagdag_baon
    pitaka = max(0, tawag ligtas_numero(pitaka, 0)) + 50
    isave("perya_pitaka", pitaka)
    huling_ulat = "Nagdagdag ng ₱50 sa pitaka! Tara laro!"
    tunog("heal")
    tawag i_update_hud
    ibalik tama

gumawa_canvas 480, 300, "#0b1120"

etiketa "perya_hud", "Pitaka: ₱{pitaka} | Bala: {bala} | Puntos: {puntos}", "amber"
etiketa "perya_prizes", "Mga Premyo: 🍬 Kendi x{kendi} ({presyo_kendi} pts) | 🧸 Teddy Bear x{teddy} ({presyo_teddy} pts)", "cyan"
etiketa "perya_msg", huling_ulat, "white"

pindutan("Bayaran ₱10 (10 Bala)", bili_bala, [], "btn_bili", mali)
pindutan("🍬 Kunin Kendi (30 pts)", kunin_premyo, ["kendi"], "btn_kendi", tama)
pindutan("🧸 Kunin Teddy Bear (100 pts)", kunin_premyo, ["teddy"], "btn_teddy", tama)
pindutan("Mag-top up ₱50 Baon", dagdag_baon, [], "btn_baon", mali)

gawa laro_tick dt
    baryabol dt_safe = dt
    kung dt_safe <= 0 || dt_safe > 0.1
        dt_safe = 0.033
    oras_t += dt_safe

    baryabol p = estado_mouse()
    kung p.inside || p.clicked || p.x > 0 || p.y > 0
        aim_x = clamp(p.x, 24, 456)
        aim_y = clamp(p.y, 38, 246)

    kung recoil > 0
        recoil = max(0, recoil - dt_safe * 64)
    kung hit_flash > 0
        hit_flash = max(0, hit_flash - dt_safe * 32)

    baryabol bumaril = p.clicked || pinindot_teklado("espasyo")
    kung bumaril
        kung bala > 0
            bala -= 1
            recoil = 16
            baryabol tumama = mali

            baryabol bi = 0
            habang bi < bilang(mga_lobo)
                baryabol lb = mga_lobo[bi]
                kung lb.buhay
                    kung banggaan_bilog(aim_x, aim_y, 5, lb.x, lb.y, lb.r)
                        lb.buhay = mali
                        lb.respawn = 2.4
                        mga_lobo[bi] = lb
                        puntos += 15
                        hit_flash = 8
                        tumama = tama
                        huling_ulat = "POP! Tinamaan ang lobo! (+15 pts)"
                        tunog("coin")
                        huminto
                bi += 1

            kung hindi tumama
                baryabol li = 0
                habang li < bilang(mga_lata)
                    baryabol lt = mga_lata[li]
                    kung hindi lt.natumba
                        kung banggaan_kahon(aim_x - 5, aim_y - 5, 10, 10, lt.x, lt.y, lt.w, lt.h)
                            lt.natumba = tama
                            lt.vy = -195
                            baryabol dir_x = (lt.x + 12) - aim_x
                            kung positibo(dir_x) < 2
                                dir_x = 6
                            lt.vx = clamp(dir_x * 16, -150, 150)
                            lt.respawn = 2.8
                            mga_lata[li] = lt
                            puntos += 25
                            hit_flash = 8
                            tumama = tama
                            huling_ulat = "KLANG! Bagsak ang lata! (+25 pts)"
                            tunog("atake")
                            huminto
                    li += 1

            kung hindi tumama
                huling_ulat = "Sablay! Subukan uli!"
                tunog(220, 45)
            tawag i_update_hud
        kung_hindi
            huling_ulat = "Ubos na ang bala! Bayaran ₱10 para sa 10 bala."
            tunog("error")
            tawag i_update_hud

    linis_canvas "#0b1120"
    iguhit_kahon 20, 36, 440, 212, "#131c31", tama

    baryabol stripe_idx = 0
    habang stripe_idx < 12
        baryabol stripe_kul = "#dc2626"
        kung stripe_idx % 2 == 1
            stripe_kul = "#fef3c7"
        iguhit_kahon stripe_idx * 40, 0, 40, 34, stripe_kul, tama
        stripe_idx += 1
    iguhit_kahon 0, 34, 480, 5, "#991b1b", tama

    iguhit_sprite "🍬", 34, 44, 16, 16, 0, mali, ""
    iguhit_teksto "KENDI: 30 pts (x{kendi})", 54, 45, "#f9a8d4", 11
    iguhit_sprite "🧸", 268, 44, 16, 16, 0, mali, ""
    iguhit_teksto "TEDDY: 100 pts (x{teddy})", 288, 45, "#fcd34d", 11

    iguhit_linya 30, 134, 450, 134, "#334155", 2
    baryabol ui_b = 0
    habang ui_b < bilang(mga_lobo)
        baryabol b = mga_lobo[ui_b]
        kung b.buhay
            b.x = b.base_x + sin(oras_t * b.speed + b.phase) * 24
            b.y = b.base_y + cos(oras_t * 2.2 + b.phase) * 5
            iguhit_linya b.x, b.y + 15, b.x, 134, "#94a3b8", 1
            iguhit_bilog b.x, b.y, b.r, b.color, tama
            iguhit_bilog b.x - 5, b.y - 5, 4, "#ffffff", tama
        kung_hindi
            b.respawn -= dt_safe
            kung b.respawn <= 0
                b.buhay = tama
                b.respawn = 0
        mga_lobo[ui_b] = b
        ui_b += 1

    iguhit_kahon 34, 196, 412, 9, "#64748b", tama
    iguhit_linya 34, 196, 446, 196, "#cbd5e1", 2

    baryabol ui_l = 0
    habang ui_l < bilang(mga_lata)
        baryabol lata = mga_lata[ui_l]
        kung lata.natumba
            lata = pisika_galaw(lata, dt_safe, cfg_lata)
            lata.respawn -= dt_safe
            kung lata.y < 252
                iguhit_kahon lata.x, lata.y, lata.w, lata.h, "#94a3b8", tama
                iguhit_kahon lata.x + 2, lata.y + 9, lata.w - 4, 10, "#ef4444", tama
            kung lata.respawn <= 0
                lata.x = lata.base_x
                lata.y = lata.base_y
                lata.vx = 0
                lata.vy = 0
                lata.natumba = mali
                lata.respawn = 0
        kung_hindi
            iguhit_kahon lata.x, lata.y, lata.w, lata.h, "#cbd5e1", tama
            iguhit_kahon lata.x + 2, lata.y + 9, lata.w - 4, 10, "#dc2626", tama
            iguhit_linya lata.x, lata.y + 2, lata.x + lata.w, lata.y + 2, "#f8fafc", 2
        mga_lata[ui_l] = lata
        ui_l += 1

    iguhit_kahon 0, 246, 480, 8, "#b45309", tama
    iguhit_kahon 0, 254, 480, 46, "#78350f", tama
    iguhit_kahon 0, 34, 22, 266, "#7c2d12", tama
    iguhit_kahon 458, 34, 22, 266, "#7c2d12", tama

    iguhit_teksto "Pitaka: ₱{pitaka}  |  Bala: {bala}  |  Puntos: {puntos}", 28, 260, "#fef3c7", 12
    iguhit_teksto huling_ulat, 28, 279, "#fde68a", 11

    gun_x = hagod(gun_x, 240 + (aim_x - 240) * 0.42, 0.28)
    baryabol gun_y = 252 + (aim_y - 140) * 0.06 + recoil
    baryabol tip_x = hagod(gun_x, aim_x, 0.24)
    baryabol tip_y = gun_y - 44 + recoil * 0.4

    kung recoil > 9
        iguhit_bilog tip_x, tip_y, 12, "#fde047", tama
        iguhit_bilog tip_x, tip_y, 6, "#f97316", tama

    iguhit_kahon gun_x - 10, gun_y - 4, 20, 46, "#92400e", tama
    iguhit_linya gun_x, gun_y, tip_x, tip_y, "#334155", 16
    iguhit_linya gun_x, gun_y - 2, tip_x, tip_y, "#64748b", 6
    iguhit_bilog tip_x, tip_y, 5, "#f97316", tama
    iguhit_bilog tip_x, tip_y - 4, 2, "#fde047", tama

    iguhit_bilog aim_x, aim_y, 13, "#facc15", mali
    iguhit_linya aim_x - 19, aim_y, aim_x - 6, aim_y, "#fef08a", 2
    iguhit_linya aim_x + 6, aim_y, aim_x + 19, aim_y, "#fef08a", 2
    iguhit_linya aim_x, aim_y - 19, aim_x, aim_y - 6, "#fef08a", 2
    iguhit_linya aim_x, aim_y + 6, aim_x, aim_y + 19, "#fef08a", 2
    kung hit_flash > 0
        iguhit_linya aim_x - 9, aim_y - 9, aim_x - 4, aim_y - 4, "#f97316", 2
        iguhit_linya aim_x + 4, aim_y - 4, aim_x + 9, aim_y - 9, "#f97316", 2
        iguhit_linya aim_x - 9, aim_y + 9, aim_x - 4, aim_y + 4, "#f97316", 2
        iguhit_linya aim_x + 4, aim_y + 4, aim_x + 9, aim_y + 9, "#f97316", 2

tawag i_update_hud
tawag laro_tick 0.016
buhayin "laro_tick", 30
`,
  },
];

