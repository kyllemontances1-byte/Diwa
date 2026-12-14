import type { DiwaValue } from "./types";

export type DiwaHelpLang = "tl" | "en";

export function resolveDiwaHelpLang(rawLanguage?: string): DiwaHelpLang {
  const cleaned = String(rawLanguage ?? "").trim().toLowerCase();
  if (!cleaned) return "tl";
  if (
    cleaned === "tl" ||
    cleaned.startsWith("tl-") ||
    cleaned.startsWith("tl_") ||
    cleaned === "tagalog" ||
    cleaned === "fil" ||
    cleaned === "filipino"
  ) {
    return "tl";
  }
  return "en";
}

export const DIWA_HELP_TOPICS: Record<string, string> = {
  default: [
    "=== Tulong sa Diwa (Mga Pangunahing Utos) ===",
    '• ipakita / isulat "teksto"        — Magpakita ng mensahe o magsulat sa file',
    '• basahin() / basahin("file")      — Humingi ng sagot o bumasa ng file',
    '• buksan("file", ["rw"])           — Magbukas ng virtual na file',
    "• baryabol / listahan() / talaan() — Gumawa ng variable, listahan, o talaan",
    "• kung / kung_hindi                — Kondisyon (if / else)",
    "• gawa / tawag / ibalik / balik    — Gumawa at tumawag ng function",
    "• habang / ulitin / para_sa        — Mga loop (huminto = break, tuloy = continue)",
    '• takbo("fn", ...) / punta(...)    — Patakbuhin ang function o lumipat ng folder',
    '• takbo_linux("ls / pwd / cat")    — Ligtas na offline Linux sandbox commands',
    "• pamagat / talata / larawan / pindutan / kulay — Website Mode (.html)",
    "• gumawa_canvas / iguhit_* / buhayin / pisika_galaw — Canvas 2D at Laro",
    "• musika / estado_mouse / tsart / paalala — Audio, Mouse, Tsart at Paalala",
    'Tip: Gamitin ang tulong("utos") para sa detalye (hal. tulong("buksan")).',
  ].join("\n"),
  basahin: 'basahin() / basahin("prompt") / basahin("file.txt")\n- Kung walang argumento o prompt lang: humihingi ng input mula sa user.\n- Kung file handle o umiiral na virtual file: binabasa at ibinabalik ang teksto.',
  listahan: 'listahan() / listahan(a, b, ...)\n- Gumagawa ng bagong listahan (array). Hal: baryabol bag = listahan("espada", "kalasag")',
  talaan: 'talaan() / talaan("susi", halaga, ...)\n- Gumagawa ng bagong talaan (dictionary). Hal: baryabol p = talaan("hp", 100)',
  buksan: 'buksan("file.txt", ["rw" | "r" | "w" | "a"])\n- Nagbubukas ng virtual na file at nagbabalik ng file handle para sa basahin() at isulat().',
  isulat: 'isulat "teksto"  /  isulat("file.txt", "laman")\n- Kung 1 argumento: nagpi-print sa screen.\n- Kung 2 argumento: nagsusulat sa virtual na file o buksan() handle.',
  takbo_linux: 'takbo_linux("utos")\n- Nagpapatakbo ng offline virtual Linux command (ls, pwd, cd, mkdir, touch, cat, echo, rm, cp, mv, head, tail, wc, grep, uname, whoami, date, env, help).',
  gawa: 'gawa pangalan param1, param2\n    ibalik resulta\n- Gumagawa ng function gamit ang indention (walang brace o semicolon).',
  punta: 'punta("folder" | "pangalan_ng_gawa" | "#seksyon")\n- Lumilipat ng virtual folder, tumatalon sa isang gawa function, o sa target/link.',
  takbo: 'takbo("pangalan_ng_gawa", arg1, ...)\n- Pinapatakbo ang nakadeklarang gawa function (o built-in) at ibinabalik ang resulta.',
  tulong: 'tulong() / guro("paksa")\n- Ipinapakita ang offline na gabay ng mga utos sa Diwa.',
  baryabol: 'baryabol pangalan = halaga  (o direktang pangalan = halaga)\n- Gumagawa ng variable para magtago ng numero, teksto, listahan, o talaan.',
  habang: 'habang kondisyon\n    ...\n- Inuulit ang bloke hanggang maging mali ang kondisyon (gamitin ang huminto para lumabas).',
  para_sa: 'para_sa item sa listahan\n    ipakita item\n- Dumaraan sa bawat elemento ng listahan, teksto, o mga susi ng talaan.',
  ulitin: 'ulitin 5\n    ipakita "Kumusta"\n- Inuulit ang bloke nang eksaktong bilang ng beses.',
  kung: 'kung kondisyon\n    ...\nkung_hindi\n    ...\n- Sangay ng kondisyon (if / else) sa Diwa.',
  kung_hindi: 'kung kondisyon\n    ...\nkung_hindi\n    ...\n- Sangay ng "else" kapag mali ang naunang kung.',
  huminto: 'huminto (o hinto / break)\n- Agad na lumalabas sa kasalukuyang loop (habang, ulitin, para_sa).',
  balik: 'balik halaga (o ibalik halaga)\n- Nagbabalik ng resulta mula sa gawa function at tinatapos ito.',
  ipakita: 'ipakita "Kumusta {pangalan}"\n- Nagpi-print ng teksto, numero, listahan, o talaan.',
  pamagat: 'pamagat "Aking Pahina"\n- Gumagawa ng heading/title sa Website Mode (.html).',
  talata: 'talata "Teksto"\n- Gumagawa ng talata (paragraph) sa Website Mode (.html).',
  larawan: 'larawan "larawan.png", "Deskripsyon"\n- Naglalagay ng larawan sa Website Mode (.html).',
  pindutan: 'pindutan "Heal"\n    hp += 20\n- Gumagawa ng napipindot na HTML button sa Website Mode (.html).',
  kulay: 'kulay "green"  o  kulay("berde", "Malinis na!")\n- 1 argumento: pinapalitan ang aktibong kulay ng teksto sa Website at Console Mode.\n- 2+ argumento: nagpi-print ng teksto gamit ang kulay na iyon.',
  linis: 'linis()  /  linisin()\n- Nililinis ang screen ng Console o Website output.',
  oras: 'oras()  /  oras_ngayon()\n- Ibinabalik ang kasalukuyang oras (HH:MM:SS).',
  petsa: 'petsa()  /  petsa_ngayon()\n- Ibinabalik ang kasalukuyang petsa (YYYY-MM-DD).',
  listahan_wifi: 'listahan_wifi()\n- Naglilista ng mga available na Wi-Fi network (talaan ng ssid, signal, secured, connected).',
  konekta_wifi: 'konekta_wifi("SSID", ["password"])  /  konekta_wifi()\n- Kumokonekta sa Wi-Fi network o nagpapakita ng kasalukuyang status ng koneksyon.',
  kumuha_online: 'kumuha_online("https://...", ["file.txt"])\n- Kumukuha ng online o virtual (diwa://) data at opsyonal na sine-save sa virtual file.',
  i_unzip: 'i_unzip("archive.zip", ["dest_folder"])\n- Nag-e-extract ng mga file mula sa .zip archive papunta sa Diwa virtual filesystem.',
  buksan_web: 'buksan_web("https://...")\n- Ligtas na nagpapakita ng napipindot na web link/card nang walang popup blocker issues.',
  idagdag_sa_menu: 'idagdag_sa_menu("Label", ["fn_o_url"])\n- Nagdaragay ng interactive button/item sa app menu bar.',
  tanggal_sa_menu: 'tanggal_sa_menu("Label")\n- Tinatanggal ang item mula sa app menu bar.',
  bersyon_check: 'bersyon_check(["2.1.0"])\n- Ibinabalik ang bersyon ng Diwa runtime o tinitingnan kung pasok sa minimum na bersyon.',
  proteksyon: 'proteksyon()  /  proteksyon(halaga, ["mode_o_susi", "decrypt"])\n- 0 arg: binubuksan ang strict Protected Mode.\n- 1 arg: gumagawa ng SHA-256 hash.\n- 2+ arg: "mask", "sanitize", o keyed encryption/decryption.',
  gumawa_canvas: 'gumawa_canvas(lapad, taas, [kulay]) / canvas(360, 240, "#0f172a")\n- Gumagawa ng offline 2D drawing canvas para sa mga laro at animasyon.',
  linis_canvas: 'linis_canvas([kulay]) / canvas_clear("#0f172a")\n- Binubura ang Canvas 2D at pinupuno ng bagong kulay sa likod.',
  iguhit_kahon: 'iguhit_kahon(x, y, w, h, kulay, [puno?])\n- Gumuguhit ng parihaba/kahon sa Canvas 2D.',
  iguhit_bilog: 'iguhit_bilog(x, y, radius, kulay, [puno?])\n- Gumuguhit ng bilog sa Canvas 2D.',
  iguhit_linya: 'iguhit_linya(x1, y1, x2, y2, kulay, [kapal])\n- Gumuguhit ng tuwid na linya sa pagitan ng dalawang punto sa Canvas 2D.',
  iguhit_teksto: 'iguhit_teksto(teksto, x, y, kulay, [laki_px])\n- Nagpi-print ng label o marka direkta sa loob ng Canvas 2D.',
  iguhit_sprite: 'iguhit_sprite(larawan_o_emoji, x, y, w, h, [ikot, baligtad, kulay, alpha, frame, cols, rows])\n- Gumuguhit ng sprite (emoji, larawan, o sprite sheet) sa Canvas 2D na may tint at alpha.',
  buhayin: 'buhayin(pangalan_ng_gawa, [fps])\n- Nagsisimula ng tuloy-tuloy na animation loop (hanggang 60 FPS) na tumatawag sa iyong function.',
  ihinto_animasyon: 'ihinto_animasyon() / stop_animate()\n- Pinatitigil ang tumatakbong Canvas animation loop.',
  banggaan_kahon: 'banggaan_kahon(a, b)  o  banggaan_kahon(x1,y1,w1,h1, x2,y2,w2,h2)\n- Sinusuri kung nagbanggaan ang dalawang kahon (tama/mali).',
  banggaan_bilog: 'banggaan_bilog(a, b)  o  banggaan_bilog(x1,y1,r1, x2,y2,r2)\n- Sinusuri kung nagbanggaan ang dalawang bilog (tama/mali).',
  pisika_galaw: 'b = pisika_galaw(b, gravity, dt, friction, sahig_y)  o  b = pisika_galaw(b, dt, {"max_x": 360, "bounce": 0.5, "platforms": [...]})\n- Nagbabalik ng bagong talaan na may na-update na x, y, vx, vy, grounded (hindi binabago ang lumang bagay).',
  hagod: 'hagod(simula, wakas, t) / lerp(a, b, t)\n- Makinis na linear interpolation sa pagitan ng simula at wakas (t = 0 hanggang 1).',
  layo: 'layo(x1, y1, x2, y2)  o  layo(puntoA, puntoB)\n- Kinukuwenta ang Euclidean distance sa pagitan ng dalawang punto.',
  musika: 'musika("adventure" | "C4 E4 G4", [tempo], [loop?])\n- Nagpapatugtog ng offline background music loop gamit ang Web Audio.',
  tigil_musika: 'tigil_musika() / stop_music()\n- Pinatitigil ang tumutugtog na background music loop.',
  estado_mouse: 'estado_mouse()\n- Nagbabalik ng talaan (x, y, down, dragging, start_x, start_y, dx, dy, clicked, just_released, inside, wheel).',
  pos_x: 'pos_x() / mouse_x()\n- Ibinabalik ang kasalukuyang X coordinate ng mouse/touch sa Canvas.',
  pos_y: 'pos_y() / mouse_y()\n- Ibinabalik ang kasalukuyang Y coordinate ng mouse/touch sa Canvas.',
  nakapindot: 'nakapindot() / is_pointer_down()\n- Nagbabalik ng tama kung nakadiin ang mouse o daliri sa Canvas.',
  nakapindot_teklado: 'nakapindot_teklado("ArrowRight" | "space") / is_key_down("a")\n- Hindi humihintong check kung nakadiin ang key sa kasalukuyang frame.',
  pinindot_teklado: 'pinindot_teklado("space") / key_pressed("Enter")\n- Nagbabalik ng tama sa eksaktong frame kung kailan unang pinindot ang key.',
  paalala: 'paalala(pamagat, mensahe, [uri], [antala_ms])\n- Nagpapakita ng in-app notification o naka-iskedyul na paalala.',
  tsart: 'tsart("bar" | "line" | "pie", mga_label, mga_halaga, [pamagat, kulay])\n- Gumagawa ng interactive SVG chart mula sa listahan ng datos.',
  etiketa: 'etiketa("id", "Teksto", [kulay])\n- Gumagawa ng may-pangalang teksto na puwedeng baguhin sa pwesto gamit ang baguhin_teksto.',
  baguhin_teksto: 'baguhin_teksto("id", "Bagong Teksto", [kulay])\n- Pinapalitan ang teksto ng umiiral na etiketa nang hindi nagdadagdag ng bagong linya.',
  itakda_pindutan: 'itakda_pindutan("id", "Bagong Label", [disabled?])\n- Binabago ang label o disabled estado ng pindutan sa pwesto.',
};

