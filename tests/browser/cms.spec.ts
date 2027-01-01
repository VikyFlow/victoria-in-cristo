import { test, expect } from "@playwright/test";
test("mobile editor publishes to PostgreSQL and public SSR without deployment", async ({
  page,
  request,
}) => {
  await page.goto("http://localhost:4174/login");
  await page.getByLabel("Email", { exact: true }).fill("editor@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Entra", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:4174/admin");
  await page.getByRole("link", { name: "Scrivi un articolo" }).click();
  const title = `Una speranza reale ${Date.now()}`;
  await page.getByLabel("Titolo", { exact: true }).fill(title);
  await page
    .getByLabel("Descrizione SEO / sottotitolo")
    .fill(
      "Una riflessione biblica salvata dal telefono nel database di prova.",
    );
  await page
    .getByRole("textbox", { name: "Contenuto dell’articolo" })
    .fill(
      "Questo contenuto è persistente in PostgreSQL e parla della speranza in Gesù.",
    );
  await page.getByRole("button", { name: "Pubblica / programma" }).click();
  await expect(page.getByRole("status")).toContainText("Salvato");
  await expect(page).toHaveURL(/admin\/articoli\/[a-f0-9-]+/);
  const slug = await page
    .getByLabel("Indirizzo della pagina (slug)")
    .inputValue();
  const response = await request.get(`http://localhost:4174/articoli/${slug}`);
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("Questo contenuto è persistente");
  await page.reload();
  await expect(page.getByLabel("Titolo", { exact: true })).toHaveValue(title);
  await page
    .getByRole("textbox", { name: "Contenuto dell’articolo" })
    .fill("Seconda versione recuperabile.");
  await page.getByRole("button", { name: "Salva bozza", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Salvato");
  expect(
    (await request.get(`http://localhost:4174/articoli/${slug}`)).status(),
  ).toBe(404);
  await page
    .getByRole("button", { name: "Carica versioni precedenti" })
    .click();
  await expect(
    page.getByRole("button", { name: "Recupera in bozza" }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll("body *"))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.right > innerWidth + 1 &&
            getComputedStyle(e).position !== "absolute"
          );
        })
        .map((e) => ({
          tag: e.tagName,
          cls: e.className,
          width: e.getBoundingClientRect().width,
        }))
        .slice(0, 10),
    ),
  ).toEqual([]);
});
test("YouTube link creates a curated video in PostgreSQL", async ({
  page,
  request,
}) => {
  await page.goto("http://localhost:4174/login");
  await page.getByLabel("Email", { exact: true }).fill("editor@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Entra", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:4174/admin");
  await page.goto("http://localhost:4174/admin/gestione/video");
  await page.getByRole("button", { name: "Aggiungi video da YouTube" }).click();
  await page
    .getByLabel("Link YouTube")
    .fill("https://www.youtube.com/watch?v=abcdefghijk");
  await page.getByLabel("Titolo editoriale").fill("Insegnamento di prova");
  await page
    .getByRole("combobox", { name: "Stato", exact: true })
    .selectOption("published");
  await page.getByRole("button", { name: "Salva video", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Modifiche salvate");
  const result = await request.get("http://localhost:4174/video");
  expect(await result.text()).toContain("Insegnamento di prova");
});

test("faith in action guides can be published from the CMS", async ({
  page,
  request,
}) => {
  await page.goto("http://localhost:4174/login");
  await page.getByLabel("Email", { exact: true }).fill("editor@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Entra", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:4174/admin");
  await page.goto("http://localhost:4174/admin/gestione/fede-in-azione");
  await page
    .getByRole("button", { name: "Nuovo contenuto", exact: true })
    .click();
  const title = `Un passo di servizio ${Date.now()}`;
  await page.getByLabel("Titolo", { exact: true }).fill(title);
  const slug = await page.getByLabel("Slug", { exact: true }).inputValue();
  await page
    .getByLabel("Introduzione", { exact: true })
    .fill("Una risorsa concreta per vivere la fede nella comunità.");
  await page
    .getByRole("textbox", { name: "Contenuto dell’articolo" })
    .fill(
      "Un passo da fare oggi: ascolta una persona e chiedi quale aiuto le sarebbe utile.",
    );
  await page
    .getByRole("combobox", { name: "Stato", exact: true })
    .selectOption("published");
  await page.getByRole("button", { name: "Salva", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Contenuto salvato");
  const response = await request.get(
    `http://localhost:4174/fede-in-azione/${slug}`,
  );
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("Un passo da fare oggi");
  const sitemap = await request.get("http://localhost:4174/sitemap.xml");
  expect(await sitemap.text()).toContain(`/fede-in-azione/${slug}`);
});

test("login reports credential errors and blocks duplicate submissions", async ({
  page,
}) => {
  let attempts = 0;
  let release: () => void = () => {};
  await page.route("http://127.0.0.1:55321/auth/v1/token*", async (route) => {
    attempts++;
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        error: "invalid_grant",
        error_code: "invalid_credentials",
        code: "invalid_credentials",
        msg: "Invalid login credentials",
      }),
    });
  });
  await page.goto("http://localhost:4174/login");
  await page.getByLabel("Email", { exact: true }).fill("editor@example.test");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Entra", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Accesso in corso…");
  await expect(
    page.getByRole("button", { name: "Attendi…", exact: true }),
  ).toBeDisabled();
  await expect.poll(() => attempts).toBe(1);
  await page
    .locator("form")
    .evaluate((form) =>
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      ),
    );
  expect(attempts).toBe(1);
  release();
  await expect(page.getByRole("alert")).toHaveText(
    "Email o password non corrette.",
  );
  await expect(
    page.getByRole("button", { name: "Entra", exact: true }),
  ).toBeEnabled();
  await expect(page).toHaveURL("http://localhost:4174/login");
});
