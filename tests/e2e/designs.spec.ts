import { expect, test } from "@playwright/test";
import { createDesign, signUp, waitForSaved } from "./helpers";

test("starts from a template, switches 3D views and materials, and manages designs", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signUp(page);
  await createDesign(page, "Template flat", "One-bedroom apartment");
  await expect(page.getByTestId("plan-item")).not.toHaveCount(0);
  expect(await page.getByTestId("plan-item").count()).toBeGreaterThanOrEqual(20);

  // 3D camera modes all render without errors.
  await expect(page.getByTestId("viewer-canvas").locator("canvas")).toBeVisible();
  for (const mode of ["Top", "Walk", "Orbit"]) {
    await page.getByRole("radio", { name: mode }).click();
    await expect(page.getByRole("radio", { name: mode })).toHaveAttribute("aria-checked", "true");
  }
  await expect(page.getByText("The 3D view stopped working.")).toHaveCount(0);

  // Materials and the quality toggle.
  await page.getByRole("button", { name: "Floor: Walnut planks" }).click();
  await expect(page.getByRole("button", { name: "Floor: Walnut planks" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Walls: Sage" }).click();
  await page.getByRole("button", { name: /3D quality/ }).click();
  await waitForSaved(page);

  // Back on the dashboard: rename, duplicate and delete.
  await page.getByRole("link", { name: "Back to my designs" }).click();
  await page.getByRole("button", { name: "Rename Template flat" }).click();
  await page.getByRole("dialog", { name: "Rename design" }).getByLabel("Name").fill("Renamed flat");
  await page.getByRole("dialog", { name: "Rename design" }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("link", { name: "Open Renamed flat" })).toBeVisible();

  await page.getByRole("button", { name: "Duplicate Renamed flat" }).click();
  await expect(page.getByRole("link", { name: "Open Renamed flat (copy)" })).toBeVisible();

  await page.getByRole("button", { name: "Delete Renamed flat (copy)" }).click();
  await page.getByRole("button", { name: "Delete design" }).click();
  await expect(page.getByRole("link", { name: "Open Renamed flat (copy)" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open Renamed flat" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("other users can't open someone else's design", async ({ page, browser }) => {
  await signUp(page);
  await createDesign(page, "Private room");
  const url = page.url();
  const stranger = await browser.newContext();
  const other = await stranger.newPage();
  await signUp(other, "Stranger");
  await other.goto(url);
  await expect(other.getByRole("heading", { name: "Not found" })).toBeVisible();
  await stranger.close();
});