export const DIWA_HELP_TOPICS_EN: Record<string, string> = {
  default: [
    "=== Diwa Help (Core Commands) ===",
    '• print / write "text"             — Print a message or write to a virtual file',
    '• read() / read("file")            — Prompt for user input or read a virtual file',
    '• open("file", ["rw"])             — Open a virtual file handle',
    "• var / list() / dict()            — Create a variable, list, or dictionary",
    "• if / else                        — Conditional branches (brace-free)",
    "• fn / call / return               — Define and invoke functions",
    "• while / repeat / for             — Loops (break = exit loop, continue = next step)",
    '• run("fn", ...) / goto(...)       — Call a function dynamically or switch directory',
    '• run_linux("ls / pwd / cat")      — Safe offline Linux sandbox commands',
    "• pamagat / talata / larawan / pindutan / color — Website Mode (.html)",
    "• canvas_create / draw_* / animate_loop / physics_step — Canvas 2D & Games",
    "• play_music / pointer_state / draw_chart / notify — Audio, Pointer & Stage",
    'Tip: Use help("command") for details (e.g. help("open")).',
  ].join("\n"),
  basahin: 'read() / read("prompt") / read("file.txt")\n- With no arguments or a prompt string: asks the user for console input.\n- With a file handle or existing virtual file path: reads and returns its text.',
  listahan: 'list() / list(a, b, ...)\n- Creates a new list (array). Example: var bag = list("sword", "shield")',
  talaan: 'dict() / dict("key", value, ...)\n- Creates a new dictionary (map). Example: var p = dict("hp", 100)',
  buksan: 'open("file.txt", ["rw" | "r" | "w" | "a"])\n- Opens a virtual file and returns a handle for read() and write().',
  isulat: 'write "text"  /  write("file.txt", "content")\n- With 1 argument: prints to the console.\n- With 2 arguments: writes to a virtual file path or open() handle.',
  takbo_linux: 'run_linux("command")\n- Runs safe offline virtual Linux commands (ls, pwd, cd, mkdir, touch, cat, echo, rm, cp, mv, head, tail, wc, grep, uname, whoami, date, env, help).',
  gawa: 'fn name param1, param2\n    return result\n- Defines a function using indentation (no braces or semicolons).',
  punta: 'goto("folder" | "fn_name" | "#section")\n- Changes virtual directory, jumps to a declared function, or navigates to an anchor/link.',
  takbo: 'run("fn_name", arg1, ...)\n- Dynamically executes a declared function (or built-in) and returns its result.',
  tulong: 'help() / teach("topic")\n- Displays the offline Diwa command reference in your selected language.',
  baryabol: 'var name = value  (or plain name = value)\n- Declares a variable holding a number, string, boolean, list, or dictionary.',
  habang: 'while condition\n    ...\n- Repeats an indented block while the condition stays true (use break to exit).',
  para_sa: 'for item in list\n    print item\n- Iterates over every element of a list, range, string, or dictionary.',
  ulitin: 'repeat 5\n    print "Hello"\n- Repeats an indented block a fixed number of times.',
  kung: 'if condition\n    ...\nelse\n    ...\n- Conditional branch (if / else) using indentation.',
  kung_hindi: 'if condition\n    ...\nelse\n    ...\n- The "else" branch executed when the preceding if condition is false.',
  huminto: 'break\n- Immediately exits the innermost active loop (while, repeat, for).',
  balik: 'return value\n- Returns a value from a function and exits it immediately.',
  ipakita: 'print "Hello {name}"\n- Prints text, numbers, lists, or dictionaries.',
  pamagat: 'pamagat "My Page"\n- Renders an HTML heading/title in Website Mode (.html).',
  talata: 'talata "Paragraph text"\n- Renders a text paragraph in Website Mode (.html).',
  larawan: 'larawan "image.png", "Description"\n- Embeds an image safely in Website Mode (.html).',
  pindutan: 'pindutan "Heal"\n    hp += 20\n- Creates a clickable HTML button in Website Mode (.html).',
  kulay: 'color "green"  or  color("green", "All clean!")\n- 1 arg: sets the active text color in Website and Console modes.\n- 2+ args: prints colored text immediately.',
  linis: 'clear()  /  linis()\n- Clears the console or website output screen.',
  oras: 'oras()  /  time_now()\n- Returns the current local time (HH:MM:SS).',
  petsa: 'petsa()  /  date_now()\n- Returns the current date (YYYY-MM-DD).',
  listahan_wifi: 'list_wifi()\n- Scans and returns available Wi-Fi networks (list of dicts with ssid, signal, secured, connected).',
  konekta_wifi: 'connect_wifi("SSID", ["password"])  /  connect_wifi()\n- Connects to a Wi-Fi network, disconnects with "disconnect", or returns connection status.',
  kumuha_online: 'fetch_online("https://...", ["file.txt"])\n- Fetches online or virtual (diwa://) data and optionally saves it to the virtual filesystem.',
  i_unzip: 'unzip("archive.zip", ["dest_folder"])\n- Extracts files from a .zip archive into the Diwa virtual filesystem.',
  buksan_web: 'open_web("https://...")\n- Safely validates and renders a clickable web link card in Console or Website output.',
  idagdag_sa_menu: 'add_menu_item("Label", ["fn_or_url"])\n- Adds an interactive menu item to the application menu bar.',
  tanggal_sa_menu: 'remove_menu_item("Label")\n- Removes a menu item from the application menu bar.',
  bersyon_check: 'version_check(["2.1.0"])\n- Returns the Diwa runtime version string or checks compatibility against a minimum version.',
  proteksyon: 'protect()  /  protect(value, ["hash" | "mask" | "sanitize" | "encrypt" | "decrypt"], [key])\n- 0 args: enables Protected Mode.\n- 1 arg: returns SHA-256 hash.\n- 2+ args: supports "mask", "sanitize", and keyed "encrypt"/"decrypt".',
  gumawa_canvas: 'canvas_create(width, height, [bgColor])\n- Creates an offline 2D drawing canvas for games and interactive graphics.',
  linis_canvas: 'canvas_clear([bgColor])\n- Clears the 2D canvas and fills it with the background color.',
  iguhit_kahon: 'draw_rect(x, y, w, h, color, [filled?])\n- Draws a rectangle on the 2D canvas.',
  iguhit_bilog: 'draw_circle(x, y, radius, color, [filled?])\n- Draws a circle on the 2D canvas.',
  iguhit_linya: 'draw_line(x1, y1, x2, y2, color, [width])\n- Draws a line segment between two coordinates on the 2D canvas.',
  iguhit_teksto: 'draw_text(text, x, y, color, [sizePx])\n- Draws crisp text directly onto the 2D canvas.',
  iguhit_sprite: 'draw_sprite(emojiOrSrc, x, y, w, h, [rotationDeg, flipX, tint, alpha, frame, cols, rows])\n- Draws an emoji, image, or sprite sheet frame on the 2D canvas with tint and alpha.',
  buhayin: 'animate_loop(fnName, [fps])\n- Starts a smooth requestAnimationFrame loop calling your function every frame.',
  ihinto_animasyon: 'stop_animate()\n- Stops the currently running Canvas 2D animation loop.',
  banggaan_kahon: 'collide_rect(a, b) or collide_rect(x1,y1,w1,h1, x2,y2,w2,h2)\n- Returns true if two axis-aligned boxes overlap.',
  banggaan_bilog: 'collide_circle(a, b) or collide_circle(x1,y1,r1, x2,y2,r2)\n- Returns true if two circles overlap.',
  pisika_galaw: 'b = physics_step(b, gravity, dt, friction, floorY) or b = physics_step(b, dt, {"max_x": 360, "bounce": 0.5, "platforms": [...]})\n- Returns an updated dict copy with x, y, vx, vy, grounded (never mutates input).',
  hagod: 'lerp(start, end, t)\n- Linearly interpolates between start and end with t clamped to [0, 1].',
  layo: 'distance(x1, y1, x2, y2) or distance(pointA, pointB)\n- Computes the Euclidean distance between two 2D points.',
  musika: 'play_music("adventure" | "C4 E4 G4", [tempoBpm], [loop?])\n- Plays synthesized offline background music via Web Audio.',
  tigil_musika: 'stop_music()\n- Stops the currently playing synthesized background music loop.',
  estado_mouse: 'pointer_state()\n- Returns a dict with x, y, down, dragging, start_x, start_y, dx, dy, clicked, just_released, inside, wheel.',
  pos_x: 'mouse_x() / pointer_x()\n- Returns the current horizontal pointer coordinate on the 2D canvas.',
  pos_y: 'mouse_y() / pointer_y()\n- Returns the current vertical pointer coordinate on the 2D canvas.',
  nakapindot: 'is_pointer_down() / mouse_down()\n- Returns true while the mouse button or touch pointer is pressed on the canvas.',
  nakapindot_teklado: 'is_key_down("ArrowRight" | "space")\n- Non-blocking check returning true while the specified key (or any key) is held down.',
  pinindot_teklado: 'key_pressed("space" | "Enter")\n- Edge-triggered check returning true only on the single frame the key is freshly pressed.',
  paalala: 'notify(title, message, [kind], [delayMs])\n- Shows an in-app toast alert or schedules an offline reminder.',
  tsart: 'draw_chart("bar" | "line" | "pie", labels, values, [title, color])\n- Renders an interactive SVG chart from your lists.',
  etiketa: 'ui_label("id", "Text", [color])\n- Creates a named UI text element whose contents can be updated in place with set_text.',
  baguhin_teksto: 'set_text("id", "New Text", [color])\n- Updates an existing named label in place without appending duplicate blocks.',
  itakda_pindutan: 'set_button("id", "New Label", [disabled?])\n- Updates a named button\'s label text and/or disabled state in place.',
};

