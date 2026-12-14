import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface DocRow {
  tagalog: string;
  english: string;
  spanish: string;
  japanese: string;
  purpose: string;
  snippet: string;
}

const KEYWORD_ROWS: DocRow[] = [
  {
    tagalog: "x = 10  (o baryabol x = 10)",
    english: "x = 10  (or let x = 10)",
    spanish: "x = 10  (o variable x = 10)",
    japanese: "x = 10  (or hensu x = 10)",
    purpose: "Assigns or declares a variable without semicolons.",
    snippet: "gold = 3",
  },
  {
    tagalog: "baryabol numero x = 10 / teksto / totoo_ba / listahan / talaan",
    english: "let number x = 10 / string / bool / list / dict",
    spanish: "variable numero x = 10",
    japanese: "hensu num x = 10",
    purpose:
      "Optional static type hints checked by the compiler before lowering to bytecode.",
    snippet:
      'baryabol numero gold = 10\nbaryabol teksto pangalan = "Diwa"\nbaryabol totoo_ba handa = tama\nbaryabol listahan gamit = ["espada", "kalasag"]\nipakita "{pangalan}: {gold} ({handa})"',
  },
  {
    tagalog: "habang gold > 0 / hinto / hinto_lahat / tuloy",
    english: "while gold > 0 / break / break_all / continue",
    spanish: "mientras gold > 0 / romper / romper_todo / continuar",
    japanese: "aida gold > 0 / yamete / subete_yamete / tsuzukeru",
    purpose:
      "Python-style indented while loop with break (hinto), break_all (hinto_lahat), and continue (tuloy).",
    snippet:
      "baryabol gold = 5\nhabang gold > 0\n    gold -= 1\n    kung gold == 3\n        tuloy\n    kung gold == 1\n        hinto\n    ipakita gold",
  },
  {
    tagalog: "kung / kapag ... / kung hindi kung / kung hindi",
    english: "if ... / or else if / or else",
    spanish: "si ... / sino",
    japanese: "moshi ... / soreigai",
    purpose: "Conditional branching using clean 4-space indentation.",
    snippet:
      'baryabol numero puntos = 120\nkung puntos > 100\n    ipakita "Mataas!"\nkung hindi\n    ipakita "Subukan muli"',
  },
  {
    tagalog: "piliin x / kaso 1, 2 / iba_pa",
    english: "match x / case 1, 2 / default",
    spanish: "elegir x / caso 1, 2 / defecto",
    japanese: "erabu x / baai 1, 2 / sonota",
    purpose: "Clean menu & value matching with comma-separated patterns and no fallthrough.",
    snippet:
      'baryabol sagot = "1"\npiliin sagot\n    kaso "1"\n        ipakita "Laban!"\n    kaso "2", "3"\n        ipakita "Tindahan"\n    iba_pa\n        ipakita "Iba"',
  },
  {
    tagalog: "subukan / saluhin err",
    english: "try / catch err",
    spanish: "intentar / capturar err",
    japanese: "tamesu / toraeru err",
    purpose: "Catches runtime errors (like invalid number conversion or division by zero) safely.",
    snippet:
      'subukan\n    baryabol n = gawing_numero "abc"\n    ipakita n\nsaluhin err\n    ipakita "Ligtas na nasalo: {err}"',
  },
  {
    tagalog: "ihagis \"mensahe\" / patunayan cond",
    english: "throw \"msg\" / assert cond",
    spanish: "lanzar \"msg\" / afirmar cond",
    japanese: "nageru \"msg\" / kakunin cond",
    purpose: "Throws custom catchable errors and verifies runtime invariants cleanly.",
    snippet:
      'subukan\n    baryabol x = 0\n    patunayan x > 0, "Dapat higit sa zero"\nsaluhin err\n    ipakita "Nasalo: {err}"',
  },
  {
    tagalog: "ulitin 5",
    english: "repeat 5",
    spanish: "repetir 5",
    japanese: "kuri 5",
    purpose: "Counted loop without parentheses or braces.",
    snippet: 'ulitin 5\n    ipakita "Hakbang"',
  },
  {
    tagalog: "para_sa k sa kalaban",
    english: "for k in enemies",
    spanish: "cada k en enemigos",
    japanese: "pour k dans liste",
    purpose: "Iterates through every item in a list or key in a dictionary.",
    snippet:
      'baryabol kalaban = ["goblin", "slime", "dragon"]\nipakita kalaban[0]\npara_sa k sa kalaban:\n    ipakita k',
  },
  {
    tagalog: "baryabol talaan player / gumawa_talaan",
    english: "let dict player / make_dict",
    spanish: "variable mapa / crear_mapa",
    japanese: "hensu dict / jisho_tsukuru",
    purpose:
      "Empty dictionaries (with or without '='), plus dotted (player.hp) or space-separated (player hp) property get & set.",
    snippet:
      "baryabol talaan player = gumawa_talaan\nplayer hp = 100\nplayer gold = 50\nipakita player hp\nipakita player gold",
  },
  {
    tagalog: "gawa pangalan arg / tawag pangalan arg / ibalik val",
    english: "def / fn name arg / call name arg / return val",
    spanish: "funcion nombre arg / llamar nombre arg / retornar val",
    japanese: "kansu name arg / yobu name arg / modosu val",
    purpose: "Declares and calls reusable functions without parentheses, colons, or braces.",
    snippet: "gawa dice\n    baryabol d = buong_tsamba 1 6\n    ibalik d\n\nbaryabol result = tawag dice\nipakita \"Dice {result}\"",
  },
  {
    tagalog: "salita sabihin = ipakita",
    english: "alias say = print",
    spanish: "alias decir = mostrar",
    japanese: "alias iu = hyouji",
    purpose:
      "Defines a custom regional or personal keyword alias dynamically in the lexer (also supports sao / pulong).",
    snippet:
      "salita sabihin = ipakita\nsalita bayat = habang\n\ngold = 3\nbayat gold > 0\n    sabihin gold\n    gold -= 1",
  },
  {
    tagalog: '"Kumusta {pangalan}!" / """..."""',
    english: '"Hello {name}!" / """..."""',
    spanish: '"Hola {nombre}!" / """..."""',
    japanese: '"ようこそ {namae}!" / """..."""',
    purpose: "Interpolates expressions inside { ... } and supports multi-line strings.",
    snippet: 'pangalan = "Diwa"\nipakita """Kumusta {pangalan}!\n2 + 3 = {2 + 3}"""',
  },
  {
    tagalog: "para_sa i mula 1 hanggang 10 hakbang 2",
    english: "for i from 1 to 10 step 2",
    spanish: "cada i desde 1 hasta 10 paso 2",
    japanese: "for i kara 1 made 10 kizami 2",
    purpose: "Numeric range loop with optional step (positive or negative).",
    snippet: "para_sa i mula 1 hanggang 5\n    ipakita i",
  },
  {
    tagalog: "anyo Bayani / bagong Bayani",
    english: "struct Hero / new Hero",
    spanish: "estructura Heroe / nuevo Heroe",
    japanese: "kouzou Hero / atarashii Hero",
    purpose: "Object blueprint with default fields and positional construction.",
    snippet: 'anyo Bayani\n    pangalan = "Diwa"\n    hp = 100\n\nbaryabol b = bagong Bayani "Juan", 120\nipakita "{b.pangalan}: {b.hp}"',
  },
  {
    tagalog: 'gamitin "tulong.diwa"  /  wala',
    english: 'import "helper.diwa"  /  null',
    spanish: 'importar "ayuda.diwa"  /  nulo',
    japanese: 'yomu "helper.diwa"  /  mu',
    purpose: "Offline multi-file imports from workspace projects and null values.",
    snippet: 'baryabol hawak = wala\nipakita uri_ng hawak',
  },
];

