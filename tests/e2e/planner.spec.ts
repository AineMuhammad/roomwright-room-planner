import { expect, test, type Page } from "@playwright/test";
import { centerOf, clickPlan, createDesign, planToScreen, signUp, waitForSaved } from "./helpers";

const walls = (page: Page) => page.getByTestId("plan-wall");
const items = (page: Page) => page.getByTestId("plan-item");

test.describe.configure({ mode: "serial" });

let shareUrl = "";
let designUrl = "";
const OWNER_STATE = "test-results/owner-state.json";

test("draws a room, furnishes it, saves and shares it", async ({ page, browser }) => {
  await signUp(page);
  await createDesign(page, "E2E living room");
  designUrl = page.url();

  // --- Draw a 4 m × 3 m room by clicking corners, closing on the first one.
  await page.getByRole("button", { name: "Draw walls (W)" }).click();
  for (const [x, y] of [[0, 0], [4, 0], [4, 3], [0, 3], [0, 0]] as const) await clickPlan(page, x, y);
  await expect(walls(page)).toHaveCount(4);
  await expect(page.getByTestId("wall-dimension").filter({ hasText: "4.00 m" })).toHaveCount(2);
  await expect(page.getByTestId("plan-canvas").getByText("12.0 m²")).toBeVisible();

  // --- Dimensions switch to imperial.
  await page.getByRole("button", { name: /Units: metric/ }).click();
  await expect(page.getByTestId("wall-dimension").filter({ hasText: "13′ 1″" })).toHaveCount(2);
  await page.getByRole("button", { name: /Units: imperial/ }).click();

  // --- Put a door on the bottom wall and a window on the top wall.
  await page.getByRole("button", { name: "Add door (D)" }).click();
  await clickPlan(page, 2, 3);
  await expect(page.getByTestId("plan-door")).toHaveCount(1);
  await page.getByRole("button", { name: "Add window (N)" }).click();
  await clickPlan(page, 2, 0);
  await expect(page.getByTestId("plan-window")).toHaveCount(1);
  await page.getByRole("button", { name: "Select and move (V)" }).click();

  // --- Drag a sofa from the catalog onto the plan.
  const sofaTarget = await planToScreen(page, 2, 1.4);
  const canvasBox = (await page.getByTestId("plan-canvas").boundingBox())!;
  await page
    .locator('[data-testid="catalog-item"][data-catalog-id="sofa-3-seat"]')
    .dragTo(page.getByTestId("plan-canvas"), {
      targetPosition: { x: sofaTarget.x - canvasBox.x, y: sofaTarget.y - canvasBox.y },
    });
  await expect(items(page)).toHaveCount(1);
  await expect(page.getByTestId("selected-item-name")).toHaveText("Three-seat sofa");
  await expect(page.getByTestId("plan-total")).toHaveText("$1,299.00");

  // --- Add an armchair with the button; it lands on a free spot.
  await page.getByRole("button", { name: "Add Lounge armchair" }).click();
  await expect(items(page)).toHaveCount(2);
  await expect(page.getByTestId("plan-total")).toHaveText("$1,748.00");

  // --- Dragging the armchair onto the sofa is blocked and snaps back.
  const armchair = '[data-testid="plan-item"][data-catalog-id="armchair"]';
  const before = await centerOf(page, armchair);
  const sofa = await centerOf(page, '[data-testid="plan-item"][data-catalog-id="sofa-3-seat"]');
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.mouse.move(sofa.x, sofa.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId("editor-notice")).toContainText("spot is taken");
  const after = await centerOf(page, armchair);
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);

  // --- Rotate with the keyboard, then undo and redo.
  await page.getByTestId("plan-canvas").focus();
  await page.keyboard.press("r");
  await expect(page.getByTestId("item-rotation")).toHaveText("90°");
  await page.keyboard.press("Control+z");
  await expect(items(page)).toHaveCount(2);
  await page.locator(armchair).click();
  await expect(page.getByTestId("item-rotation")).toHaveText("0°");
  await page.keyboard.press("Control+Shift+z");
  await page.locator(armchair).click();
  await expect(page.getByTestId("item-rotation")).toHaveText("90°");

  // --- Changes autosave and survive a reload.
  await waitForSaved(page);
  await page.reload();
  await expect(walls(page)).toHaveCount(4);
  await expect(items(page)).toHaveCount(2);
  await expect(page.getByTestId("plan-door")).toHaveCount(1);

  // --- Turn on the share link.
  await page.getByRole("button", { name: "Share" }).click();
  await page.getByRole("switch").click();
  await expect(page.getByRole("switch")).toBeChecked();
  shareUrl = await page.getByTestId("share-url").inputValue();
  expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{24}$/);
  await page.context().storageState({ path: OWNER_STATE });

  // --- The link opens read-only for someone who isn't signed in.
  const visitor = await browser.newContext();
  const shared = await visitor.newPage();
  await shared.goto(shareUrl);
  await expect(shared.getByTestId("shared-name")).toHaveText("E2E living room");
  await expect(shared.getByText("View only")).toBeVisible();
  await expect(shared.getByTestId("plan-item")).toHaveCount(2);
  await expect(shared.getByRole("button", { name: "Draw walls (W)" })).toHaveCount(0);
  await expect(shared.getByRole("button", { name: "Share" })).toHaveCount(0);
  await visitor.close();
});

test("exports a shopping list CSV and a top-down PNG from the share link", async ({ page }) => {
  await page.goto(shareUrl);
  await page.getByRole("button", { name: "Export" }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(dialog.getByTestId("shopping-list")).toContainText("$1,748.00");

  const csvDownload = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Shopping list CSV" }).click();
  const csv = await csvDownload;
  expect(csv.suggestedFilename()).toBe("e2e-living-room-shopping-list.csv");
  const text = await (await csv.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString());
  expect(text).toContain("Three-seat sofa,Living,1,1299.00,1299.00");
  expect(text).toContain("Total,,2,,1748.00");

  const pngDownload = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Top-down PNG" }).click();
  const png = await pngDownload;
  expect(png.suggestedFilename()).toBe("e2e-living-room-top-down.png");
  const bytes = await (await png.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks));
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  expect(bytes.length).toBeGreaterThan(5_000);
});

test("turning sharing off breaks the link", async ({ browser }) => {
  const owner = await browser.newContext({ storageState: OWNER_STATE });
  const page = await owner.newPage();
  await page.goto(designUrl);
  await page.getByRole("button", { name: "Share" }).click();
  await page.getByRole("switch").click();
  await expect(page.getByRole("switch")).not.toBeChecked();
  await expect(page.getByText("Sharing is off.")).toBeVisible();
  await owner.close();

  const visitor = await browser.newContext();
  const shared = await visitor.newPage();
  await shared.goto(shareUrl);
  await expect(shared.getByRole("heading", { name: "Not found" })).toBeVisible();
  await visitor.close();
});
