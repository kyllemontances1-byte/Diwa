import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { compileDiwa } from "../src/compiler/index.ts";
import { compileDiwaFileToTarget } from "../src/compiler/exporters.ts";

const CHROMIUM_PATH =
  "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell";

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 4173;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function waitForServer(url, serverProc, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (serverProc.exitCode !== null) {
      throw new Error(`Preview server exited early with code ${serverProc.exitCode}`);
    }
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server at ${url} did not become ready in ${timeoutMs}ms`);
}

async function runE2ESuite() {
  const PORT = await getFreePort();
  const BASE_URL = `http://127.0.0.1:${PORT}`;
  console.log("Starting Vite preview server on port", PORT, "...");
  const viteBin = path.resolve("node_modules/vite/bin/vite.js");
  const server = spawn(
    process.execPath,
    [viteBin, "preview", "--port", String(PORT), "--strictPort", "--bypass-lock"],
    { stdio: "inherit" }
  );

  const cleanup = () => {
    if (server.killed || server.exitCode !== null) return;
    try {
      server.kill("SIGTERM");
    } catch {
      // ignore
    }
    setTimeout(() => {
      if (server.exitCode === null) {
        try {
          server.kill("SIGKILL");
        } catch {
          // ignore
        }
      }
    }, 300).unref();
  };

  process.on("exit", cleanup);
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  try {
    await waitForServer(BASE_URL, server);
    console.log("Server ready at", BASE_URL);

    console.log("Launching headless Chromium from:", CHROMIUM_PATH);
    const browser = await chromium.launch({
      executablePath: CHROMIUM_PATH,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });

    const pageErrors = [];
    const consoleErrors = [];

    const attachErrorTrackers = (p) => {
      p.on("pageerror", (err) => {
        pageErrors.push(err.message);
        console.error("PAGE ERROR:", err.message);
      });
      p.on("console", (msg) => {
        if (msg.text().includes("[DIWA_SHARE]")) {
          console.log("BROWSER LOG:", msg.text());
        }
        if (msg.type() === "error") {
          consoleErrors.push(msg.text());
          console.error("CONSOLE ERROR:", msg.text());
        }
      });
    };

    // -------------------------------------------------------------------------
    // Scenario 1: Live IDE loads, canvas renders, 30fps animation runs, and pointer clicks register
    // -------------------------------------------------------------------------
    console.log("Test 1: Live IDE loads, canvas renders, and 30fps loop handles clicks...");
    const page = await context.newPage();
    attachErrorTrackers(page);

    await page.goto(BASE_URL, { waitUntil: "networkidle" });

    // Select the Canvas 2D Pisika example from the workspace selector
    const projectSelect = page.locator('[data-testid="workspace-project-select"]:visible').first();
    await projectSelect.waitFor({ state: "visible", timeout: 10000 });
    await projectSelect.selectOption("canvas-laro-pisika");
    await page.waitForTimeout(300);

    // Click the Run button to start the 30fps canvas loop
    const runBtn = page.locator('[data-testid="run-script-btn"]').first();
    await runBtn.waitFor({ state: "visible", timeout: 5000 });
    await runBtn.click();

    await page.waitForSelector('[data-testid="diwa-canvas"]', { timeout: 10000 });
    const canvas = page.locator('[data-testid="diwa-canvas"]');
    assert.ok(await canvas.isVisible(), "Canvas should be visible");

    const statusEl = page.locator('[data-testid="stage-status"]');
    assert.ok(await statusEl.isVisible(), "Stage status badge should be visible");

    // Click canvas targets during 30fps animation
    const canvasBox = await canvas.boundingBox();
    assert.ok(canvasBox, "Canvas bounding box must exist");

    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await page.mouse.down();
    await page.mouse.up();

    // Verify telemetry HUD updates
    const telemetry = page.locator('[data-testid="stage-telemetry"]');
    await page.waitForTimeout(100);
    const telemetryText = await telemetry.innerText();
    assert.ok(telemetryText.includes("X"), `Telemetry HUD should display coordinates: ${telemetryText}`);

    // Pause and resume animation loop
    const pauseBtn = page.locator('[data-testid="stage-pause-btn"]');
    if (await pauseBtn.isVisible()) {
      await pauseBtn.click();
      await page.waitForTimeout(100);
      await pauseBtn.click();
    }

    // -------------------------------------------------------------------------
    // Scenario 2: Project persistence across page reloads
    // -------------------------------------------------------------------------
    console.log("Test 2: Project creation, code edit, and localStorage persistence across reload...");
    await page.evaluate(() => {
      localStorage.setItem(
        "diwa_studio_projects_v1",
        JSON.stringify([
          {
            id: "proj-e2e-persistent",
            name: "E2E Persistent Game",
            dialect: "Tagalog",
            code: 'baryabol score = 42\nipakita "Score:{score}"',
            files: [
              {
                id: "f-1",
                name: "main.diwa",
                code: 'baryabol score = 42\nipakita "Score:{score}"',
                updatedAt: Date.now(),
              },
            ],
            entryFileId: "f-1",
            activeFileId: "f-1",
            updatedAt: Date.now(),
          },
        ])
      );
      localStorage.setItem("diwa_studio_active_project_v1", "proj-e2e-persistent");
    });

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="workspace-project-select"]:visible', { timeout: 10000 });
    const selectedVal = await page.locator('[data-testid="workspace-project-select"]:visible').first().inputValue();
    assert.equal(selectedVal, "proj:proj-e2e-persistent", "Active project should persist across reload");

    // -------------------------------------------------------------------------
    // Scenario 3: Gutter breakpoints, Step debug, and Watch expressions
    // -------------------------------------------------------------------------
    console.log("Test 3: Editor gutter breakpoints, Step execution, and Watch expressions...");
    const gutterBtn = page.locator('[data-testid="gutter-line-1"]');
    await gutterBtn.waitFor({ state: "visible", timeout: 5000 });
    await gutterBtn.click();
    assert.equal(await gutterBtn.getAttribute("data-breakpoint"), "true", "Line 1 should have breakpoint set");

    // Click Step button
    const stepBtn = page.locator('[data-testid="step-btn"]').first();
    await stepBtn.waitFor({ state: "visible", timeout: 5000 });
    await stepBtn.click();
    await page.waitForTimeout(200);

    const stepStatus = page.locator('[data-testid="step-status"]');
    if (await stepStatus.isVisible()) {
      const stepText = await stepStatus.innerText();
      assert.ok(stepText.includes("1"), `Step status should indicate line 1: ${stepText}`);
    }

    // Check watch expression evaluation
    const watchInput = page.locator('input[placeholder*="watch"], input[placeholder*="Suriin"]').first();
    if (await watchInput.isVisible()) {
      await watchInput.fill("score");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(100);
      const watchText = await page.locator("body").innerText();
      assert.ok(watchText.includes("score"), "Watch expression list should contain 'score'");
    }

    // -------------------------------------------------------------------------
    // Scenario 4: Guided Quests Modal (9 progressive lessons)
    // -------------------------------------------------------------------------
    console.log("Test 4: Guided Quests modal with 9 challenges...");
    const questsBtn = page.locator('[data-testid="open-quests-btn"]');
    await questsBtn.click();
    await page.waitForSelector('[data-testid="quest-card-quest-variables"]', { timeout: 5000 });

    const questCardCount = await page.locator('[data-testid^="quest-card-"]').count();
    assert.equal(questCardCount, 9, "Should render 9 quest cards in modal");

    // Load starter into workspace from modal
    const loadStarterBtn = page.locator('[data-testid="load-starter-quest-fp-tests"]');
    await loadStarterBtn.scrollIntoViewIfNeeded();
    await loadStarterBtn.click();
    await page.waitForTimeout(300);

    // -------------------------------------------------------------------------
    // Scenario 5: Built-in `subok` Test Runner UI
    // -------------------------------------------------------------------------
    console.log("Test 5: Built-in subok unit test runner...");
    const runTestsBtn = page.locator('[data-testid="run-tests-btn"]');
    await runTestsBtn.waitFor({ state: "visible", timeout: 5000 });
    await runTestsBtn.click();
    await page.waitForTimeout(300);

    const testSummary = page.locator('[data-testid="test-summary-badge"]');
    await testSummary.waitFor({ state: "visible", timeout: 5000 });
    const summaryText = await testSummary.innerText();
    assert.ok(summaryText.includes("/"), `Test summary badge should report results: ${summaryText}`);

    // -------------------------------------------------------------------------
    // Scenario 6: Share Link Generation and URL Hash Deserialization
    // -------------------------------------------------------------------------
    console.log("Test 6: Share Link creation and opening #diwa= URL in a fresh page...");
    const shareBtn = page.locator('[data-testid="share-link-btn"]');
    await shareBtn.click();
    await page.waitForFunction(() => window.location.hash.includes("diwa="), { timeout: 5000 });

    const currentUrl = page.url();
    assert.ok(currentUrl.includes("#diwa="), `URL should include #diwa= hash: ${currentUrl}`);

    const freshPage = await context.newPage();
    attachErrorTrackers(freshPage);
    await freshPage.goto(currentUrl, { waitUntil: "networkidle" });
    await freshPage.waitForSelector('[data-testid="workspace-project-select"]:visible', { timeout: 10000 });
    const freshSelectVal = await freshPage.locator('[data-testid="workspace-project-select"]:visible').first().inputValue();
    assert.ok(freshSelectVal.startsWith("proj:"), "Materialized shared project should be active");
    await freshPage.close();

    // -------------------------------------------------------------------------
    // Scenario 7: Standalone Exported Website `.html` Interactive Execution
    // -------------------------------------------------------------------------
    console.log("Test 7: Standalone exported Website HTML execution and button callback...");
    const webSource = `eksena Website
baryabol numero count = 0

gawa on_click
    count += 1
    baguhin_teksto "cnt", "Count: {count}"

pamagat "Standalone Web Test"
etiketa "cnt", "Count: 0"
pindutan "Tap Here", on_click
`;
    const artifact = compileDiwaFileToTarget("index.diwa", webSource, "web", {
      webMode: "website",
      entryFilename: "index.diwa",
    });
    assert.ok(artifact.success, `Exported HTML generation failed: ${artifact.errors.map((e) => e.message).join("; ")}`);
    assert.ok(typeof artifact.content === "string", "Artifact content must be string HTML");

    const htmlPage = await context.newPage();
    attachErrorTrackers(htmlPage);
    await htmlPage.setContent(artifact.content);

    // Verify title and label
    const webTitle = htmlPage.locator("h1");
    assert.equal(await webTitle.innerText(), "Standalone Web Test");

    const cntLabel = htmlPage.locator('[data-diwa-id="cnt"], p, .line').first();
    assert.ok((await cntLabel.innerText()).includes("Count: 0"));

    // Click interactive button and verify DOM label updates
    const tapBtn = htmlPage.locator("button", { hasText: "Tap Here" });
    await tapBtn.click();
    await htmlPage.waitForTimeout(100);

    const updatedText = await htmlPage.locator("body").innerText();
    assert.ok(updatedText.includes("Count: 1"), `Button callback should update DOM to Count: 1. Got: ${updatedText}`);
    await htmlPage.close();

    // -------------------------------------------------------------------------
    // Scenario 8: 100% Offline Guro Mode Drawer (Ask Guro, Explain Code, Mini-Lessons)
    // -------------------------------------------------------------------------
    console.log("Test 8: Offline Guro Mode drawer (Ask, Explain Code, Mini-Lessons)...");
    const guroBtn = page.locator('[data-testid="toggle-guro-btn"]');
    await guroBtn.waitFor({ state: "visible", timeout: 5000 });
    await guroBtn.click();

    await page.waitForSelector('[data-testid="guro-panel"]', { timeout: 5000 });
    await page.fill('[data-testid="guro-ask-input"]', "paano gumawa ng loop");
    await page.click('[data-testid="guro-ask-submit"]');
    const answerText = await page.locator('[data-testid="guro-answer-card"]').innerText();
    assert.ok(
      answerText.includes("para_sa") || answerText.includes("habang"),
      `Guro answer should explain loops offline: ${answerText}`
    );

    // Switch to Mini-Lessons, load example into editor, and check it
    await page.click('[data-testid="guro-tab-lessons"]');
    await page.click('[data-testid="guro-lesson-load"]');
    await page.waitForTimeout(200);
    await page.click('[data-testid="guro-lesson-check"]');
    await page.waitForSelector('[data-testid="guro-lesson-feedback"]', { timeout: 5000 });

    // Switch to Explain Code and verify walkthrough rows appear
    await page.click('[data-testid="guro-tab-explain"]');
    await page.waitForSelector('[data-testid="guro-explain-view"]', { timeout: 5000 });
    const walkthroughCount = await page.locator('[data-testid="guro-walkthrough-item"]').count();
    assert.ok(walkthroughCount >= 1, "Explain Code should show AST walkthrough lines");

    await page.click('[data-testid="close-guro-btn"]');
    await page.waitForTimeout(100);

    // -------------------------------------------------------------------------
    // Scenario 9: Settings Modal Version 1.0.0 Footer (Bottom & Centered)
    // -------------------------------------------------------------------------
    console.log("Test 9: Settings modal shows Version 1.0.0 centered at the very bottom...");
    await page.locator('header button:has-text("Settings")').first().click();
    const dialog = page.locator('[role="dialog"]');
    await dialog.waitFor({ state: "visible", timeout: 5000 });
    const footer = dialog.locator('[data-testid="settings-version-footer"]');
    await footer.waitFor({ state: "visible", timeout: 5000 });
    const footerText = (await footer.innerText()).trim();
    assert.ok(footerText.includes("Version 1.0.0"), `Settings footer should show Version 1.0.0, got: ${footerText}`);
    const dialogBox = await dialog.locator("> div").boundingBox();
    const footerBox = await footer.boundingBox();
    const spanBox = await footer.locator("span").boundingBox();
    assert.ok(dialogBox && footerBox && spanBox, "Expected bounding boxes for Settings dialog and version footer");
    assert.ok(
      Math.abs((dialogBox.y + dialogBox.height) - (footerBox.y + footerBox.height)) <= 2,
      "Version footer should sit at the very bottom of the Settings modal"
    );
    const dialogCenterX = dialogBox.x + dialogBox.width / 2;
    const spanCenterX = spanBox.x + spanBox.width / 2;
    assert.ok(
      Math.abs(dialogCenterX - spanCenterX) <= 2,
      `Version text should be horizontally centered (dialog=${dialogCenterX}, span=${spanCenterX})`
    );
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden", timeout: 5000 });

    // -------------------------------------------------------------------------
    // Final Error Assertion: Zero console errors or page exceptions
    // -------------------------------------------------------------------------
    await page.close();
    await browser.close();

    console.log("\nSummary of E2E verification:");
    console.log(`- Page errors caught: ${pageErrors.length}`);
    console.log(`- Console errors caught: ${consoleErrors.length}`);

    assert.equal(pageErrors.length, 0, `Expected 0 page errors, found: ${pageErrors.join("; ")}`);
    assert.equal(consoleErrors.length, 0, `Expected 0 console errors, found: ${consoleErrors.join("; ")}`);

    console.log("✅ ALL 9 HEADLESS PLAYWRIGHT E2E SCENARIOS PASSED WITH ZERO CONSOLE ERRORS!");
  } finally {
    cleanup();
    if (server.exitCode === null) {
      await new Promise((resolve) => {
        server.once("close", resolve);
        setTimeout(resolve, 600).unref();
      });
    }
  }
}

runE2ESuite()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ E2E SUITE FAILED:", err);
    process.exit(1);
  });
