import { test, expect, type BrowserContext, type Page } from "@playwright/test";

const BASE_URL = process.env.FUNQUIZ_E2E_BASE_URL ?? "http://127.0.0.1:3000";

async function healthReady(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/funquiz/health`);
    if (!res.ok) return false;
    const h = (await res.json()) as { ok?: boolean };
    return Boolean(h.ok);
  } catch {
    return false;
  }
}

async function fillNameAndCreatePlayTogether(page: Page, name: string) {
  await page.getByPlaceholder("Enter your name").fill(name);
  await page.getByRole("button", { name: "Game 2 — Play together" }).click();
  await page.getByRole("button", { name: "Intermediate", exact: true }).click();
  await page.getByRole("button", { name: "Geography", exact: true }).click();
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page.getByText("Waiting room")).toBeVisible({ timeout: 15_000 });
}

async function fillNameAndJoin(page: Page, name: string, code: string) {
  await page.getByPlaceholder("Enter your name").fill(name);
  await page.getByPlaceholder("ABC123").fill(code);
  await page.getByRole("button", { name: "Join room" }).click();
  await expect(page.getByText("Waiting room")).toBeVisible({ timeout: 15_000 });
}

test("two browsers see both players and host can start play together", async ({ browser }) => {
  test.setTimeout(90_000);
  test.skip(!(await healthReady()), "Supabase FunQuiz storage not configured (see /api/funquiz/health)");

  const hostContext: BrowserContext = await browser.newContext();
  const guestContext: BrowserContext = await browser.newContext();
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();

  try {
    await host.goto(`${BASE_URL}/funquiz`);
    await guest.goto(`${BASE_URL}/funquiz`);

    await fillNameAndCreatePlayTogether(host, "HostE2E");
    const codeText = await host.locator("span.font-mono.text-lg").first().textContent();
    assertRoomCode(codeText);
    const code = codeText!.trim();

    await fillNameAndJoin(guest, "GuestE2E", code);

    const hostLobbyList = host.locator("section ul");
    await expect(host.getByText("HostE2E (you)")).toBeVisible({ timeout: 15_000 });
    await expect(hostLobbyList.getByText("GuestE2E", { exact: true })).toBeVisible({
      timeout: 25_000,
    });
    await expect(guest.getByText("GuestE2E (you)")).toBeVisible({ timeout: 15_000 });
    await expect(guest.locator("section ul").getByText("HostE2E", { exact: true })).toBeVisible({
      timeout: 15_000,
    });

    const startBtn = host.getByRole("button", { name: /Start Play together/i });
    await expect(startBtn).toBeEnabled({ timeout: 15_000 });
    await startBtn.click();
    await expect(host.getByText(/Q 1\//)).toBeVisible({ timeout: 15_000 });
    await expect(guest.getByText(/Q 1\//)).toBeVisible({ timeout: 20_000 });
  } finally {
    await hostContext.close();
    await guestContext.close();
  }
});

test("Texas Hold'em Play separate seats two humans with three AI opponents", async ({ browser }) => {
  test.setTimeout(90_000);
  test.skip(!(await healthReady()), "Supabase FunQuiz storage not configured (see /api/funquiz/health)");

  const hostContext = await browser.newContext();
  const guestContext = await browser.newContext();
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();

  try {
    await host.goto(`${BASE_URL}/funquiz`);
    await guest.goto(`${BASE_URL}/funquiz`);

    await host.getByPlaceholder("Enter your name").fill("HostPoker");
    await host.getByRole("button", { name: "Texas Hold-em" }).click();
    await expect(host.getByText("Choose how to play")).toBeVisible();
    await expect(host.getByRole("button", { name: /Play together/ })).toHaveCount(0);
    await host.getByPlaceholder("Enter your name").fill("HostPoker");
    await host.getByRole("button", { name: /Play separate/ }).click();

    await expect(host.getByText("Waiting room")).toBeVisible({ timeout: 15_000 });
    const startButton = host.getByRole("button", { name: /Start Texas Hold'em/i });
    await expect(startButton).toBeDisabled();
    const spacedCode = await host.locator("span.font-mono.text-3xl").textContent();
    if (!spacedCode) throw new Error("Host room code was not rendered.");
    const code = spacedCode.replace(/\s+/g, "");
    assertRoomCode(code);

    await guest.getByPlaceholder("Enter your name").fill("GuestPoker");
    await guest.getByPlaceholder("ABC123").fill(code);
    await guest.getByRole("button", { name: "Join room" }).click();
    await expect(guest.getByText("Waiting room")).toBeVisible({ timeout: 15_000 });
    await expect(host.locator("section ul").getByText("GuestPoker", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(startButton).toBeEnabled({ timeout: 15_000 });

    await startButton.click();
    for (const page of [host, guest]) {
      await expect(page.getByText("AI player 1", { exact: true })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText("AI player 3", { exact: true })).toBeVisible({ timeout: 20_000 });
    }
    await expect(host.getByText("HostPoker (you)")).toBeVisible();
    await expect(host.getByText("GuestPoker", { exact: true })).toBeVisible();
    await expect(guest.getByText("HostPoker", { exact: true })).toBeVisible();
    await expect(guest.getByText("GuestPoker (you)")).toBeVisible();
  } finally {
    await hostContext.close();
    await guestContext.close();
  }
});

function assertRoomCode(code: string | null) {
  if (!code || !/^[A-Z0-9]{6}$/.test(code.trim())) {
    throw new Error(`Expected 6-char room code, got ${code ?? "null"}`);
  }
}
