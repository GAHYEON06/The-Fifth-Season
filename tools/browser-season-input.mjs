/** Move the real lantern dial with the same clockwise input as a player. */
export async function turnLanternTo(page, season) {
 const current = await page.evaluate(() => window.__test.core.state.season);
 const steps = (season - current + 4) % 4;
 for (let i = 1; i <= steps; i++) {
  await page.keyboard.press('KeyR');
  await page.waitForFunction(wanted => window.__test.core.state.season === wanted, (current + i) % 4);
 }
}
