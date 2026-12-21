import { expect, test } from '@playwright/test';

async function acceptCookies(page: import('@playwright/test').Page) {
  const button = page.getByRole('button', { name: 'Aceptar todo' });
  if (await button.count()) {
    await button.first().click();
    await page.waitForTimeout(250);
  }
}

test('portada y colección muestran los productos reales', async ({ page }) => {
  await page.goto('/');
  await acceptCookies(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('El arte de regalar');
  await expect(page.locator('.product-card')).toHaveCount(4);
  await page.goto('/tienda');
  await expect(page.locator('.product-card')).toHaveCount(6);
  await page.getByRole('tab', { name: /Edición navideña/ }).click();
  await expect(page.locator('.product-card')).toHaveCount(2);
  await expect(page.locator('.product-card h3')).toContainText(['Trío de Copos', 'Nacimiento Belén']);
});

test('diseñador: agregar figura, cambiar color, agregar a la bolsa y pedir por WhatsApp', async ({ page }) => {
  await page.goto('/diseno');
  await acceptCookies(page);
  const figures = page.locator('.designer-stage .scene-figure.is-draggable');
  await expect(figures).toHaveCount(3);

  // Tocar una figura de la paleta la agrega automáticamente.
  await page.locator('[data-figure-palette="osito"]').click();
  await expect(figures).toHaveCount(4);
  await expect(page.locator('.summary-total strong')).toHaveText('$1,175.00');

  // La figura recién agregada queda seleccionada: cambiar su color.
  await page.locator('.color-chip', { hasText: 'Mandarina' }).click();
  await expect(page.locator('.summary-card')).toContainText('Osito');
  await expect(page.locator('.summary-card')).toContainText('Mandarina');

  await page.getByRole('button', { name: 'Agregar a la bolsa' }).first().click();
  await expect(page.locator('.cart-drawer')).toBeVisible();
  await expect(page.locator('.cart-item')).toHaveCount(1);
  await expect(page.locator('.cart-drawer .summary-row--total strong')).toHaveText('$1,175.00');

  await page.getByRole('button', { name: 'Ir a pagar' }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  // Validación del formulario.
  await page.getByRole('button', { name: /Pagar con Mercado Pago/ }).click();
  await expect(page.locator('.field__error').first()).toBeVisible();

  await page.locator('#checkout-name').fill('Cliente Prueba');
  await page.locator('#checkout-phone').fill('+52 00 0000 0000');
  await page.locator('#checkout-region').selectOption('Ciudad de México');
  await page.locator('#checkout-comuna').fill('Alcaldía de Prueba');
  await page.locator('#checkout-address').fill('Calle de Prueba 000, Col. Ejemplo, C.P. 00000');

  await page.getByRole('button', { name: 'Hacer pedido por WhatsApp' }).click();
  await expect(page).toHaveURL(/\/pedido\/MD-/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pedido está listo para WhatsApp');

  // Puede haber avisos en cola (por ejemplo, WhatsApp aún no configurado en demo).
  for (let i = 0; i < 4; i++) {
    const notice = page.locator('.notice-card .btn');
    if (await notice.count()) {
      await notice.first().click();
      await page.waitForTimeout(100);
    }
  }
  await expect(page.locator('.order-pattern-link')).toBeVisible();
  const patternHref = await page.locator('.order-pattern-link').getAttribute('href');
  expect(patternHref).toContain('/patron?d=');

  await page.goto(patternHref!);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Patrón de');
  await expect(page.locator('.pattern-stage-card .candle-scene')).toBeVisible();
});

test('un enlace de patrón inválido muestra un estado útil', async ({ page }) => {
  await page.goto('/patron?d=esto-no-es-un-patron');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('No encontramos este patrón');
  await expect(page.getByRole('link', { name: /Abrir el diseñador/ })).toBeVisible();
});

test('políticas y diario cargan contenido', async ({ page }) => {
  await page.goto('/diario');
  await expect(page.locator('.journal-card')).toHaveCount(4);
  await page.locator('.journal-card h2 a').first().click();
  await expect(page.locator('.article-section').first()).toBeVisible();
  await page.goto('/politicas');
  await expect(page.getByRole('heading', { name: 'Envíos y entregas' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Abrir preferencias de cookies/ })).toBeVisible();
});

test('checkout: usar mi ubicación completa estado y municipio (con permiso)', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 19.391, longitude: -99.172 });
  await page.route('https://api.bigdatacloud.net/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        city: 'Ciudad de México',
        locality: 'Benito Juárez',
        principalSubdivision: 'Ciudad de México',
        principalSubdivisionCode: 'MX-CMX',
        countryCode: 'MX',
      }),
    }),
  );

  await page.goto('/');
  await acceptCookies(page);
  await page.goto('/tienda');
  await page.locator('.product-card__media').first().click();
  await page.locator('.quickview__add').click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Ir a pagar' }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  await page.getByRole('button', { name: /Usar mi ubicación/ }).click();
  await expect(page.locator('#checkout-region')).toHaveValue('Ciudad de México');
  await expect(page.locator('#checkout-comuna')).toHaveValue('Benito Juárez');
  await expect(page.locator('.geo-message--success')).toContainText('Benito Juárez, Ciudad de México');
});
