// Runner-independent real-backend smoke. No server mocks, no credentials bundled.
// Caller supplies synthetic-only credentials for a separately prepared local v1 DB.
export default async function httpBrowserSmoke(page, baseURL, { username, password, cashierUsername, cashierPassword }) {
  const errors = [], requests = [];
  const check = (value, message) => { if (!value) throw new Error(message); };
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (['fetch', 'xhr'].includes(req.resourceType())) requests.push({ method: req.method(), url: req.url() }); });
  const login = async (name, secret) => {
    await page.getByLabel('Nama pengguna', { exact: true }).fill(name);
    await page.getByLabel('Kata sandi', { exact: true }).fill(secret);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await page.getByRole('button', { name: 'Keluar', exact: true }).waitFor();
  };
  await page.goto(baseURL);
  check(await page.getByLabel('Nama pengguna', { exact: true }).inputValue() === '', 'No implicit account');
  check(await page.getByLabel('Peran simulasi', { exact: true }).count() === 0, 'No role picker');
  await login(username, password);
  await page.getByRole('button', { name: 'Periksa ringkasan', exact: true }).click();
  await page.getByText('Isi alias pelanggan, maksimum 1000 karakter.', { exact: true }).waitFor();
  await page.getByLabel('Alias pelanggan', { exact: true }).fill('SYNTHETIC ONLY browser smoke');
  await page.getByRole('button', { name: 'Tambah baris barang', exact: true }).click();
  const picker = page.getByLabel('Barang dan satuan 1', { exact: true });
  const option = await picker.locator('option').nth(1).getAttribute('value');
  check(!!option, 'Seeded server catalog required');
  await picker.selectOption(option);
  await page.getByLabel('Jumlah 1', { exact: true }).fill('1.1234');
  await page.getByRole('button', { name: 'Periksa ringkasan', exact: true }).click();
  check(await page.getByLabel('Jumlah 1', { exact: true }).getAttribute('aria-invalid') === 'true', 'Precision validation');
  await page.getByLabel('Jumlah 1', { exact: true }).fill('1.125');
  await page.getByRole('button', { name: 'Periksa ringkasan', exact: true }).click();
  await page.getByLabel('Ringkasan konfirmasi', { exact: true }).waitFor();
  check(requests.filter(req => req.method === 'POST' && /\/orders$/.test(req.url)).length === 0, 'Review must not create order');
  const savedResponse = page.waitForResponse(res => /\/api\/v1\/orders$/.test(res.url()) && res.request().method() === 'POST');
  await page.getByRole('button', { name: 'Konfirmasi dan kirim pesanan', exact: true }).click();
  const response = await savedResponse;
  check(response.ok(), 'Actual backend must accept order');
  const { data: order } = await response.json();
  await page.getByRole('heading', { name: `Pesanan ${order.order_id}`, exact: true }).waitFor();
  check(Number.isSafeInteger(order.total), 'Server integer total');
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await login(cashierUsername, cashierPassword);
  await page.getByRole('button', { name: 'Antrean kasir', exact: true }).click();
  await page.getByRole('button', { name: `Buka rincian ${order.order_id}`, exact: true }).click();
  const issuedResponse = page.waitForResponse(res => res.url().includes(`/orders/${order.order_id}/receipt`) && res.request().method() === 'POST');
  await page.getByRole('button', { name: 'Terbitkan nota digital', exact: true }).click();
  const receiptResponse = await issuedResponse;
  check(receiptResponse.ok(), 'Actual receipt response');
  const { data: receipt } = await receiptResponse.json();
  await page.getByLabel('Nota server', { exact: true }).waitFor();
  check(receipt.order_id === order.order_id && receipt.order.total === order.total, 'Persistent order reused by cashier');
  check(JSON.stringify(receipt.order.items) === JSON.stringify(order.items), 'Identical immutable line snapshots');
  const viewports = [];
  for (const size of [{ width: 390, height: 844 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    const metrics = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
    check(metrics.width === metrics.scroll, 'No horizontal overflow'); viewports.push(metrics);
  }
  check(errors.length === 0, 'No browser page errors: ' + errors.join(', '));
  return { orderId: order.order_id, total: order.total, receiptId: receipt.receipt_id, pageErrors: errors, requests, viewports, scope: 'local synthetic self-test, not device LAN/UAT/production proof' };
}