export const DIWA_HELP_TOPICS_BY_LANG: Record<DiwaHelpLang, Record<string, string>> = {
  tl: DIWA_HELP_TOPICS,
  en: DIWA_HELP_TOPICS_EN,
};

export const DIWA_HELP_TOPIC_ALIASES: Record<string, string> = {
  read: "basahin",
  read_file: "basahin",
  open: "buksan",
  open_file: "buksan",
  write: "isulat",
  write_file: "isulat",
  list: "listahan",
  make_list: "listahan",
  new_list: "listahan",
  gumawa_listahan: "listahan",
  dict: "talaan",
  make_dict: "talaan",
  new_dict: "talaan",
  gumawa_talaan: "talaan",
  run_linux: "takbo_linux",
  linux: "takbo_linux",
  fn: "gawa",
  func: "gawa",
  def: "gawa",
  gawin: "gawa",
  goto: "punta",
  go_to: "punta",
  goto_target: "punta",
  run: "takbo",
  run_fn: "takbo",
  help: "tulong",
  guro: "tulong",
  teach: "tulong",
  explicar: "tulong",
  var: "baryabol",
  let: "baryabol",
  variable: "baryabol",
  while: "habang",
  loop: "habang",
  for: "para_sa",
  repeat: "ulitin",
  if: "kung",
  kapag: "kung",
  else: "kung_hindi",
  "or else": "kung_hindi",
  kundi: "kung_hindi",
  "kung hindi": "kung_hindi",
  break: "huminto",
  hinto: "huminto",
  tigil: "huminto",
  return: "balik",
  ibalik: "balik",
  print: "ipakita",
  show: "ipakita",
  say: "ipakita",
  web_title: "pamagat",
  web_paragraph: "talata",
  web_image: "larawan",
  button: "pindutan",
  color: "kulay",
  print_color: "kulay",
  clear: "linis",
  clear_screen: "linis",
  linisin: "linis",
  time_now: "oras",
  oras_ngayon: "oras",
  date_now: "petsa",
  petsa_ngayon: "petsa",
  list_wifi: "listahan_wifi",
  wifi_list: "listahan_wifi",
  scan_wifi: "listahan_wifi",
  connect_wifi: "konekta_wifi",
  kumonekta_wifi: "konekta_wifi",
  wifi_connect: "konekta_wifi",
  fetch_online: "kumuha_online",
  kunin_online: "kumuha_online",
  download_online: "kumuha_online",
  unzip: "i_unzip",
  buksan_zip: "i_unzip",
  open_web: "buksan_web",
  add_menu_item: "idagdag_sa_menu",
  add_to_menu: "idagdag_sa_menu",
  dagdag_menu: "idagdag_sa_menu",
  remove_menu_item: "tanggal_sa_menu",
  remove_from_menu: "tanggal_sa_menu",
  tanggalin_sa_menu: "tanggal_sa_menu",
  version_check: "bersyon_check",
  check_version: "bersyon_check",
  bersyon: "bersyon_check",
  protect: "proteksyon",
  protektahan: "proteksyon",
  canvas: "gumawa_canvas",
  canvas_create: "gumawa_canvas",
  create_canvas: "gumawa_canvas",
  canvas_clear: "linis_canvas",
  clear_canvas: "linis_canvas",
  burahin_canvas: "linis_canvas",
  draw_rect: "iguhit_kahon",
  rect: "iguhit_kahon",
  iguhit_parihaba: "iguhit_kahon",
  draw_circle: "iguhit_bilog",
  circle: "iguhit_bilog",
  draw_line: "iguhit_linya",
  line: "iguhit_linya",
  draw_text: "iguhit_teksto",
  draw_sprite: "iguhit_sprite",
  sprite: "iguhit_sprite",
  animate_loop: "buhayin",
  animate: "buhayin",
  ikot_animasyon: "buhayin",
  stop_animate: "ihinto_animasyon",
  tigil_animasyon: "ihinto_animasyon",
  collide_rect: "banggaan_kahon",
  nagbanggaan: "banggaan_kahon",
  collide_circle: "banggaan_bilog",
  circle_collide: "banggaan_bilog",
  physics_step: "pisika_galaw",
  galaw_pisika: "pisika_galaw",
  lerp: "hagod",
  distance: "layo",
  distansya: "layo",
  dist: "layo",
  play_music: "musika",
  tugtog_musika: "musika",
  stop_music: "tigil_musika",
  ihinto_musika: "tigil_musika",
  pointer_state: "estado_mouse",
  mouse_state: "estado_mouse",
  mouse_x: "pos_x",
  pointer_x: "pos_x",
  mouse_y: "pos_y",
  pointer_y: "pos_y",
  is_pointer_down: "nakapindot",
  mouse_down: "nakapindot",
  pinipindot: "nakapindot",
  is_key_down: "nakapindot_teklado",
  key_down: "nakapindot_teklado",
  hawak_pindot: "nakapindot_teklado",
  key_pressed: "pinindot_teklado",
  just_pressed: "pinindot_teklado",
  bagong_pindot: "pinindot_teklado",
  notify: "paalala",
  abisuhan: "paalala",
  draw_chart: "tsart",
  chart: "tsart",
  grap: "tsart",
  ui_label: "etiketa",
  set_text: "baguhin_teksto",
  baguhin_teksto: "baguhin_teksto",
  itakda_teksto: "baguhin_teksto",
  set_button: "itakda_pindutan",
  baguhin_pindutan: "itakda_pindutan",
};

export function formatDiwaHelp(rawTopic?: string, rawLanguage?: string): string {
  const cleaned = String(rawTopic ?? "").trim().toLowerCase();
  let lang = resolveDiwaHelpLang(rawLanguage);

  if (
    !rawLanguage &&
    (cleaned === "en" || cleaned === "english" || cleaned === "tl" || cleaned === "tagalog")
  ) {
    lang = resolveDiwaHelpLang(cleaned);
    return DIWA_HELP_TOPICS_BY_LANG[lang].default;
  }

  const topics = DIWA_HELP_TOPICS_BY_LANG[lang];
  if (!cleaned) return topics.default;
  const canonical = DIWA_HELP_TOPIC_ALIASES[cleaned] ?? cleaned;
  if (topics[canonical]) return topics[canonical];

  if (lang === "en") {
    return `No help guide found for "${rawTopic}". Try: help(), help("read"), help("open"), help("run_linux"), or help("else").`;
  }
  return `Walang gabay para sa "${rawTopic}". Subukan ang: tulong(), tulong("basahin"), tulong("buksan"), tulong("takbo_linux"), o tulong("kung_hindi").`;
}

export interface DiwaVfsState {
  cwd: string;
  dirs: Set<string>;
  files: Map<string, string>;
}

export function createInitialVfsState(): DiwaVfsState {
  return {
    cwd: "/home/diwa",
    dirs: new Set<string>(["/", "/bin", "/etc", "/home", "/home/diwa", "/tmp", "/usr"]),
    files: new Map<string, string>([
      [
        "/etc/os-release",
        'NAME="DiwaOS Linux"\nVERSION="1.0 LTS"\nID=diwa\nPRETTY_NAME="DiwaOS 1.0 (Offline Sandbox)"',
      ],
      ["/home/diwa/basahin_ako.txt", "Maligayang pagdating sa Diwa Linux Sandbox!"],
    ]),
  };
}