const BUILTIN_APIS = [
  {
    group: "Console Input & Output",
    items: [
      {
        sig: "ipakita / sabihin / print / mostrar / hyouji / tampilkan",
        desc: "Prints values, interpolated strings, lists, or dictionaries to the Console Terminal.",
      },
      {
        sig: "magtanong / input / preguntar / kiku / tanya",
        desc: "Pauses execution and prompts the user for interactive Console input.",
      },
      {
        sig: "gawing_numero / to_number / a_numero / suuchi / ke_angka",
        desc: "Converts text or booleans into numbers; gawing_teksto converts to text and uri_ng / type_of inspects runtime type.",
      },
      {
        sig: "kulay / print_color, linisin / clear, maghintay / wait, tunog / play_sound, kunin_pindot / get_key",
        desc: "Colored console output, screen clearing, async ms delay, offline retro Web Audio presets/Hz, and instant single-key input.",
      },
    ],
  },
  {
    group: "Lists, Strings & Dictionaries",
    items: [
      {
        sig: "gumawa_talaan / make_dict / crear_mapa / jisho_tsukuru / buat_kamus",
        desc: "Creates an empty dictionary (talaan) ready for dotted or space-separated property assignment.",
      },
      {
        sig: "bilang / haba / len / longitud / nagasa / panjang",
        desc: "Returns the length of a list, string, or number of keys in a dictionary.",
      },
      {
        sig: "idagdag / push, alisin / pop, alisin_sa / remove_at, pumili_isa / pick_random, burahin_susi / delete_key",
        desc: "Mutates lists or dictionaries, picks random items, and safely removes elements or keys.",
      },
      {
        sig: "laman / contains / contiene / fukumu / memuat",
        desc: "Checks whether a list, string, or dictionary key contains the given item.",
      },
      {
        sig: "hati / split, dugtong / join, hiwain / slice, ulit_teksto / repeat_text, bar / progress_bar",
        desc: "Splits, joins, slices strings or lists, repeats text, and builds progress bars like [████░░].",
      },
      {
        sig: "hanapin / index_of, nagsisimula_sa / starts_with, nagtatapos_sa / ends_with, saklaw / range",
        desc: "Finds element/substring indexes (-1 if absent), checks string prefixes/suffixes, and builds numeric range lists.",
      },
      {
        sig: "isave / iload / may_save / burahin_save, ilabas_save / ipasok_save, gawing_json / basahin_json",
        desc: "Offline save slots in browser storage, portable .diwasave.json export/import, and JSON serialization.",
      },
      {
        sig: "mga_susi / keys / llaves / kagi / kunci",
        desc: "Returns a list of all property keys in a dictionary.",
      },
    ],
  },
  {
    group: "Math & Random Utilities",
    items: [
      {
        sig: "seno / sin / seigen, koseno / cos / yogen, tan, ** / lakas / pow, log, ugat / sqrt, positibo / abs",
        desc: "Trigonometry (sin, cos, tan), exponentiation (** & pow), logarithms (natural or base-N), square root, and absolute value.",
      },
      {
        sig: "ibaba / floor, itaas / ceil / techo / kiriage, bilugin / round / redondear",
        desc: "Round down, round up, and round to nearest integer across languages.",
      },
      {
        sig: "pinakamababa / min / minimo / saishou / terkecil, pinakamataas / max / maximo / saidai / terbesar, ikulong / clamp",
        desc: "Minimum, maximum, and range-clamping helpers.",
      },
      {
        sig: "buong_tsamba / rand_int / aleatorio_entero / seisu_ransu / acak_bulat",
        desc: "Rolls an inclusive whole integer (plus random_numero / rand / aleatorio / ransu / acak for decimals).",
      },
      {
        sig: "oras_ngayon / oras / time_now, petsa_ngayon / petsa / date_now, oras_ms / timestamp_ms, simulan_timer / lumipas_ms",
        desc: "Local clock time, calendar date, epoch milliseconds, and stopwatch elapsed timing.",
      },
    ],
  },
  {
    group: "Network, Apps, Files & Security",
    items: [
      {
        sig: "listahan_wifi / list_wifi, konekta_wifi / connect_wifi",
        desc: "Scans local Wi-Fi networks, validates passwords, connects, checks status, or disconnects cleanly.",
      },
      {
        sig: "kumuha_online / fetch_online, i_unzip / unzip",
        desc: "Fetches virtual diwa:// endpoints or HTTPS data (saving optionally to VFS) and extracts Stored/Deflate ZIP archives safely.",
      },
      {
        sig: "buksan_web / open_web, idagdag_sa_menu / add_menu, tanggal_sa_menu / remove_menu",
        desc: "Validates and opens safe http(s) web links and builds interactive Console/Website navigation menus.",
      },
      {
        sig: "bersyon_check / version_check, kulay / linis, proteksyon / protect, app.diwa",
        desc: "Checks Diwa runtime version, styles/clears output, enables protected mode or hashes/masks/sanitizes/encrypts text, and packages portable app.diwa bundles.",
      },
    ],
  },
  {
    group: "Canvas 2D, Sprites & Animation",
    items: [
      {
        sig: "gumawa_canvas / canvas_create, linis_canvas / canvas_clear",
        desc: "Creates an interactive 2D stage canvas with custom dimensions and background color, and clears frames cleanly.",
      },
      {
        sig: "iguhit_kahon / draw_rect, iguhit_bilog / draw_circle, iguhit_linya / draw_line, iguhit_teksto / draw_text",
        desc: "Draws filled or stroked rectangles, circles, lines, and HUD text directly onto the 2D canvas.",
      },
      {
        sig: "iguhit_sprite / draw_sprite, buhayin / animate_loop, ihinto_animasyon / stop_animate",
        desc: "Renders rotated or flipped sprites and runs frame-timed gawa animation callbacks up to 60 FPS.",
      },
    ],
  },
  {
    group: "Physics, Pointer, Music & Stage",
    items: [
      {
        sig: "pisika_galaw / physics_step, banggaan_kahon / collide_rect, banggaan_bilog / collide_circle, hagod / lerp, layo / distance",
        desc: "Applies 2D gravity, friction, and floor grounding, tests rectangle/circle collisions, interpolates smoothly, and computes distances.",
      },
      {
        sig: "estado_mouse / pointer_state, pos_x / mouse_x, pos_y / mouse_y, nakapindot / is_pointer_down",
        desc: "Reads real-time pointer/touch coordinates and button press state over the interactive canvas.",
      },
      {
        sig: "musika / play_music, tigil_musika / stop_music, tsart / draw_chart, paalala / notify",
        desc: "Plays offline Web Audio background music presets or notes, renders SVG bar/line/pie charts, and displays toast reminders.",
      },
    ],
  },
];

