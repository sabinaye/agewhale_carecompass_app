import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';

const URL = 'file://' + path.resolve('dist/index.html');
const SHOTS = path.resolve('docs/screenshots');
const errors: string[] = [];

async function open(page: Page) {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
}
const pick = (page: Page, legend: string | RegExp, option: string | RegExp) =>
  page.getByRole('group', { name: legend }).getByText(option, { exact: typeof option === 'string' }).click();
const cont = (page: Page) => page.getByRole('button', { name: 'Continue', exact: true }).click();
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

async function noHorizontalOverflow(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, 'horizontal overflow').toBeLessThanOrEqual(cw);
}

test('manual journey: pathway A, validation, progress labels, back keeps answers', async ({ page }) => {
  await open(page);
  await shot(page, '01-home');
  await page.getByRole('button', { name: /Create a care plan/ }).click();
  await expect(page.getByText('Step 1 of 5 · Profile')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  // Inline validation beside the unanswered required question.
  await cont(page);
  await expect(page.locator('[data-field="Q01"] .error')).toBeVisible();
  await pick(page, 'Who are you planning care for?', 'Parent');
  await page.getByRole('textbox', { name: /What would you like to call/ }).fill('Mrs Lee');
  await shot(page, '02-A2-q01-q02');
  await cont(page);
  await pick(page, /Do you have permission/, 'I am using a fictional case');
  await shot(page, '03-A3-permission');
  await cont(page);
  await pick(page, 'What is their age group?', '80–84');
  await page.getByRole('searchbox', { name: 'Search districts' }).fill('kwun');
  await pick(page, 'Where do they live?', 'Kwun Tong');
  await shot(page, '04-A4-age-district');
  await cont(page);

  await expect(page.getByText('Step 2 of 5 · Situation')).toBeVisible();
  await pick(page, /Are there any health conditions/, 'Dementia diagnosed by a healthcare professional');
  await pick(page, /Are there any health conditions/, 'Stroke');
  await pick(page, 'What brings you here today?', 'Managing an existing health condition');
  await pick(page, 'What is their current living arrangement?', 'Lives with family or others');
  await pick(page, 'What support do they currently receive?', 'Family or friends');
  await shot(page, '05-B1-situation');
  await cont(page);
  for (const g of ['Managing daily care and safety', 'Finding care services or respite', 'Finding suitable equipment or products'])
    await pick(page, 'What would you like help with today?', g);
  await cont(page);

  await expect(page.getByText('Step 3 of 5 · Daily life')).toBeVisible();
  await pick(page, 'How do they usually move around?', 'Walk with an aid');
  await pick(page, 'Which everyday activities do they need help with?', 'Bathing or dressing');
  await pick(page, 'Which everyday activities do they need help with?', 'Moving or transferring');
  await pick(page, 'Have they fallen in the past 12 months?', 'Yes');
  await pick(page, /Do hearing or vision/, 'Neither');
  await shot(page, '06-B3-daily-life');
  await cont(page);

  await pick(page, 'Which changes or challenges have you noticed?', 'Forgetting appliances or other safety tasks');
  await pick(page, /sudden change or immediate safety concern/, 'No');
  await shot(page, '07-B4-memory');
  await cont(page);

  await expect(page.getByText('Step 5 of 5 · Priorities')).toBeVisible();
  await pick(page, /main challenge/, 'Managing daily care and safety');
  await shot(page, '08-B5-priorities');

  // Back keeps answers.
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('group', { name: /sudden change/ }).getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  await cont(page);
  await page.getByRole('button', { name: 'Skip optional details' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Review your information/);
  await shot(page, '09-B6-review');
  await cont(page);
  await expect(page.getByRole('heading', { name: 'Add a home safety scan?' })).toBeVisible();
  await shot(page, '10-C1-scan-invite');
  await page.getByRole('button', { name: 'Continue without a scan' }).click();
  await expect(page.getByRole('heading', { name: 'Mrs Lee' })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('No home scan included')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reduce fall risk during bathing' })).toBeVisible();
  await shot(page, '11-D-plan-pathway-A');
  await noHorizontalOverflow(page);
});

test('pathway C: scan added in the flow is interpreted through the person’s needs', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Cases', exact: true }).click();
  await page.getByRole('button', { name: /\(pathway A\)/ }).click();
  await cont(page); // review → C1
  await page.getByRole('button', { name: 'Scan a room' }).click();
  await pick(page, 'Which room?', 'Bathroom');
  await shot(page, '12-C2-room-capture');
  await page.getByRole('button', { name: 'Capture photo' }).click();
  await expect(page.getByRole('heading', { name: 'Scan results' })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Generate care plan' })).toBeDisabled();
  await pick(page, /Use this scan in Mrs Lee/, 'Yes, include');
  await shot(page, '13-C3-results-include');
  await page.getByRole('button', { name: 'Generate care plan' }).click();
  await expect(page.getByText(/Bathroom scan \(included\)/)).toBeVisible();
  await shot(page, '14-D1-generating');
  await expect(page.getByRole('heading', { name: 'Make the route to the shower safer' })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Scan included', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional demonstration listing').first()).toBeVisible();
  await shot(page, '15-D-plan-pathway-C');
  await page.getByRole('button', { name: 'Request a consultation' }).click();
  await expect(page.getByText(/not yet available in this testing version/)).toBeVisible();
});

test('pathway B: scan only gives general findings and never a plan', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Scan a room/ }).click();
  await pick(page, 'Which room?', 'Bathroom');
  await page.getByRole('button', { name: 'Capture photo' }).click();
  await expect(page.getByRole('heading', { name: 'Scan results' })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Demo value')).toBeVisible();
  await expect(page.getByText(/Not a clinical measure/)).toBeVisible();
  await expect(page.getByText('Want advice for a specific person?')).toBeVisible();
  await expect(page.getByText(/Your care plan/i)).toHaveCount(0);
  await shot(page, '16-B-scan-only');
});