export function resolveVfsPath(cwd: string, rawInput: string): string {
  let raw = String(rawInput ?? "").trim();
  if (!raw || raw === ".") return cwd || "/home/diwa";
  if (raw === "~") return "/home/diwa";
  if (raw.startsWith("~/")) raw = "/home/diwa/" + raw.slice(2);
  const combined = raw.startsWith("/") ? raw : `${cwd === "/" ? "" : cwd}/${raw}`;
  const parts: string[] = [];
  for (const seg of combined.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return "/" + parts.join("/");
}

export function ensureVfsParentDirs(vfs: DiwaVfsState, filePath: string): void {
  const parts = filePath.split("/").filter(Boolean);
  let cur = "";
  for (let i = 0; i < parts.length - 1; i++) {
    cur += "/" + parts[i];
    vfs.dirs.add(cur);
  }
}

export function isLikelyFilePath(raw: string): boolean {
  const t = raw.trim();
  if (!t) return false;
  if (/^(\.{0,2}\/|~\/)/.test(t)) return true;
  if (/\.(txt|diwa|json|md|csv|log|html|sh|conf|dat|ini|xml|yaml|yml)$/i.test(t)) return true;
  return !/\s/.test(t) && /\.[a-z0-9]{1,6}$/i.test(t);
}

function splitShellSegments(commandLine: string): string[] {
  const segments: string[] = [];
  let cur = "";
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < commandLine.length; i++) {
    const ch = commandLine[i];
    if (quote) {
      if (ch === "\\" && i + 1 < commandLine.length && quote === '"') {
        cur += ch + commandLine[++i];
        continue;
      }
      if (ch === quote) quote = null;
      cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ";") {
      if (cur.trim()) segments.push(cur.trim());
      cur = "";
      continue;
    }
    if (ch === "&" && commandLine[i + 1] === "&") {
      if (cur.trim()) segments.push(cur.trim());
      cur = "";
      i++;
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) segments.push(cur.trim());
  return segments;
}

function tokenizeShellArgs(segment: string): {
  args: string[];
  redirect?: { mode: "w" | "a"; file: string };
} {
  const tokens: string[] = [];
  let cur = "";
  let inToken = false;
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (quote) {
      if (ch === "\\" && i + 1 < segment.length && quote === '"') {
        cur += segment[++i];
        inToken = true;
        continue;
      }
      if (ch === quote) {
        quote = null;
        inToken = true;
        continue;
      }
      cur += ch;
      inToken = true;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      inToken = true;
      continue;
    }
    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(cur);
        cur = "";
        inToken = false;
      }
      continue;
    }
    if (ch === ">") {
      if (inToken) {
        tokens.push(cur);
        cur = "";
        inToken = false;
      }
      if (segment[i + 1] === ">") {
        tokens.push(">>");
        i++;
      } else {
        tokens.push(">");
      }
      continue;
    }
    cur += ch;
    inToken = true;
  }
  if (inToken) tokens.push(cur);

  let redirect: { mode: "w" | "a"; file: string } | undefined;
  const cleanArgs: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if ((tokens[i] === ">" || tokens[i] === ">>") && i + 1 < tokens.length) {
      redirect = { mode: tokens[i] === ">>" ? "a" : "w", file: tokens[i + 1] };
      i++;
    } else {
      cleanArgs.push(tokens[i]);
    }
  }
  return { args: cleanArgs, redirect };
}

function listDirChildren(vfs: DiwaVfsState, dirPath: string): { name: string; isDir: boolean; size: number }[] {
  const prefix = dirPath === "/" ? "/" : dirPath + "/";
  const seen = new Map<string, { name: string; isDir: boolean; size: number }>();

  for (const d of vfs.dirs) {
    if (d === dirPath || !d.startsWith(prefix)) continue;
    const rest = d.slice(prefix.length);
    const first = rest.split("/")[0];
    if (first && !seen.has(first)) {
      seen.set(first, { name: first, isDir: true, size: 4096 });
    }
  }

  for (const [f, content] of vfs.files.entries()) {
    if (!f.startsWith(prefix)) continue;
    const rest = f.slice(prefix.length);
    if (!rest.includes("/")) {
      seen.set(rest, { name: rest, isDir: false, size: content.length });
    } else {
      const first = rest.split("/")[0];
      if (first && !seen.has(first)) {
        seen.set(first, { name: first, isDir: true, size: 4096 });
      }
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function executeVirtualLinuxCommand(
  vfs: DiwaVfsState,
  rawCmdLine: string,
  onClear?: () => void
): string {
  const segments = splitShellSegments(String(rawCmdLine ?? ""));
  if (segments.length === 0) return "";
  const outputs: string[] = [];

  for (const seg of segments) {
    const { args, redirect } = tokenizeShellArgs(seg);
    if (args.length === 0) continue;
    const cmd = args[0];
    const rest = args.slice(1);
    let out = "";

    switch (cmd) {
      case "pwd":
        out = vfs.cwd;
        break;
      case "cd": {
        const target = rest[0] ?? "~";
        const resolved = resolveVfsPath(vfs.cwd, target);
        if (vfs.dirs.has(resolved)) {
          vfs.cwd = resolved;
        } else {
          out = `cd: walang ganyang folder: ${target}`;
        }
        break;
      }
      case "ls": {
        let showLong = false;
        let showAll = false;
        let targetArg: string | undefined;
        for (const a of rest) {
          if (a.startsWith("-")) {
            if (a.includes("l")) showLong = true;
            if (a.includes("a")) showAll = true;
          } else {
            targetArg = a;
          }
        }
        const resolved = resolveVfsPath(vfs.cwd, targetArg ?? ".");
        if (vfs.files.has(resolved)) {
          const leaf = resolved.split("/").pop() ?? resolved;
          const size = vfs.files.get(resolved)!.length;
          out = showLong ? `-rw-r--r-- 1 diwa diwa ${String(size).padStart(5, " ")} ${leaf}` : leaf;
        } else if (vfs.dirs.has(resolved)) {
          const entries = listDirChildren(vfs, resolved).filter((e) => showAll || !e.name.startsWith("."));
          if (showLong) {
            out = entries
              .map((e) => `${e.isDir ? "drwxr-xr-x" : "-rw-r--r--"} 1 diwa diwa ${String(e.size).padStart(5, " ")} ${e.name}${e.isDir ? "/" : ""}`)
              .join("\n");
          } else {
            out = entries.map((e) => (e.isDir ? `${e.name}/` : e.name)).join("  ");
          }
        } else {
          out = `ls: hindi mahanap ang '${targetArg}'`;
        }
        break;
      }
      case "mkdir": {
        const recursive = rest.includes("-p");
        const targets = rest.filter((a) => !a.startsWith("-"));
        for (const t of targets) {
          const resolved = resolveVfsPath(vfs.cwd, t);
          if (recursive) {
            ensureVfsParentDirs(vfs, resolved + "/_");
          }
          const parent = resolved.slice(0, resolved.lastIndexOf("/")) || "/";
          if (vfs.dirs.has(parent) || recursive) {
            vfs.dirs.add(resolved);
          } else {
            out += (out ? "\n" : "") + `mkdir: hindi magawa ang '${t}' (walang parent folder)`;
          }
        }
        break;
      }
      case "touch": {
        for (const t of rest) {
          if (t.startsWith("-")) continue;
          const resolved = resolveVfsPath(vfs.cwd, t);
          ensureVfsParentDirs(vfs, resolved);
          if (!vfs.files.has(resolved)) vfs.files.set(resolved, "");
        }
        break;
      }
      case "cat": {
        const parts: string[] = [];
        for (const t of rest) {
          const resolved = resolveVfsPath(vfs.cwd, t);
          if (vfs.files.has(resolved)) parts.push(vfs.files.get(resolved)!);
          else parts.push(`cat: ${t}: walang ganyang file`);
        }
        out = parts.join("\n");
        break;
      }
      case "echo":
        out = rest.join(" ");
        break;
      case "rm": {
        const recursive = rest.some((a) => a.startsWith("-") && a.includes("r"));
        const targets = rest.filter((a) => !a.startsWith("-"));
        for (const t of targets) {
          const resolved = resolveVfsPath(vfs.cwd, t);
          if (vfs.files.has(resolved)) {
            vfs.files.delete(resolved);
          } else if (vfs.dirs.has(resolved)) {
            if (!recursive || resolved === "/") {
              out += (out ? "\n" : "") + `rm: hindi mabura ang folder '${t}' nang walang -r`;
            } else {
              const prefix = resolved + "/";
              for (const k of Array.from(vfs.files.keys())) {
                if (k.startsWith(prefix)) vfs.files.delete(k);
              }
              for (const d of Array.from(vfs.dirs)) {
                if (d === resolved || d.startsWith(prefix)) vfs.dirs.delete(d);
              }
            }
          } else {
            out += (out ? "\n" : "") + `rm: walang ganyang file: ${t}`;
          }
        }
        break;
      }
      case "cp":
      case "mv": {
        const operands = rest.filter((a) => !a.startsWith("-"));
        if (operands.length < 2) {
          out = `${cmd}: kulang ang file na pinagmulan at patutunguhan`;
          break;
        }
        const src = resolveVfsPath(vfs.cwd, operands[0]);
        let dest = resolveVfsPath(vfs.cwd, operands[1]);
        if (!vfs.files.has(src)) {
          out = `${cmd}: walang ganyang file '${operands[0]}'`;
          break;
        }
        if (vfs.dirs.has(dest)) {
          const leaf = src.split("/").pop() ?? "file";
          dest = dest === "/" ? `/${leaf}` : `${dest}/${leaf}`;
        }
        ensureVfsParentDirs(vfs, dest);
        vfs.files.set(dest, vfs.files.get(src)!);
        if (cmd === "mv") vfs.files.delete(src);
        break;
      }
      case "head":
      case "tail": {
        let count = 10;
        let fileArg: string | undefined;
        for (let idx = 0; idx < rest.length; idx++) {
          if (rest[idx] === "-n" && idx + 1 < rest.length) {
            count = Math.max(1, Number.parseInt(rest[++idx], 10) || 10);
          } else if (!rest[idx].startsWith("-")) {
            fileArg = rest[idx];
          }
        }
        if (!fileArg) {
          out = `${cmd}: maglagay ng pangalan ng file`;
        } else {
          const resolved = resolveVfsPath(vfs.cwd, fileArg);
          if (!vfs.files.has(resolved)) {
            out = `${cmd}: walang ganyang file: ${fileArg}`;
          } else {
            const lines = vfs.files.get(resolved)!.split("\n");
            out = (cmd === "head" ? lines.slice(0, count) : lines.slice(-count)).join("\n");
          }
        }
        break;
      }
      case "wc": {
        const fileArg = rest.find((a) => !a.startsWith("-"));
        if (!fileArg) {
          out = "wc: maglagay ng pangalan ng file";
        } else {
          const resolved = resolveVfsPath(vfs.cwd, fileArg);
          if (!vfs.files.has(resolved)) {
            out = `wc: walang ganyang file: ${fileArg}`;
          } else {
            const txt = vfs.files.get(resolved)!;
            const lines = txt.length === 0 ? 0 : txt.split("\n").length;
            const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
            const chars = txt.length;
            if (rest.includes("-l")) out = String(lines);
            else if (rest.includes("-w")) out = String(words);
            else if (rest.includes("-c")) out = String(chars);
            else out = `${lines} ${words} ${chars} ${fileArg}`;
          }
        }
        break;
      }
      case "grep": {
        if (rest.length < 2) {
          out = "grep: gamitin ang grep <salita> <file>";
        } else {
          const pattern = rest[0];
          const resolved = resolveVfsPath(vfs.cwd, rest[1]);
          if (!vfs.files.has(resolved)) {
            out = `grep: walang ganyang file: ${rest[1]}`;
          } else {
            out = vfs.files
              .get(resolved)!
              .split("\n")
              .filter((line) => line.includes(pattern))
              .join("\n");
          }
        }
        break;
      }
      case "uname":
        out = rest.includes("-a")
          ? "Linux diwa-vm 6.1.0-diwa #1 SMP Offline x86_64/wasm32 GNU/Linux"
          : "Linux";
        break;
      case "whoami":
        out = "diwa";
        break;
      case "id":
        out = "uid=1000(diwa) gid=1000(diwa) groups=1000(diwa)";
        break;
      case "hostname":
        out = "diwa-sandbox";
        break;
      case "date":
        out = new Date().toISOString().replace("T", " ").slice(0, 19);
        break;
      case "env":
        out = "HOME=/home/diwa\nUSER=diwa\nSHELL=/bin/diwa-sh\nLANG=tl_PH.UTF-8";
        break;
      case "which":
        out = rest[0] ? `/bin/${rest[0]}` : "";
        break;
      case "clear":
        onClear?.();
        out = "";
        break;
      case "help":
        out = "Mga sinusuportahang Linux utos: pwd, cd, ls, mkdir, touch, cat, echo, rm, cp, mv, head, tail, wc, grep, uname, whoami, id, hostname, date, env, which, clear";
        break;
      default:
        out = `[diwa-sh] hindi mahanap ang utos: ${cmd}`;
        break;
    }

    if (redirect) {
      const targetPath = resolveVfsPath(vfs.cwd, redirect.file);
      ensureVfsParentDirs(vfs, targetPath);
      if (redirect.mode === "a") {
        const prev = vfs.files.get(targetPath) ?? "";
        const next = prev ? `${prev}\n${out}` : out;
        vfs.files.set(targetPath, next);
      } else {
        vfs.files.set(targetPath, out);
      }
      out = "";
    }

    if (out.length > 0) outputs.push(out);
  }

  return outputs.join("\n");
}

// ============================================================================
// Version, Wi-Fi Sandbox, Online Fetch, Zip/Inflate, Menu, Web URL, Protection
// ============================================================================

export const DIWA_RUNTIME_VERSION = "2.1.0";

export function compareSemver(current: string, target: string): number {
  const parse = (v: string): number[] =>
    String(v)
      .trim()
      .replace(/^v/i, "")
      .split(".")
      .map((part) => {
        const m = part.match(/^\d+/);
        return m ? Number.parseInt(m[0], 10) : 0;
      });
  const a = parse(current);
  const b = parse(target);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

export interface DiwaMenuItem {
  id: string;
  label: string;
  action: string;
}

export interface DiwaWifiNetwork {
  ssid: string;
  signal: number;
  secured: boolean;
  password?: string;
}

export interface DiwaWifiState {
  connectedSsid: string | null;
  ipAddress: string | null;
  networks: DiwaWifiNetwork[];
}

export function createInitialWifiState(): DiwaWifiState {
  return {
    connectedSsid: null,
    ipAddress: null,
    networks: [
      { ssid: "DiwaLab-5G", signal: 95, secured: true, password: "diwa2025" },
      { ssid: "Barangay-Free", signal: 82, secured: false },
      { ssid: "Diwa-Home-5G", signal: 91, secured: false },
      { ssid: "Opisina-Secure", signal: 68, secured: true, password: "opisina2026" },
    ],
  };
}

export function listWifiNetworks(wifi: DiwaWifiState): DiwaValue[] {
  return wifi.networks.map((net) => {
    const isConn = wifi.connectedSsid === net.ssid;
    return {
      ssid: net.ssid,
      signal: net.signal,
      secured: net.secured,
      connected: isConn,
      konektado: isConn,
    };
  });
}

export function connectWifiNetwork(
  wifi: DiwaWifiState,
  ssidArg?: string,
  passwordArg?: string
): { [key: string]: DiwaValue } {
  const rawSsid = String(ssidArg ?? "").trim();
  if (!rawSsid || rawSsid.toLowerCase() === "status") {
    const isConn = wifi.connectedSsid !== null;
    const msg = wifi.connectedSsid
      ? `Konektado sa ${wifi.connectedSsid} (${wifi.ipAddress})`
      : "Walang aktibong koneksyon sa Wi-Fi.";
    return {
      connected: isConn,
      konektado: isConn,
      ssid: wifi.connectedSsid ?? "",
      ip: wifi.ipAddress ?? "",
      message: msg,
      mensahe: msg,
    };
  }

  const lower = rawSsid.toLowerCase();
  if (lower === "disconnect" || lower === "diskonekta" || lower === "off") {
    const prev = wifi.connectedSsid;
    wifi.connectedSsid = null;
    wifi.ipAddress = null;
    const msg = prev ? `Nadiskonekta mula sa ${prev}.` : "Walang aktibong koneksyon.";
    return {
      connected: false,
      konektado: false,
      ssid: "",
      ip: "",
      message: msg,
      mensahe: msg,
    };
  }

  const found = wifi.networks.find((n) => n.ssid.toLowerCase() === lower);
  if (!found) {
    const msg = `Hindi mahanap ang Wi-Fi network na '${rawSsid}'.`;
    return {
      connected: false,
      konektado: false,
      ssid: rawSsid,
      ip: "",
      message: msg,
      mensahe: msg,
    };
  }

  if (found.secured) {
    const provided = String(passwordArg ?? "");
    if (!provided || provided !== found.password) {
      const msg = `Maling password para sa '${found.ssid}'.`;
      return {
        connected: false,
        konektado: false,
        ssid: found.ssid,
        ip: "",
        message: msg,
        mensahe: msg,
      };
    }
  }

  wifi.connectedSsid = found.ssid;
  wifi.ipAddress = `192.168.1.${100 + Math.max(2, found.ssid.length)}`;
  const msg = `Konektado na sa '${found.ssid}' (${wifi.ipAddress}).`;
  return {
    connected: true,
    konektado: true,
    ssid: found.ssid,
    ip: wifi.ipAddress,
    signal: found.signal,
    message: msg,
    mensahe: msg,
  };
}

function normalizeParsedWebUrl(parsed: URL, trimmedInput: string): string {
  if (
    parsed.pathname === "/" &&
    !parsed.search &&
    !parsed.hash &&
    !trimmedInput.endsWith("/")
  ) {
    return parsed.origin;
  }
  return parsed.toString();
}

export function sanitizeDiwaWebUrl(raw: string): { safe: boolean; url: string; reason?: string } {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return { safe: false, url: "", reason: "Walang laman ang URL." };
  }
  if (/[\x00-\x1F\x7F]/.test(trimmed)) {
    return { safe: false, url: "", reason: "May bawal na character sa URL." };
  }
  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return { safe: false, url: "", reason: "Pinagbabawal ang hindi ligtas na URL scheme." };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return { safe: true, url: normalizeParsedWebUrl(parsed, trimmed) };
      }
    } catch {
      return { safe: false, url: "", reason: "Hindi wastong web URL." };
    }
  }
  if (trimmed.startsWith("#") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return { safe: true, url: trimmed };
  }
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return { safe: true, url: normalizeParsedWebUrl(parsed, trimmed) };
    } catch {
      return { safe: false, url: "", reason: "Hindi wastong web URL." };
    }
  }
  return { safe: false, url: "", reason: "Gumamit ng https:// o http:// na URL." };
}

