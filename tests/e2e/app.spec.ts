import { expect, test } from "@playwright/test";

test("loads sign-in and proxies unauthenticated API requests", async ({
  page,
}) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Sign in" }),
  ).toBeVisible();

  const response = await page.evaluate(async () => {
    const apiResponse = await fetch("/api/auth/me");
    return {
      status: apiResponse.status,
      body: await apiResponse.json(),
    };
  });

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHENTICATED");
});

test("verifies email links through the frontend API proxy", async ({ page }) => {
  const token = "a".repeat(64);
  const apiResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/auth/verify-email?token=") &&
      response.request().method() === "GET",
  );

  await page.goto(`/verify-email?token=${token}`);

  const apiResponse = await apiResponsePromise;
  expect(apiResponse.status()).toBe(400);
  await expect(
    page.getByRole("heading", { name: "Verification didn’t work" }),
  ).toBeVisible();
});

test("sends a single verification request when mounting in StrictMode", async ({
  page,
}) => {
  let requestCount = 0;
  await page.route("**/api/auth/verify-email?*", async (route) => {
    requestCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 50));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true }),
    });
  });

  await page.goto(`/verify-email?token=${"a".repeat(64)}`);

  await expect(
    page.getByRole("heading", { name: "Email verified" }),
  ).toBeVisible();
  expect(requestCount).toBe(1);
});
