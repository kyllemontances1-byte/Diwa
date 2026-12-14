# Diwa

**Diwa** is a polyglot programming language and browser-based compiler IDE that lets you write clean, indentation-based code in natural human languages—including **Tagalog, Cebuano, English, Español, 日本語, Français, Deutsch, and Bahasa**—and compile it to WebAssembly, machine code, or standalone interactive web apps.

## Features

- **Polyglot Syntax & Dialect Macros**: Write—or mix—keywords and built-in commands across 8 languages, or define custom regional words with `salita` / `alias`.
- **Full Compiler Pipeline**: Lexer, parser, type-checker, SSA IR, LLVM IR, custom VM, and real code generation for **WebAssembly (WASI)**, **x86-64**, and **ARM64**.
- **Interactive 2D Stage & Audio**: Build 2D games, physics simulations, sprites, interactive UI buttons, charts, and retro chiptune audio right in the workspace.
- **Smart Code Editor & Debugger**: 4-space auto-indentation, autocomplete, line breakpoints, step-by-step execution, variable watch expressions, and multi-file imports (`gamitin`).
- **Built-in Learning Tools**: Guided coding quests, `subok` unit test runner, searchable Command Libraries, and an offline **Guro** tutor.
- **Cross-Platform Export**: Export projects to standalone HTML websites/consoles, C source (`diwa_rt.h`), or runnable `.wasm` binaries.

## Quick Example (Tagalog)

```diwa
baryabol teksto pangalan = "Diwa"
ipakita "Kumusta, {pangalan}!"

gumawa_canvas 320, 180, "#0f172a"
iguhit_kahon 24, 40, 64, 40, "#38bdf8", tama
iguhit_teksto "Diwa 2D!", 24, 150, "#f8fafc", 16
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run unit tests and end-to-end tests
npm test
npm run test:e2e
```

## License

Released under the [MIT License](LICENSE).