export function resolveVirtualEndpoint(
  rawUrl: string,
  wifi: DiwaWifiState,
  vfs: DiwaVfsState
): string | null {
  const url = String(rawUrl ?? "").trim();
  if (url === "diwa://version" || url === "diwa://bersyon") {
    return DIWA_RUNTIME_VERSION;
  }
  if (url === "diwa://ping") {
    return "pong";
  }
  if (url === "diwa://wifi") {
    return JSON.stringify({
      connected: wifi.connectedSsid !== null,
      konektado: wifi.connectedSsid !== null,
      ssid: wifi.connectedSsid,
      ip: wifi.ipAddress,
      networks: wifi.networks.map((n) => ({ ssid: n.ssid, signal: n.signal, secured: n.secured })),
    });
  }
  if (url.startsWith("diwa://vfs/")) {
    const rawSub = url.slice("diwa://vfs/".length);
    const relTarget = resolveVfsPath(vfs.cwd, rawSub);
    if (vfs.files.has(relTarget)) return vfs.files.get(relTarget) ?? null;
    const absTarget = resolveVfsPath(vfs.cwd, `/${rawSub}`);
    return vfs.files.get(absTarget) ?? null;
  }
  return null;
}

// Pure-JS UTF-8 & Base64 helpers (works in Browser, Node, WebView)
export function utf8Encode(text: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text);
  }
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code < 0x80) out.push(code);
    else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      i++;
      code = 0x10000 + (((code & 0x3ff) << 10) | (text.charCodeAt(i) & 0x3ff));
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(out);
}