interface LanguageDocsProps {
  onInsertSnippet: (snippet: string) => void;
  embedded?: boolean;
  appLanguage?: AppLanguage;
}

export function LanguageDocs({
  onInsertSnippet,
  embedded = false,
  appLanguage = "en",
}: LanguageDocsProps) {
  const copy = getAppCopy(appLanguage);
  return (
    <div
      className={
        embedded
          ? "space-y-8"
          : "flex-1 min-h-0 overflow-auto bg-[var(--bg-canvas)] px-6 py-8"
      }
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {!embedded && (
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Diwa Polyglot Language Reference
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-3xl leading-relaxed">
              Diwa uses clean, Python-like indentation with no braces, no required
              parentheses, and no semicolons. Write naturally in Tagalog, Cebuano,
              English, Español, 日本語, Français, Deutsch, or Bahasa—and compile
              directly into SSA IR, x86-64, ARM64, and WebAssembly.
            </p>
          </div>
        )}

        <div className="border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              {copy.spec.coreKeywordsTitle}
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-3 px-4 font-medium">Tagalog</th>
                  <th className="py-3 px-4 font-medium">English</th>
                  <th className="py-3 px-4 font-medium">Español</th>
                  <th className="py-3 px-4 font-medium">日本語</th>
                  <th className="py-3 px-4 font-medium">{copy.spec.behaviorCol}</th>
                  <th className="py-3 px-4 font-medium text-right">{copy.spec.actionCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {KEYWORD_ROWS.map((row) => (
                  <tr
                    key={row.tagalog}
                    className="hover:bg-[var(--bg-elevated)]/60"
                  >
                    <td className="py-3 px-4 font-mono text-[var(--accent-text)]">
                      {row.tagalog}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-primary)]">
                      {row.english}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">
                      {row.spanish}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">
                      {row.japanese}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-muted)]">
                      {row.purpose}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onInsertSnippet(row.snippet)}
                        className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        {copy.spec.insert}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {BUILTIN_APIS.map((group) => (
            <div
              key={group.group}
              className="border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {group.group}
              </h4>
              <div className="space-y-3 divide-y divide-[var(--border-subtle)]">
                {group.items.map((api) => (
                  <div key={api.sig} className="pt-3 first:pt-0">
                    <div className="font-mono text-xs text-[var(--accent-text)] break-words">
                      {api.sig}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                      {api.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
