import { test, expect } from "@playwright/test";
test("homepage navigation, responsive layout and global search", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Le grandi domande meritano risposte vere.",
    }),
  ).toBeVisible();
  await page.getByRole("searchbox").fill("pace");
  await page.getByRole("button", { name: "Cerca", exact: true }).click();
  await expect(page).toHaveURL(/ricerca\?q=pace/);
  await expect(page.getByText("Risultati per «pace»")).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: /Come trovare pace/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  expect(errors).toEqual([]);
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Le grandi domande meritano risposte vere.",
    }),
  ).toBeVisible();
  await page.evaluate(async () => {
    const images = Array.from(document.querySelectorAll("img"));
    images.forEach((img) => {
      img.loading = "eager";
    });
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
              setTimeout(resolve, 2500);
            }),
      ),
    );
    await document.fonts.ready;
  });
  await page.screenshot({ path: `test-results/hero-${info.project.name}.png` });
  await page.screenshot({
    path: `test-results/home-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name !== "desktop") {
    await page.getByRole("button", { name: "Apri menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Navigazione mobile" }),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Navigazione mobile" })
      .getByRole("link", { name: "Articoli", exact: true })
      .click();
    await expect(page).toHaveURL("/articoli");
    await expect(
      page.getByRole("navigation", { name: "Navigazione mobile" }),
    ).toHaveCount(0);
  }
});
test("article SSR, filtering and safe content", async ({ page, request }) => {
  const html = await request.get("/articoli/perche-esisto-davvero");
  expect(html.status()).toBe(200);
  const body = await html.text();
  expect(body).toContain("Creato per relazione");
  expect(body).toContain("application/ld+json");
  expect(body).toContain('rel="canonical"');
  expect(body).not.toContain("admin123");
  await page.goto("/articoli");
  await page.getByRole("searchbox").fill("esisto");
  await expect(
    page.getByRole("main").getByRole("link", { name: /Perche esisto davvero/ }),
  ).toBeVisible();
  await page
    .getByRole("main")
    .getByRole("link", { name: /Perche esisto davvero/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Perche esisto davvero?" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("Bible chapter, passage navigation and preserved reader controls", async ({
  page,
  request,
}) => {
  const result = await request.get("/bibbia/giovanni/1");
  expect(result.status()).toBe(200);
  expect(await result.text()).toContain("Nel principio");
  await page.goto("/bibbia/giovanni/1");
  await expect(page.getByText(/Nel principio era la Parola/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("404, legacy redirects, sitemap and admin protection", async ({
  request,
  page,
}) => {
  expect((await request.get("/pagina-che-non-esiste")).status()).toBe(404);
  const redirect = await request.get("/blog", { maxRedirects: 0 });
  expect(redirect.status()).toBe(301);
  expect(redirect.headers().location).toBe("/articoli");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("/bibbia/giovanni/1");
  const privateHtml = await request.get("/admin");
  expect(await privateHtml.text()).toContain("noindex,nofollow");
  await page.goto("/admin");
  await expect(page).toHaveURL("/login");
  await expect(page.getByText("admin123")).toHaveCount(0);
});
test("video requires consent before any player is loaded", async ({ page }) => {
  await page.goto("/video/ch01");
  await expect(
    page.getByRole("button", { name: "Consenti e riproduci" }),
  ).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("critical public routes meet automated WCAG AA checks", async ({
  page,
}) => {
  await page.route(/^https:\/\//, (route) => route.abort());
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  for (const path of [
    "/",
    "/articoli",
    "/bibbia/giovanni/1",
    "/la-mia-storia",
    "/video",
    "/fede-in-azione",
    "/fede-in-azione/condividere-il-vangelo",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      })),
      path,
    ).toEqual([]);
  }
});
test("server validates input and protects API and security headers", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.headers()["content-security-policy"]).toContain(
    "object-src 'none'",
  );
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(
    (await request.get("/api/youtube-metadata?id=abcdefghijk")).status(),
  ).toBe(503);
  expect(
    (
      await request.post("/api/newsletter", {
        data: { email: "invalid", consent: false },
      })
    ).status(),
  ).toBe(400);
  expect((await request.get("/articoli/does-not-exist")).status()).toBe(404);
});

test("search finds biblical text and links to the verse", async ({ page }) => {
  await page.goto("/ricerca?q=Nel%20principio");
  await expect(
    page.getByRole("heading", { name: "Nelle Scritture." }),
  ).toBeVisible();
  const link = page
    .getByRole("main")
    .getByRole("link", { name: /Genesi 1:1/ })
    .first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/bibbia\/genesi\/1\/1/);
  await expect(page.locator("#versetto-1")).toBeVisible();
});

test("all homepage destinations resolve and full cards navigate", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const destinations = await page
    .locator('a[href^="/"]')
    .evaluateAll((links) =>
      Array.from(new Set(links.map((a) => a.getAttribute("href")!))),
    );
  for (const destination of destinations) {
    const response = await request.get(destination);
    expect(response.status(), destination).toBeLessThan(400);
  }
  await page
    .getByRole("link", { name: "Esplora il senso della vita", exact: true })
    .click();
  await expect(page).toHaveURL("/percorsi/senso-della-vita");
  await expect(
    page.getByRole("heading", { name: "Sto cercando il senso della vita." }),
  ).toBeVisible();
  await page.goto("/domande");
  await page.getByRole("link", { name: /Dio esiste davvero/ }).click();
  await expect(page).toHaveURL("/domande/dio-esiste-davvero");
  await expect(
    page.getByRole("heading", { name: "Una ricerca aperta" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Romani 1:19–20" }).click();
  await expect(page).toHaveURL("/bibbia/romani/1/19");
  await expect(page.locator("#versetto-19")).toBeVisible();
});

test("all discovery steps and reading plan are usable in the offline preview", async ({
  page,
}) => {
  for (let step = 1; step <= 7; step++) {
    await page.goto(`/scopri-gesu?passo=${step}`);
    await expect(
      page.getByText("Questo approfondimento è in preparazione."),
    ).toHaveCount(0);
    await expect(
      page.getByText(`Passo ${step} di 7`, { exact: true }),
    ).toBeVisible();
    await expect(page.locator(".content-prose")).not.toBeEmpty();
  }
  await page.goto("/piani-lettura");
  await page
    .getByRole("link", { name: /Sette giorni per conoscere Gesù/ })
    .click();
  await expect(page).toHaveURL("/piani-lettura/sette-giorni-con-gesu");
  await page
    .getByRole("link", { name: "Giovanni 3", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL("/bibbia/giovanni/3");
});

test("mobile quick actions appear after the hero and menu closes with Escape", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "iphone",
    "La barra rapida è riservata agli smartphone.",
  );
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Azioni rapide" }),
  ).toBeHidden();
  await page.locator("#trova-il-tuo-percorso").scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("navigation", { name: "Azioni rapide" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Azioni rapide" })
    .getByRole("link", { name: "Trova risposte" })
    .click();
  await expect(page).toHaveURL("/domande");
  await page.getByRole("button", { name: "Apri menu" }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("navigation", { name: "Navigazione mobile" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Apri menu" })).toBeFocused();
});

test("faith in action replaces the story promotion and offers four practical guides", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Navigazione principale" })
      .getByRole("link", { name: "Testimonianze", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: /Entra in azione/ }).click();
  await expect(page).toHaveURL("/fede-in-azione");
  await expect(
    page.getByRole("heading", {
      name: "La fede si vive. Il Vangelo si condivide.",
    }),
  ).toBeVisible();
  const guides = page.locator(".action-guide");
  await expect(guides).toHaveCount(4);
  const destinations = await guides.evaluateAll((items) =>
    items.map((item) => item.getAttribute("href")!),
  );
  for (const destination of destinations) {
    const response = await request.get(destination);
    expect(response.status(), destination).toBe(200);
    expect(await response.text()).toContain("Un passo da fare oggi");
  }
  await page
    .getByRole("link", { name: /Condividi il Vangelo, con amore/ })
    .click();
  await expect(page).toHaveURL("/fede-in-azione/condividere-il-vangelo");
  await expect(
    page.getByRole("heading", { name: "Un passo da fare oggi", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Scegli il tuo prossimo passo", exact: true })
    .click();
  await expect(page).toHaveURL("/fede-in-azione");
  await page.goto("/la-mia-storia");
  await expect(
    page.getByRole("heading", { name: "Ciao, sono Victoria." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const redirect = await request.get("/testimonianze", { maxRedirects: 0 });
  expect(redirect.status()).toBe(301);
  expect(redirect.headers().location).toBe("/fede-in-azione");
});