test('gates: consent denied, safety interruption, non-dementia scope', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Create a care plan/ }).click();
  await pick(page, 'Who are you planning care for?', 'Parent');
  await cont(page);
  await pick(page, /Do you have permission/, 'No / not sure');
  await cont(page);
  await expect(page.getByRole('heading', { name: 'Permission needed' })).toBeVisible();
  await shot(page, '17-blocked');

  await page.getByRole('button', { name: 'Cases', exact: true }).click();
  await page.getByRole('button', { name: /^C06/ }).click();
  await expect(page.getByText(/placeholder wording pending professional sign-off/)).toBeVisible();
  await expect(page.getByRole('button', { name: /acknowledge|continue to plan/i })).toHaveCount(0);
  await shot(page, '18-safety');

  await page.getByRole('button', { name: 'Cases', exact: true }).click();
  await page.getByRole('button', { name: /^C04/ }).click();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Save profile only' }).click();
  await expect(page.getByText(/generates personalised plans only for dementia-related circumstances/)).toBeVisible();
});

test('changing a branch warns before removing dependent answers', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Cases', exact: true }).click();
  await page.getByRole('button', { name: /Example B/ }).click();
  await page.getByRole('button', { name: 'Edit Your situation' }).first().click();
  await pick(page, /Are there any health conditions/, 'Memory or thinking changes without a confirmed dementia diagnosis');
  await expect(page.getByRole('dialog', { name: 'Remove dependent answers?' })).toBeVisible();
  await shot(page, '19-dependent-warning');
  await page.getByRole('button', { name: 'Cancel' }).click();
});

test('keyboard: options are reachable and selectable with the keyboard', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Create a care plan/ }).click();
  const first = page.getByRole('group', { name: 'Who are you planning care for?' }).getByRole('radio').first();
  await first.focus();
  await page.keyboard.press('Space');
  await expect(first).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('group', { name: 'Who are you planning care for?' }).getByRole('radio').nth(1)).toBeChecked();
});

for (const width of [320, 390, 430]) {
  test(`no horizontal overflow at ${width}px with 150% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText('150%').click();
    await page.getByRole('button', { name: 'Cases', exact: true }).click();
    await page.getByRole('button', { name: /\(pathway C\)/ }).click();
    await noHorizontalOverflow(page);
    await cont(page);
    await noHorizontalOverflow(page);
    await page.getByRole('button', { name: 'Generate with this scan' }).click();
    await expect(page.getByRole('heading', { name: 'Make the route to the shower safer' })).toBeVisible({ timeout: 5000 });
    await noHorizontalOverflow(page);
    if (width === 320) await shot(page, '20-plan-320px-150pct');
  });
}

test.afterAll(() => { expect(errors, 'console errors').toEqual([]); });

test('desktop frame: tab bar is docked to the bottom of the phone, even when scaled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 760 });
  await open(page);
  // The Safari bug appears once the phone is scaled and the screen has scrolled.
  await page.evaluate(() => document.querySelector('.app')!.scrollTo(0, 400));
  await page.waitForTimeout(300);
  const gap = await page.evaluate(() => {
    const tab = document.querySelector('.tabbar')!.getBoundingClientRect();
    const app = document.querySelector('.app')!.getBoundingClientRect();
    return Math.abs(app.bottom - tab.bottom);
  });
  expect(gap).toBeLessThan(2);
});
