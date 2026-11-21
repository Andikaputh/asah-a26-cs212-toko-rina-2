// Browser smoke without new dependencies. Pass a Playwright Page from your runner.
// Start: npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
export default async function browserSmoke(page, baseURL = 'http://127.0.0.1:5178') {
  const errors = [];
  const network = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (['fetch', 'xhr'].includes(request.resourceType())) network.push(request.url());
  });
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  await page.goto(baseURL);
  check(await page.getByLabel('Peran simulasi', { exact: true }).inputValue() === '', 'No initial role');
  await page.getByLabel('Peran simulasi', { exact: true }).selectOption('petugas');
  await page.getByRole('button', { name: 'Input pesanan', exact: true }).click();
  check(await page.getByLabel('Nama barang', { exact: true }).count() === 1, 'Manual item form is required');
  await page.getByRole('button', { name: 'Tambahkan ke antrean simulasi', exact: true }).click();
  check((await page.getByRole('alert').innerText()).includes('Tambahkan barang'), 'Empty draft error');
  await page.getByLabel('Nama barang', { exact: true }).fill('Barang latihan');
  await page.getByLabel('Satuan', { exact: true }).fill('pcs');
  await page.getByLabel('Jumlah', { exact: true }).fill('2');
  await page.getByLabel('Harga satuan (Rp)', { exact: true }).fill('12000');
  await page.getByRole('button', { name: 'Tambah barang ke draf', exact: true }).click();
  await page.getByRole('button', { name: 'Tambahkan ke antrean simulasi', exact: true }).click();
  await page.getByLabel('Peran simulasi', { exact: true }).selectOption('kasir');
  await page.getByRole('button', { name: 'Antrean kasir', exact: true }).click();
  check((await page.locator('article').innerText()).includes('24.000'), 'Same total at cashier');
  await page.getByRole('button', { name: 'Lihat nota simulasi SIM-1', exact: true }).click();
  const receipt = await page.getByLabel('Nota simulasi', { exact: true }).innerText();
  check(receipt.includes('Barang latihan') && receipt.includes('24.000'), 'Same item and total on receipt');
  check((await page.locator('body').innerText()).includes('bukan bukti pembayaran'), 'Honest receipt status');
  await page.reload();
  check(await page.getByLabel('Peran simulasi', { exact: true }).inputValue() === '', 'Refresh clears role');
  await page.getByLabel('Peran simulasi', { exact: true }).selectOption('kasir');
  await page.getByRole('button', { name: 'Antrean kasir', exact: true }).click();
  check((await page.locator('body').innerText()).includes('Antrean kosong'), 'Refresh clears orders');
  const viewports = [];
  for (const size of [{ width: 390, height: 844 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    await page.getByLabel('Peran simulasi', { exact: true }).selectOption('petugas');
    await page.getByRole('button', { name: 'Input pesanan', exact: true }).click();
    const metrics = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, buttonHeight: document.querySelector('nav button').getBoundingClientRect().height }));
    check(metrics.width === metrics.scroll && metrics.buttonHeight >= 44, 'Usable viewport and button targets');
    viewports.push(metrics);
  }
  check(errors.length === 0, 'No browser runtime errors: ' + errors.join(', '));
  check(network.length === 0, 'No unapproved fetch/XHR: ' + network.join(', '));
  return { receipt, pageErrors: errors, fetchOrXHR: network, refreshClearsRoleAndOrders: true, viewports };
}
