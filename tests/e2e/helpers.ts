import { expect, type Page } from "@playwright/test";

export async function signUp(page: Page, name = "Test Designer") {
  const email = `e2e-${crypto.randomUUID()}@example.com`;
  const password = "correct-horse-42";
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/designs$/);
  return { email, password };
}

export async function createDesign(page: Page, name: string, template = "Blank canvas") {
  await page.getByRole("button", { name: "New design" }).first().click();
  const dialog = page.getByRole("dialog", { name: "New design" });
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByText(template).click();
  await dialog.getByRole("button", { name: "Create design" }).click();
  await expect(page).toHaveURL(/\/designs\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("plan-canvas")).toBeVisible();
}

/** Converts a plan coordinate (metres) to a page position using the canvas's current transform. */
export async function planToScreen(page: Page, x: number, y: number) {
  return page.getByTestId("plan-canvas").evaluate(
    (svg, point) => {
      const group = svg.querySelector("g[transform]")!;
      const [, zoom, tx, ty] = /scale\(([-\d.e]+)\) translate\(([-\d.e]+) ([-\d.e]+)\)/.exec(group.getAttribute("transform")!)!.map(Number);
      const rect = svg.getBoundingClientRect();
      return { x: rect.left + (point.x + tx!) * zoom!, y: rect.top + (point.y + ty!) * zoom! };
    },
    { x, y },
  );
}

export async function clickPlan(page: Page, x: number, y: number) {
  const p = await planToScreen(page, x, y);
  await page.mouse.click(p.x, p.y);
}

export async function centerOf(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} is not visible`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function waitForSaved(page: Page) {
  await expect(page.getByTestId("save-status")).toHaveText(/Saved/, { timeout: 20_000 });
}
