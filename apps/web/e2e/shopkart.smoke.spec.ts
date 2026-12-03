import { expect, test, type Page } from '@playwright/test';

function getTestCredential(
  name: 'SHOPKART_TEST_EMAIL' | 'SHOPKART_TEST_PASSWORD',
): string | undefined {
  const value = process.env[name];
  return value && !/^\$\([^)]+\)$/.test(value) ? value : undefined;
}

function requireApprovedTestMutation(): void {
  const approved =
    process.env.SHOPKART_TEST_ACCOUNT_IS_DEDICATED === 'true' &&
    process.env.SHOPKART_NON_PRODUCTION_APPROVED === 'true';

  test.skip(
    !approved,
    'Cart cleanup and mutations require a dedicated test account and explicit non-production approval.',
  );
}

async function signInAsTestCustomer(page: Page): Promise<void> {
  const email = getTestCredential('SHOPKART_TEST_EMAIL');
  const password = getTestCredential('SHOPKART_TEST_PASSWORD');

  test.skip(!email || !password, 'Set SHOPKART_TEST_EMAIL and SHOPKART_TEST_PASSWORD to run authenticated smoke tests.');

  await page.goto('/login');
  await page.getByLabel('Email address').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/customer\/dashboard(?:[/?#]|$)/, {
    timeout: 30_000,
  });
  await expect(
    page.getByRole('heading', { name: 'Customer Dashboard' }),
  ).toBeVisible();
}

async function openFirstProduct(page: Page): Promise<string> {
  await page.goto('/products');

  const firstProduct = page.locator('article').first();
  await expect(firstProduct).toBeVisible();
  const productLink = firstProduct.getByRole('link').first();
  const productName = (await productLink.innerText()).trim();

  expect(productName).not.toBe('');
  await productLink.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(productName);
  return productName;
}

async function addFirstProductToCart(
  page: Page,
  quantity = 1,
): Promise<string> {
  const productName = await openFirstProduct(page);

  if (quantity > 1) {
    await page.getByRole('spinbutton', { name: 'Product quantity' }).fill(String(quantity));
  }

  const addButton = page.getByRole('button', {
    name: 'Add product to shopping cart',
  });
  await addButton.click();
  await expect(addButton).toContainText('Added!');
  return productName;
}

async function clearTestCart(page: Page): Promise<void> {
  requireApprovedTestMutation();
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: /shopping cart/i }).first()).toBeVisible();

  const clearButton = page.getByRole('button', {
    name: 'Clear cart',
    exact: true,
  });
  if (await clearButton.count()) {
    await clearButton.click();
    const dialog = page.getByRole('alertdialog', {
      name: 'Clear shopping cart?',
    });
    await dialog.getByRole('button', { name: 'Clear cart' }).click();
    await expect(dialog).toBeHidden();
  }
}

async function parseRupees(text: string): Promise<number> {
  const match = text.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);
  expect(match, `Expected a rupee price in "${text}"`).not.toBeNull();
  return Number(match![1].replace(/,/g, ''));
}

async function ensureTestDeliveryAddress(page: Page): Promise<void> {
  const addressSection = page.getByRole('region', {
    name: '1. Delivery Address',
  });
  const noSavedAddresses = addressSection.getByRole('heading', {
    name: 'No saved addresses',
  });
  const addressOptions = addressSection.getByRole('radio');

  await expect(noSavedAddresses.or(addressOptions.first())).toBeVisible();

  if (await noSavedAddresses.isVisible()) {
    await addressSection.getByRole('button', {
      name: 'Add Delivery Address',
    }).click();

    const dialog = page.getByRole('dialog', {
      name: 'Add New Delivery Address',
    });
    await dialog.getByLabel(/Full Name/).fill('Shopkart Smoke Test');
    await dialog.getByLabel(/Phone Number/).fill('9999999999');
    await dialog.getByLabel(/Address Line 1/).fill('12 Automated Test Lane');
    await dialog.getByLabel(/City/).fill('Bengaluru');
    await dialog.getByLabel(/State/).fill('Karnataka');
    await dialog.getByLabel(/Postal Code/).fill('560001');
    await dialog.getByRole('button', { name: 'Save Address' }).click();
    await expect(dialog).toBeHidden();
  }

  const testAddress = addressOptions.filter({
    hasText: 'Shopkart Smoke Test',
  });
  if (await testAddress.count()) {
    await testAddress.first().click();
  } else {
    await addressOptions.first().click();
  }
}

