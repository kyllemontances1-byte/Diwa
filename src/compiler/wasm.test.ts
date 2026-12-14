import test from "node:test";
import assert from "node:assert/strict";
import { compileDiwa } from "./index";
import { runWasmWasi } from "./wasmRunner";

async function runDiwaInWasm(source: string) {
  const compiled = compileDiwa(source);
  assert.equal(compiled.success, true, compiled.errors.map((e) => e.message).join("; "));
  const wasmBytes = compiled.targets.wasm32.wasmBytes;
  assert.ok(wasmBytes && wasmBytes.byteLength > 8);
  return runWasmWasi(wasmBytes);
}

test("WASM WASI executes lists, push, pop, indexing, and para_sa iteration", async () => {
  const res = await runDiwaInWasm(`
baryabol nums = [10, 20, 30]
idagdag nums, 40
baryabol last = pop(nums)
ipakita nums
ipakita last
ipakita bilang(nums)
ipakita nums[1]
nums[1] = 99
para_sa x sa nums
    ipakita x
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.stdout, "[10,20,30]\n40\n3\n20\n10\n99\n30\n");
});

test("WASM WASI executes dictionaries, keys, contains, and indexing", async () => {
  const res = await runDiwaInWasm(`
baryabol hero = {"name": "Juan", "hp": 100}
hero["level"] = 5
ipakita hero["name"]
ipakita hero["level"]
ipakita laman(hero, "hp")
ipakita laman(hero, "mana")
ipakita mga_susi(hero)
ipakita bilang(hero)
para_sa k sa hero
    ipakita k + "=" + hero[k]
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(
    res.stdout,
    'Juan\n5\ntrue\nfalse\n["name","hp","level"]\n3\nname=Juan\nhp=100\nlevel=5\n'
  );
});

test("WASM WASI executes range, math trig/log builtins, and recursion", async () => {
  const res = await runDiwaInWasm(`
gawa fact(n)
    kung n <= 1
        ibalik 1
    ibalik n * fact(n - 1)

baryabol r = range(1, 5)
ipakita r
ipakita fact(5)
ipakita round(sin(0))
ipakita round(cos(0))
ipakita round(tan(0))
ipakita round(log(1))
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.stdout, "[1,2,3,4]\n120\n0\n1\n0\n0\n");
});

test("WASM WASI executes make_list, make_dict, and list concatenation", async () => {
  const res = await runDiwaInWasm(`
baryabol a = make_list(1, 2)
baryabol b = [3, 4]
baryabol c = a + b
baryabol d = make_dict("x", 10, "y", 20)
ipakita c
ipakita d["x"] + d["y"]
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.stdout, "[1,2,3,4]\n30\n");
});

test("WASM WASI executes lexical closures and higher-order functions", async () => {
  const res = await runDiwaInWasm(`
gawa make_counter(start)
    baryabol count = start
    gawa inc(step)
        count = count + step
        ibalik count
    ibalik inc

gawa apply_twice(cb_fn, val)
    ibalik cb_fn(val) + cb_fn(val)

baryabol c1 = make_counter(10)
baryabol c2 = make_counter(100)
ipakita apply_twice(c1, 5)
ipakita c2(25)
ipakita c1(1)
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.stdout, "35\n125\n21\n");
});

test("WASM WASI formats positive, negative, and near-carry floats accurately", async () => {
  const res = await runDiwaInWasm(`
ipakita 3.14
ipakita -2.5
ipakita -0.25
ipakita 0.125
ipakita 7 / 2
ipakita 1.9999999
`);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.stdout, "3.14\n-2.5\n-0.25\n0.125\n3.5\n1.999999\n");
});


