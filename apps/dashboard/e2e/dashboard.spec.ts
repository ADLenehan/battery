import { test, expect } from "@playwright/test";

test.describe("Dashboard Overview", () => {
  test("should display the overview page with stats and deployments", async ({
    page,
  }) => {
    await page.goto("/");

    // Check page header
    await expect(page.locator("h1")).toContainText("Overview");
    await expect(page).toHaveTitle(/Battery/);

    // Check stat cards are visible
    await expect(page.getByText("Active Projects")).toBeVisible();
    await expect(page.getByText("Deployments")).toBeVisible();
    await expect(page.getByText("Credentials")).toBeVisible();
    await expect(page.getByText("This Week")).toBeVisible();

    // Check recent deployments section
    await expect(page.getByText("Recent Deployments")).toBeVisible();
    await expect(page.getByText("customer-portal")).toBeVisible();

    // Check security overview section
    await expect(page.getByText("Security Overview")).toBeVisible();
    await expect(page.getByText("Credential Status")).toBeVisible();
    await expect(page.getByText("Vulnerabilities")).toBeVisible();
  });

  test("should have working sidebar navigation", async ({ page }) => {
    await page.goto("/");

    // Check sidebar is visible
    await expect(page.getByRole("navigation")).toBeVisible();
    await expect(page.getByText("Battery")).toBeVisible();

    // Check navigation links
    const nav = page.locator("aside nav");
    await expect(nav.getByText("Overview")).toBeVisible();
    await expect(nav.getByText("Projects")).toBeVisible();
    await expect(nav.getByText("Credentials")).toBeVisible();
    await expect(nav.getByText("Audit Log")).toBeVisible();
    await expect(nav.getByText("Settings")).toBeVisible();
  });

  test("should navigate to projects page", async ({ page }) => {
    await page.goto("/");

    // Click on Projects in sidebar
    await page.getByRole("link", { name: "Projects" }).click();

    // Verify navigation
    await expect(page).toHaveURL("/projects");
    await expect(page.locator("h1")).toContainText("Projects");
  });
});

test.describe("Projects Page", () => {
  test("should display projects list with search", async ({ page }) => {
    await page.goto("/projects");

    // Check page header
    await expect(page.locator("h1")).toContainText("Projects");
    await expect(page.getByText("All deployed applications")).toBeVisible();

    // Check New Project button
    await expect(page.getByRole("button", { name: /New Project/i })).toBeVisible();

    // Check search input
    await expect(page.getByPlaceholder("Search projects...")).toBeVisible();

    // Check projects table
    await expect(page.getByText("customer-portal")).toBeVisible();
    await expect(page.getByText("analytics-dashboard")).toBeVisible();
    await expect(page.getByText("data-pipeline-ui")).toBeVisible();
  });

  test("should navigate to project detail on row click", async ({ page }) => {
    await page.goto("/projects");

    // Click on a project row
    await page.getByText("customer-portal").click();

    // Verify navigation to project detail
    await expect(page).toHaveURL(/\/projects\/proj_abc123/);
  });

  test("should display framework badges", async ({ page }) => {
    await page.goto("/projects");

    // Check framework badges are visible
    await expect(page.getByText("Next.js").first()).toBeVisible();
    await expect(page.getByText("React + Vite")).toBeVisible();
    await expect(page.getByText("Streamlit")).toBeVisible();
  });

  test("should display status badges", async ({ page }) => {
    await page.goto("/projects");

    // Check different status badges
    await expect(page.getByText("Deployed").first()).toBeVisible();
    await expect(page.getByText("Building")).toBeVisible();
    await expect(page.getByText("Failed")).toBeVisible();
  });
});

test.describe("Credentials Page", () => {
  test("should display credentials management page", async ({ page }) => {
    await page.goto("/credentials");

    // Check page header
    await expect(page.locator("h1")).toContainText("Credentials");
  });
});

test.describe("Settings Page", () => {
  test("should display settings page", async ({ page }) => {
    await page.goto("/settings");

    // Check page header
    await expect(page.locator("h1")).toContainText("Settings");
  });
});

test.describe("Theme Toggle", () => {
  test("should toggle between light and dark mode", async ({ page }) => {
    await page.goto("/");

    // Find theme toggle button in sidebar
    const themeButton = page.getByRole("button", { name: /mode/i });
    await expect(themeButton).toBeVisible();

    // Get initial theme text
    const initialText = await themeButton.textContent();

    // Click to toggle theme
    await themeButton.click();

    // Theme should have changed
    await expect(themeButton).not.toHaveText(initialText!);
  });
});