export function utf8Decode(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++];
    if (b0 < 0x80) out += String.fromCharCode(b0);
    else if (b0 < 0xe0) {
      const b1 = bytes[i++] ?? 0;
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if (b0 < 0xf0) {
      const b1 = bytes[i++] ?? 0;
      const b2 = bytes[i++] ?? 0;
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else {
      const b1 = bytes[i++] ?? 0;
      const b2 = bytes[i++] ?? 0;
      const b3 = bytes[i++] ?? 0;
      const cp = (((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f)) - 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function uint8ToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out +=
      B64_CHARS[(n >>> 18) & 63] +
      B64_CHARS[(n >>> 12) & 63] +
      (hasB1 ? B64_CHARS[(n >>> 6) & 63] : "=") +
      (hasB2 ? B64_CHARS[n & 63] : "=");
  }
  return out;
}

export function base64ToUint8(rawB64: string): Uint8Array {
  const cleaned = String(rawB64 ?? "").replace(/[^A-Za-z0-9+/=]/g, "");
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i += 4) {
    const c0 = B64_CHARS.indexOf(cleaned[i] ?? "A");
    const c1 = B64_CHARS.indexOf(cleaned[i + 1] ?? "A");
    const ch2 = cleaned[i + 2];
    const ch3 = cleaned[i + 3];
    const c2 = ch2 === "=" || ch2 === undefined ? 0 : B64_CHARS.indexOf(ch2);
    const c3 = ch3 === "=" || ch3 === undefined ? 0 : B64_CHARS.indexOf(ch3);
    if (c0 < 0 || c1 < 0) continue;
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    out.push((n >>> 16) & 0xff);
    if (ch2 && ch2 !== "=" && c2 >= 0) out.push((n >>> 8) & 0xff);
    if (ch3 && ch3 !== "=" && c3 >= 0) out.push(n & 0xff);
  }
  return new Uint8Array(out);
}

// Pure-JS synchronous SHA-256 (FIPS 180-4)
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function diwaSha256Bytes(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const padLen = ((data.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(off + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const digest = new Uint8Array(32);
  const dv = new DataView(digest.buffer);
  dv.setUint32(0, h0, false);
  dv.setUint32(4, h1, false);
  dv.setUint32(8, h2, false);
  dv.setUint32(12, h3, false);
  dv.setUint32(16, h4, false);
  dv.setUint32(20, h5, false);
  dv.setUint32(24, h6, false);
  dv.setUint32(28, h7, false);
  return digest;
}

export function diwaSha256Hex(input: string): string {
  const bytes = diwaSha256Bytes(utf8Encode(input));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function maskSensitiveText(raw: string): string {
  const s = String(raw ?? "");
  if (s.length <= 2) return "*".repeat(s.length);
  if (s.length <= 4) return s[0] + "*".repeat(s.length - 1);
  return s.slice(0, 2) + "*".repeat(s.length - 4) + s.slice(-2);
}

export function sanitizeTextValue(raw: string): string {
  return String(raw ?? "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/on[a-z]+\s*=/gi, "")
    .replace(/(javascript|vbscript):/gi, "");
}

function deriveKeystream(key: string, length: number): Uint8Array {
  const out = new Uint8Array(length);
  let block = diwaSha256Bytes(utf8Encode(`diwa-key:${key}`));
  let offset = 0;
  let counter = 0;
  while (offset < length) {
    const nextInput = new Uint8Array(block.length + 4);
    nextInput.set(block);
    nextInput[block.length] = counter & 0xff;
    nextInput[block.length + 1] = (counter >> 8) & 0xff;
    nextInput[block.length + 2] = (counter >> 16) & 0xff;
    nextInput[block.length + 3] = (counter >> 24) & 0xff;
    block = diwaSha256Bytes(nextInput);
    const take = Math.min(block.length, length - offset);
    out.set(block.subarray(0, take), offset);
    offset += take;
    counter += 1;
  }
  return out;
}

export function protectWithKey(plainText: string, key: string): string {
  const plain = utf8Encode(String(plainText ?? ""));
  const stream = deriveKeystream(String(key ?? ""), plain.length);
  const cipher = new Uint8Array(plain.length);
  for (let i = 0; i < plain.length; i++) {
    cipher[i] = plain[i] ^ stream[i];
  }
  return `diwa-prot:${uint8ToBase64(cipher)}`;
}

export function unprotectWithKey(token: string, key: string): string {
  const raw = String(token ?? "");
  if (!raw.startsWith("diwa-prot:")) return raw;
  const cipher = base64ToUint8(raw.slice("diwa-prot:".length));
  const stream = deriveKeystream(String(key ?? ""), cipher.length);
  const plain = new Uint8Array(cipher.length);
  for (let i = 0; i < cipher.length; i++) {
    plain[i] = cipher[i] ^ stream[i];
  }
  return utf8Decode(plain);
}

const PROTECT_MODES = new Set([
  "hash",
  "sha256",
  "mask",
  "takpan",
  "sanitize",
  "linis",
  "encrypt",
  "protect",
  "protektahan",
  "decrypt",
  "unprotect",
  "buksan",
]);

export function executeProtectCommand(
  args: DiwaValue[],
  formatVal: (v: DiwaValue) => string
): { enableStrict?: boolean; result: string | boolean } {
  if (args.length === 0) {
    return { enableStrict: true, result: true };
  }
  const inputStr = formatVal(args[0] ?? "");
  if (args.length === 1) {
    return { result: diwaSha256Hex(inputStr) };
  }
  const a1 = formatVal(args[1] ?? "").trim();
  const l1 = a1.toLowerCase();
  if (args.length === 2) {
    if (l1 === "hash" || l1 === "sha256") {
      return { result: diwaSha256Hex(inputStr) };
    }
    if (l1 === "mask" || l1 === "takpan") {
      return { result: maskSensitiveText(inputStr) };
    }
    if (l1 === "sanitize" || l1 === "linis") {
      return { result: sanitizeTextValue(inputStr) };
    }
    if (inputStr.startsWith("diwa-prot:")) {
      return { result: unprotectWithKey(inputStr, a1) };
    }
    return { result: protectWithKey(inputStr, a1) };
  }
  const a2 = formatVal(args[2] ?? "").trim();
  const l2 = a2.toLowerCase();
  let op = l2;
  let key = a1;
  if (PROTECT_MODES.has(l1) && !PROTECT_MODES.has(l2)) {
    op = l1;
    key = a2;
  }
  if (op === "hash" || op === "sha256") {
    return { result: diwaSha256Hex(inputStr) };
  }
  if (op === "mask" || op === "takpan") {
    return { result: maskSensitiveText(inputStr) };
  }
  if (op === "sanitize" || op === "linis") {
    return { result: sanitizeTextValue(inputStr) };
  }
  if (op === "decrypt" || op === "unprotect" || op === "buksan") {
    return { result: unprotectWithKey(inputStr, key) };
  }
  return { result: protectWithKey(inputStr, key) };
}

// ============================================================================
// Pure-JS RFC 1951 Inflate + PKZIP Extractor (Method 0 Stored & Method 8 Deflate)
// ============================================================================

interface HuffmanTable {
  counts: Int32Array;
  symbols: Int32Array;
}

function buildHuffmanTable(lengths: number[]): HuffmanTable {
  const MAX_BITS = 15;
  const counts = new Int32Array(MAX_BITS + 1);
  for (let i = 0; i < lengths.length; i++) {
    if (lengths[i] > 0) counts[lengths[i]]++;
  }
  const offsets = new Int32Array(MAX_BITS + 1);
  let left = 0;
  for (let bits = 1; bits <= MAX_BITS; bits++) {
    offsets[bits] = left;
    left += counts[bits];
  }
  const symbols = new Int32Array(lengths.length);
  for (let sym = 0; sym < lengths.length; sym++) {
    const len = lengths[sym];
    if (len !== 0) {
      symbols[offsets[len]++] = sym;
    }
  }
  return { counts, symbols };
}

const FIXED_LIT_LENGTHS = (() => {
  const arr = new Array<number>(288);
  for (let i = 0; i <= 143; i++) arr[i] = 8;
  for (let i = 144; i <= 255; i++) arr[i] = 9;
  for (let i = 256; i <= 279; i++) arr[i] = 7;
  for (let i = 280; i <= 287; i++) arr[i] = 8;
  return buildHuffmanTable(arr);
})();

const FIXED_DIST_TABLE = buildHuffmanTable(new Array<number>(32).fill(5));

const LEN_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115,
  131, 163, 195, 227, 258,
];
const LEN_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537,
  2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13,
  13,
];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

export function inflateRaw(src: Uint8Array): Uint8Array {
  let bytePos = 0;
  let bitBuf = 0;
  let bitCount = 0;
  const out: number[] = [];

  const needBits = (n: number): number => {
    while (bitCount < n) {
      if (bytePos >= src.length) throw new Error("Unexpected end of deflate stream");
      bitBuf |= src[bytePos++] << bitCount;
      bitCount += 8;
    }
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const decodeSym = (table: HuffmanTable): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= 15; len++) {
      code |= needBits(1);
      const count = table.counts[len];
      if (code - count < first) {
        return table.symbols[index + (code - first)];
      }
      index += count;
      first += count;
      first <<= 1;
      code <<= 1;
    }
    throw new Error("Invalid Huffman code in deflate stream");
  };

  let bfinal = 0;
  do {
    bfinal = needBits(1);
    const btype = needBits(2);

    if (btype === 0) {
      bitBuf = 0;
      bitCount = 0;
      if (bytePos + 4 > src.length) throw new Error("Corrupt stored block in deflate");
      const len = src[bytePos] | (src[bytePos + 1] << 8);
      bytePos += 4; // skip len & nlen
      for (let k = 0; k < len; k++) {
        out.push(src[bytePos++] ?? 0);
      }
    } else if (btype === 1 || btype === 2) {
      let litTable: HuffmanTable;
      let distTable: HuffmanTable;

      if (btype === 1) {
        litTable = FIXED_LIT_LENGTHS;
        distTable = FIXED_DIST_TABLE;
      } else {
        const hlit = needBits(5) + 257;
        const hdist = needBits(5) + 1;
        const hclen = needBits(4) + 4;
        const clLengths = new Array<number>(19).fill(0);
        for (let i = 0; i < hclen; i++) {
          clLengths[CL_ORDER[i]] = needBits(3);
        }
        const clTable = buildHuffmanTable(clLengths);
        const allLengths = new Array<number>(hlit + hdist).fill(0);
        let idx = 0;
        while (idx < hlit + hdist) {
          const sym = decodeSym(clTable);
          if (sym < 16) {
            allLengths[idx++] = sym;
          } else {
            let rep = 0;
            let val = 0;
            if (sym === 16) {
              val = idx > 0 ? allLengths[idx - 1] : 0;
              rep = needBits(2) + 3;
            } else if (sym === 17) {
              rep = needBits(3) + 3;
            } else {
              rep = needBits(7) + 11;
            }
            while (rep-- > 0 && idx < hlit + hdist) {
              allLengths[idx++] = val;
            }
          }
        }
        litTable = buildHuffmanTable(allLengths.slice(0, hlit));
        distTable = buildHuffmanTable(allLengths.slice(hlit));
      }

      while (true) {
        const sym = decodeSym(litTable);
        if (sym < 256) {
          out.push(sym);
        } else if (sym === 256) {
          break;
        } else {
          const lenIdx = sym - 257;
          const length = LEN_BASE[lenIdx] + (LEN_EXTRA[lenIdx] ? needBits(LEN_EXTRA[lenIdx]) : 0);
          const distSym = decodeSym(distTable);
          const distance = DIST_BASE[distSym] + (DIST_EXTRA[distSym] ? needBits(DIST_EXTRA[distSym]) : 0);
          for (let k = 0; k < length; k++) {
            out.push(out[out.length - distance] ?? 0);
          }
        }
      }
    } else {
      throw new Error("Invalid deflate block type");
    }
  } while (bfinal === 0);

  return new Uint8Array(out);
}

function sanitizeZipEntryPath(rawEntry: string): string | null {
  const parts = String(rawEntry ?? "")
    .replace(/\\/g, "/")
    .split("/")
    .filter((seg) => seg && seg !== "." && seg !== "..");
  if (parts.length === 0) return null;
  return parts.join("/");
}

export function decodeVfsArchiveBytes(rawContent: string): Uint8Array {
  const raw = String(rawContent ?? "");
  if (raw.startsWith("base64:")) {
    return base64ToUint8(raw.slice("base64:".length));
  }
  if (/^data:[^;]+;base64,/i.test(raw)) {
    const idx = raw.indexOf(";base64,");
    return base64ToUint8(raw.slice(idx + ";base64,".length));
  }
  // Treat Latin-1 byte string if raw PK\x03\x04 binary string was stored directly
  if (raw.startsWith("PK\u0003\u0004") || raw.startsWith("PK\u0005\u0006")) {
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
  return base64ToUint8(raw);
}

export function parseZipEntries(zipBytes: Uint8Array): { name: string; isDir: boolean; text: string }[] {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const results: { name: string; isDir: boolean; text: string }[] = [];

  // Prefer End of Central Directory (0x06054b50) to handle data descriptors cleanly
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBytes.length - 65557);
  for (let i = zipBytes.length - 22; i >= minOffset; i--) {
    if (
      zipBytes[i] === 0x50 &&
      zipBytes[i + 1] === 0x4b &&
      zipBytes[i + 2] === 0x05 &&
      zipBytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset !== -1) {
    const entryCount = view.getUint16(eocdOffset + 10, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    for (let idx = 0; idx < entryCount && cdOffset + 46 <= zipBytes.length; idx++) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);
      const rawName = utf8Decode(zipBytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;

      const isDir = rawName.endsWith("/");
      const safeName = sanitizeZipEntryPath(rawName);
      if (!safeName) continue;
      if (isDir) {
        results.push({ name: safeName, isDir: true, text: "" });
        continue;
      }
      if (localHeaderOffset + 30 > zipBytes.length || view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
        continue;
      }
      const lNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
      const compSlice = zipBytes.subarray(dataStart, dataStart + compSize);
      const fileBytes =
        method === 0 ? compSlice : method === 8 ? inflateRaw(compSlice) : null;
      if (!fileBytes) {
        throw new Error(`Hindi suportadong zip compression method: ${method}`);
      }
      results.push({ name: safeName, isDir: false, text: utf8Decode(fileBytes) });
    }
    return results;
  }

  // Fallback: walk local file headers sequentially (0x04034b50)
  let offset = 0;
  while (offset + 30 <= zipBytes.length && view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const rawName = utf8Decode(zipBytes.subarray(offset + 30, offset + 30 + nameLen));
    const dataStart = offset + 30 + nameLen + extraLen;
    const compSlice = zipBytes.subarray(dataStart, dataStart + compSize);
    offset = dataStart + compSize;

    const isDir = rawName.endsWith("/");
    const safeName = sanitizeZipEntryPath(rawName);
    if (!safeName) continue;
    if (isDir) {
      results.push({ name: safeName, isDir: true, text: "" });
      continue;
    }
    const fileBytes = method === 0 ? compSlice : method === 8 ? inflateRaw(compSlice) : null;
    if (!fileBytes) {
      throw new Error(`Hindi suportadong zip compression method: ${method}`);
    }
    results.push({ name: safeName, isDir: false, text: utf8Decode(fileBytes) });
  }
  return results;
}

export function unzipArchiveToVfs(
  vfs: DiwaVfsState,
  archivePathArg: string,
  destDirArg?: string
): string[] {
  const isInlineArchive =
    archivePathArg.startsWith("base64:") ||
    /^data:[^;]+;base64,/i.test(archivePathArg) ||
    archivePathArg.startsWith("PK\u0003\u0004") ||
    archivePathArg.startsWith("PK\u0005\u0006");
  const rawContent = isInlineArchive
    ? archivePathArg
    : vfs.files.get(resolveVfsPath(vfs.cwd, archivePathArg));
  if (rawContent === undefined) return [];

  const zipBytes = decodeVfsArchiveBytes(rawContent);
  if (zipBytes.length < 4 || zipBytes[0] !== 0x50 || zipBytes[1] !== 0x4b) {
    return [];
  }

  const trimmedDest = String(destDirArg ?? "").trim();
  const destBase = trimmedDest ? resolveVfsPath(vfs.cwd, trimmedDest) : vfs.cwd;
  const isAbsoluteDest = trimmedDest.startsWith("/");
  const relDestPrefix = trimmedDest.replace(/^\.\//, "").replace(/\/+$/, "");
  vfs.dirs.add(destBase);
  const extractedFiles: string[] = [];
  const entries = parseZipEntries(zipBytes);

  for (const entry of entries) {
    const fullPath = resolveVfsPath(destBase, entry.name);
    if (entry.isDir) {
      vfs.dirs.add(fullPath);
      continue;
    }
    ensureVfsParentDirs(vfs, fullPath);
    vfs.files.set(fullPath, entry.text);
    const displayPath = isAbsoluteDest
      ? fullPath
      : relDestPrefix
        ? `${relDestPrefix}/${entry.name}`
        : entry.name;
    extractedFiles.push(displayPath);
  }
  return extractedFiles;
}

// Helper for building valid Stored PKZIP archives (useful for tests & in-memory archives)
export function createZipArchiveBytes(entries: { name: string; content: string }[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = utf8Encode(entry.name);
    const dataBytes = utf8Encode(entry.content);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true);
    lhv.setUint16(4, 20, true);
    lhv.setUint16(8, 0, true); // stored
    lhv.setUint32(18, dataBytes.length, true);
    lhv.setUint32(22, dataBytes.length, true);
    lhv.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, dataBytes);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint32(20, dataBytes.length, true);
    cdv.setUint32(24, dataBytes.length, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    cdParts.push(cd);

    offset += lh.length + dataBytes.length;
  }

  const cdSize = cdParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of cdParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}

// ============================================================================
// Offline Interactive Runtime Types (Canvas 2D, Physics, Chart, Notify, Pointer)
// ============================================================================

export type CanvasDrawOp =
  | { kind: "clear"; color?: string }
  | { kind: "rect"; x: number; y: number; w: number; h: number; color: string; fill: boolean }
  | { kind: "circle"; x: number; y: number; r: number; color: string; fill: boolean }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | { kind: "text"; text: string; x: number; y: number; color: string; size: number }
  | {
      kind: "sprite";
      src: string;
      x: number;
      y: number;
      w: number;
      h: number;
      rotation: number;
      flipX: boolean;
      tint?: string;
      alpha?: number;
      sx?: number;
      sy?: number;
      sw?: number;
      sh?: number;
      frame?: number;
      cols?: number;
      rows?: number;
    };

export interface DiwaPointerState {
  x: number;
  y: number;
  down: boolean;
  dragging: boolean;
  start_x: number;
  start_y: number;
  dx: number;
  dy: number;
  clicked: boolean;
  just_released: boolean;
  inside: boolean;
  wheel: number;
}

export interface DiwaKeyState {
  downKeys: Set<string>;
  pressedKeys: Set<string>;
}

export function createDefaultKeyState(): DiwaKeyState {
  return {
    downKeys: new Set<string>(),
    pressedKeys: new Set<string>(),
  };
}

export function normalizeDiwaKeyName(rawKey: string): string {
  const cleaned = String(rawKey ?? "").trim().toLowerCase();
  if (!cleaned) return "";
  if (cleaned === " " || cleaned === "space" || cleaned === "spacebar" || cleaned === "espasyo") {
    return "space";
  }
  if (cleaned === "kanan" || cleaned === "right" || cleaned === "arrowright") return "arrowright";
  if (cleaned === "kaliwa" || cleaned === "left" || cleaned === "arrowleft") return "arrowleft";
  if (cleaned === "taas" || cleaned === "up" || cleaned === "arrowup") return "arrowup";
  if (cleaned === "baba" || cleaned === "down" || cleaned === "arrowdown") return "arrowdown";
  if (cleaned === "esc" || cleaned === "escape") return "escape";
  if (cleaned === "pasok" || cleaned === "enter" || cleaned === "return") return "enter";
  return cleaned;
}

export interface DiwaChartData {
  id: string;
  type: "bar" | "line" | "pie";
  title: string;
  labels: string[];
  values: number[];
  color: string;
}

export interface DiwaNotification {
  id: string;
  title: string;
  message: string;
  kind: "info" | "success" | "warning" | "error";
  delayMs: number;
}

export function createDefaultPointerState(): DiwaPointerState {
  return {
    x: 0,
    y: 0,
    down: false,
    dragging: false,
    start_x: 0,
    start_y: 0,
    dx: 0,
    dy: 0,
    clicked: false,
    just_released: false,
    inside: false,
    wheel: 0,
  };
}

export function sanitizeDiwaSpriteSrc(raw: string): string {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "";
  if (/^(javascript|vbscript):/i.test(trimmed)) return "";
  if (/^data:/i.test(trimmed) && !/^data:image\//i.test(trimmed)) return "";
  return trimmed;
}

export function normalizeColorString(raw: string, fallback = "#38bdf8"): string {
  const c = String(raw ?? "").trim().toLowerCase();
  if (!c) return fallback;
  const map: Record<string, string> = {
    pula: "#ef4444",
    asul: "#3b82f6",
    berde: "#22c55e",
    luntian: "#22c55e",
    dilaw: "#eab308",
    kahel: "#f97316",
    ube: "#a855f7",
    lila: "#a855f7",
    rosas: "#ec4899",
    puti: "#f8fafc",
    itim: "#0f172a",
    abo: "#64748b",
    ginto: "#f59e0b",
  };
  return map[c] ?? raw.trim();
}

function isPlainDictValue(v: DiwaValue | undefined): v is { [key: string]: DiwaValue } {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function numProp(dict: { [key: string]: DiwaValue } | undefined, keys: string[], fallback: number): number {
  if (!dict) return fallback;
  for (const k of keys) {
    if (k in dict && dict[k] !== null && dict[k] !== undefined) {
      const val = Number(dict[k]);
      if (Number.isFinite(val)) return val;
    }
  }
  return fallback;
}

function optNumProp(dict: { [key: string]: DiwaValue } | undefined, keys: string[]): number | null {
  if (!dict) return null;
  for (const k of keys) {
    if (k in dict) {
      if (dict[k] === null || dict[k] === undefined) return null;
      const val = Number(dict[k]);
      if (Number.isFinite(val)) return val;
    }
  }
  return null;
}

export function stepDiwaPhysics(args: DiwaValue[]): { [key: string]: DiwaValue } {
  const body = isPlainDictValue(args[0]) ? args[0] : {};
  let gravity = 900;
  let dt = 1 / 60;
  let friction = 0.92;
  let maxY: number | null = 240;
  let cfg: { [key: string]: DiwaValue } | undefined;

  if (args.length >= 2 && isPlainDictValue(args[1])) {
    cfg = args[1];
  } else if (args.length >= 3 && isPlainDictValue(args[2])) {
    dt = Number(args[1] ?? 1 / 60);
    cfg = args[2];
  } else {
    gravity = args.length >= 2 ? Number(args[1] ?? 900) : 900;
    dt = args.length >= 3 ? Number(args[2] ?? 1 / 60) : 1 / 60;
    friction = args.length >= 4 ? Number(args[3] ?? 0.92) : 0.92;
    maxY = args.length >= 5 ? (args[4] === null ? null : Number(args[4] ?? 240)) : 240;
    if (args.length >= 6 && isPlainDictValue(args[5])) {
      cfg = args[5];
    }
  }

  if (cfg) {
    gravity = numProp(cfg, ["gravity", "grabedad"], gravity);
    dt = numProp(cfg, ["dt"], dt);
    friction = numProp(cfg, ["friction", "alitan"], friction);
    if ("max_y" in cfg || "sahig_y" in cfg || "floor_y" in cfg) {
      maxY = optNumProp(cfg, ["max_y", "sahig_y", "floor_y"]);
    }
  }

  const safeGravity = Number.isFinite(gravity) ? gravity : 900;
  const safeDt = Math.max(0.001, Math.min(0.1, Number.isFinite(dt) ? dt : 1 / 60));
  const safeFriction = Math.max(0, Math.min(1, Number.isFinite(friction) ? friction : 0.92));
  const bounce = cfg ? Math.max(0, Math.min(1, numProp(cfg, ["bounce", "talbog"], 0))) : 0;
  const minX = cfg ? optNumProp(cfg, ["min_x"]) : null;
  const maxX = cfg ? optNumProp(cfg, ["max_x"]) : null;
  const minY = cfg ? optNumProp(cfg, ["min_y"]) : null;

  let x = numProp(body, ["x"], 0);
  const prevY = numProp(body, ["y"], 0);
  let y = prevY;
  const damp = Math.pow(safeFriction, safeDt * 60);
  let vx = numProp(body, ["vx"], 0) * damp;
  let vy = numProp(body, ["vy"], 0) + safeGravity * safeDt;
  const w = numProp(body, ["w", "width", "lapad"], 32);
  const h = numProp(body, ["h", "height", "taas"], 32);

  x += vx * safeDt;
  y += vy * safeDt;

  if (minX !== null && x < minX) {
    x = minX;
    vx = bounce > 0 ? Math.abs(vx) * bounce : 0;
  }
  if (maxX !== null && x + w > maxX) {
    x = maxX - w;
    vx = bounce > 0 ? -Math.abs(vx) * bounce : 0;
  }
  if (minY !== null && y < minY) {
    y = minY;
    vy = bounce > 0 ? Math.abs(vy) * bounce : 0;
  }

  let grounded = false;
  const rawPlatforms = cfg && Array.isArray(cfg.platforms ?? cfg.mga_platform)
    ? ((cfg.platforms ?? cfg.mga_platform) as DiwaValue[])
    : null;

  if (rawPlatforms && vy >= 0) {
    for (const item of rawPlatforms) {
      if (!isPlainDictValue(item)) continue;
      const px = numProp(item, ["x"], 0);
      const py = numProp(item, ["y"], 0);
      const pw = numProp(item, ["w", "width", "lapad"], 0);
      if (pw <= 0) continue;
      if (x + w > px && x < px + pw && prevY + h <= py + 6 && y + h >= py) {
        y = py - h;
        if (bounce > 0 && Math.abs(vy) > 40) {
          vy = -vy * bounce;
        } else {
          vy = 0;
          grounded = true;
        }
        break;
      }
    }
  }

  if (maxY !== null && Number.isFinite(maxY) && y + h >= maxY) {
    y = maxY - h;
    if (bounce > 0 && Math.abs(vy) > 40) {
      vy = -vy * bounce;
    } else {
      vy = 0;
      grounded = true;
    }
  }

  return {
    ...body,
    x,
    y,
    vx,
    vy,
    w,
    h,
    grounded,
  };
}

export function collideDiwaRect(args: DiwaValue[]): boolean {
  if (args.length >= 2 && isPlainDictValue(args[0]) && isPlainDictValue(args[1])) {
    const a = args[0];
    const b = args[1];
    const ax = numProp(a, ["x"], 0);
    const ay = numProp(a, ["y"], 0);
    const aw = numProp(a, ["w", "width", "lapad"], 0);
    const ah = numProp(a, ["h", "height", "taas"], 0);
    const bx = numProp(b, ["x"], 0);
    const by = numProp(b, ["y"], 0);
    const bw = numProp(b, ["w", "width", "lapad"], 0);
    const bh = numProp(b, ["h", "height", "taas"], 0);
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const x1 = n(0, 0);
  const y1 = n(1, 0);
  const w1 = n(2, 0);
  const h1 = n(3, 0);
  const x2 = n(4, 0);
  const y2 = n(5, 0);
  const w2 = n(6, 0);
  const h2 = n(7, 0);
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

export function collideDiwaCircle(args: DiwaValue[]): boolean {
  if (args.length >= 2 && isPlainDictValue(args[0]) && isPlainDictValue(args[1])) {
    const a = args[0];
    const b = args[1];
    const dx = numProp(a, ["x"], 0) - numProp(b, ["x"], 0);
    const dy = numProp(a, ["y"], 0) - numProp(b, ["y"], 0);
    const r1 = numProp(a, ["r", "radius"], 0);
    const r2 = numProp(b, ["r", "radius"], 0);
    return dx * dx + dy * dy <= (r1 + r2) * (r1 + r2);
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const dx = n(0, 0) - n(3, 0);
  const dy = n(1, 0) - n(4, 0);
  const r1 = n(2, 0);
  const r2 = n(5, 0);
  return dx * dx + dy * dy <= (r1 + r2) * (r1 + r2);
}

export function distanceDiwa(args: DiwaValue[]): number {
  if (args.length >= 2 && isPlainDictValue(args[0]) && isPlainDictValue(args[1])) {
    const dx = numProp(args[1], ["x"], 0) - numProp(args[0], ["x"], 0);
    const dy = numProp(args[1], ["y"], 0) - numProp(args[0], ["y"], 0);
    return Math.hypot(dx, dy);
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const dx = n(2, 0) - n(0, 0);
  const dy = n(3, 0) - n(1, 0);
  return Math.hypot(dx, dy);
}

export function parseDiwaSpriteDrawOp(
  args: DiwaValue[]
): Extract<CanvasDrawOp, { kind: "sprite" }> {
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const s = (idx: number, def = "") => (args[idx] === undefined ? def : String(args[idx]));
  const rawSrc = s(0, "★");
  const src = sanitizeDiwaSpriteSrc(rawSrc) || "★";
  const x = n(1, 0);
  const y = n(2, 0);
  const w = Math.max(4, n(3, 32));
  const h = Math.max(4, n(4, 32));
  let rotation = 0;
  let flipX = false;
  let tint: string | undefined;
  let alpha: number | undefined;
  let sx: number | undefined;
  let sy: number | undefined;
  let sw: number | undefined;
  let sh: number | undefined;
  let frame: number | undefined;
  let cols: number | undefined;
  let rows: number | undefined;

  const readSpriteOpts = (opts: { [key: string]: DiwaValue }) => {
    if (opts.rotation !== undefined || opts.ikot !== undefined) {
      rotation = Number(opts.rotation ?? opts.ikot ?? 0) || 0;
    }
    if (opts.flipX !== undefined || opts.flip_x !== undefined || opts.baligtad !== undefined) {
      flipX = Boolean(opts.flipX ?? opts.flip_x ?? opts.baligtad);
    }
    const rawTint = opts.tint ?? opts.kulay;
    if (typeof rawTint === "string" && rawTint.trim()) {
      tint = normalizeColorString(rawTint, "");
    }
    if (opts.alpha !== undefined && opts.alpha !== null) {
      const a = Number(opts.alpha);
      if (Number.isFinite(a)) alpha = Math.max(0, Math.min(1, a));
    }
    if (opts.sx !== undefined && Number.isFinite(Number(opts.sx))) sx = Number(opts.sx);
    if (opts.sy !== undefined && Number.isFinite(Number(opts.sy))) sy = Number(opts.sy);
    if (opts.sw !== undefined && Number.isFinite(Number(opts.sw))) sw = Math.max(1, Number(opts.sw));
    if (opts.sh !== undefined && Number.isFinite(Number(opts.sh))) sh = Math.max(1, Number(opts.sh));
    if (opts.frame !== undefined && Number.isFinite(Number(opts.frame))) frame = Math.max(0, Math.floor(Number(opts.frame)));
    if (opts.cols !== undefined && Number.isFinite(Number(opts.cols))) cols = Math.max(1, Math.floor(Number(opts.cols)));
    if (opts.rows !== undefined && Number.isFinite(Number(opts.rows))) rows = Math.max(1, Math.floor(Number(opts.rows)));
  };

  if (args.length >= 6 && isPlainDictValue(args[5])) {
    readSpriteOpts(args[5]);
  } else {
    rotation = n(5, 0);
    flipX = Boolean(args[6]);
    if (args.length >= 8 && isPlainDictValue(args[7])) {
      readSpriteOpts(args[7]);
    } else {
      tint = args.length >= 8 && s(7, "") ? normalizeColorString(s(7, ""), "") : undefined;
      if (args.length >= 9 && isPlainDictValue(args[8])) {
        readSpriteOpts(args[8]);
      } else {
        if (args.length >= 9 && args[8] !== null && args[8] !== undefined) {
          alpha = Math.max(0, Math.min(1, n(8, 1)));
        }
        if (args.length >= 10 && args[9] !== null && args[9] !== undefined) {
          frame = Math.max(0, Math.floor(n(9, 0)));
        }
        if (args.length >= 11 && args[10] !== null && args[10] !== undefined) {
          cols = Math.max(1, Math.floor(n(10, 1)));
        }
        if (args.length >= 12 && args[11] !== null && args[11] !== undefined) {
          rows = Math.max(1, Math.floor(n(11, 1)));
        }
      }
    }
  }

  return {
    kind: "sprite",
    src,
    x,
    y,
    w,
    h,
    rotation,
    flipX,
    ...(tint ? { tint } : {}),
    ...(alpha !== undefined ? { alpha } : {}),
    ...(sx !== undefined ? { sx } : {}),
    ...(sy !== undefined ? { sy } : {}),
    ...(sw !== undefined ? { sw } : {}),
    ...(sh !== undefined ? { sh } : {}),
    ...(frame !== undefined ? { frame } : {}),
    ...(cols !== undefined ? { cols } : {}),
    ...(rows !== undefined ? { rows } : {}),
  };
}