test('homepage loads with Shopkart branding and primary navigation', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Shopkart/i);
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Shopkart home' }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Primary' }).getByRole('link', {
      name: 'All categories',
    }),
  ).toBeVisible();
});

test('product listing shows product names and prices', async ({ page }) => {
  await page.goto('/products');

  const firstProduct = page.locator('article').first();
  await expect(firstProduct).toBeVisible();
  await expect(firstProduct.getByRole('link').first()).toBeVisible();
  await expect(firstProduct.getByText(/₹/).first()).toBeVisible();
});

test('customer can sign in and see the dashboard', async ({ page }) => {
  await signInAsTestCustomer(page);
  await expect(page.getByText('Account Details')).toBeVisible();
});

test('product details show the selected product and price', async ({ page }) => {
  const productName = await openFirstProduct(page);

  await expect(
    page.getByRole('heading', { level: 1, name: productName }),
  ).toBeVisible();
  await expect(page.getByText(/₹/).first()).toBeVisible();
});

test('customer can add a product to cart and see quantity and calculated line total', async ({
  page,
}) => {
  await signInAsTestCustomer(page);
  await clearTestCart(page);
  const productName = await addFirstProductToCart(page, 2);

  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Shopping Cart' })).toBeVisible();

  const quantity = page.getByRole('spinbutton', {
    name: `Quantity for ${productName}`,
  });
  await expect(quantity).toHaveValue('2');

  const unitPriceText = await page.getByText(/Unit price:/).innerText();
  const lineTotalText = await page.getByText('Total:', { exact: true })
    .locator('..')
    .innerText();
  const unitPrice = await parseRupees(unitPriceText);
  const lineTotal = await parseRupees(lineTotalText);
  expect(lineTotal).toBeCloseTo(unitPrice * 2, 2);
});

test('authenticated customer can view checkout delivery and COD payment options', async ({
  page,
}) => {
  await signInAsTestCustomer(page);
  await clearTestCart(page);
  await addFirstProductToCart(page);

  await page.goto('/checkout');
  await expect(
    page.getByRole('heading', { name: 'Secure Checkout' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: '1. Delivery Address' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: '2. Payment Method' }),
  ).toBeVisible();
  await expect(
    page.getByRole('radio', { name: /Cash on Delivery \(COD\)/ }),
  ).toBeVisible();
});

test('permitted COD test order appears in confirmation and My Orders', async ({
  page,
}) => {
  test.skip(
    process.env.SHOPKART_ALLOW_TEST_ORDERS !== 'true',
    'Set SHOPKART_ALLOW_TEST_ORDERS=true only for a dedicated test account and a non-production environment that permits test orders.',
  );
  requireApprovedTestMutation();

  await signInAsTestCustomer(page);
  await clearTestCart(page);
  const productName = await addFirstProductToCart(page);
  await page.goto('/checkout');
  await ensureTestDeliveryAddress(page);

  await page.getByRole('radio', { name: /Cash on Delivery \(COD\)/ }).click();
  const placeOrderButton = page.getByRole('button', { name: /Place Order/ });
  await expect(placeOrderButton).toBeEnabled();
  await placeOrderButton.click();

  await expect(page).toHaveURL(/\/orders\/[^/]+\/confirmation$/, {
    timeout: 30_000,
  });
  const orderId = new URL(page.url()).pathname.match(
    /\/orders\/([^/]+)\/confirmation$/,
  )?.[1];
  expect(orderId).toBeTruthy();
  await expect(page.getByText('Order Confirmed')).toBeVisible();
  await expect(page.getByText(orderId!, { exact: true })).toBeVisible();
  await expect(page.getByText(productName, { exact: true })).toBeVisible();

  await page.goto('/customer/orders');
  await expect(page.getByRole('heading', { name: 'My Orders' })).toBeVisible();
  await expect(
    page.getByText(`#${orderId!.slice(0, 8)}...`, { exact: true }),
  ).toBeVisible();
});
