import { expect, test, type Locator } from '@playwright/test';

async function expectRole(locator: Locator, property: 'color' | 'backgroundColor', token: string) {
  await expect.poll(() => locator.evaluate((element, { property, token }) => {
    const swatch = document.createElement('span');
    swatch.style.color = `var(${token})`;
    element.appendChild(swatch);
    const expected = getComputedStyle(swatch).color;
    swatch.remove();
    return getComputedStyle(element)[property] === expected;
  }, { property, token })).toBe(true);
}

async function contrast(locator: Locator) {
  return locator.evaluate(element => {
    const style = getComputedStyle(element);
    const luminance = (value: string) => {
      const rgb = value.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(v => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return rgb[0]! * 0.2126 + rgb[1]! * 0.7152 + rgb[2]! * 0.0722;
    };
    const values = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a);
    return (values[0]! + 0.05) / (values[1]! + 0.05);
  });
}

for (const mode of ['light', 'dark']) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await expect(page.getByTestId('date-inline')).toBeVisible();
      if (mode === 'dark') await page.getByTestId('dark-toggle').click();
      await expect(page.locator('body')).toHaveClass(new RegExp(`body--${mode}`));
    });

    test('M1/M7: calendar layout and picker menu framing', async ({ page }) => {
      await expect(page.getByTestId('date-inline')).toHaveCSS('min-width', '328px');
      for (const picker of ['date', 'time', 'color']) {
        await page.getByTestId(`${picker}-popup`).click();
        const control = page.getByTestId(`${picker}-popup-picker`);
        await expect(control).toBeVisible();
        const menu = page.locator('.q-menu').filter({ has: control });
        await expect(menu).toHaveCSS('padding-top', '0px');
        if (picker !== 'color') {
          await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          await expect(menu).toHaveCSS('border-radius', '28px');
        }
        await page.keyboard.press('Escape');
        await expect(menu).toHaveCount(0);
      }
    });

    test('M2: floating prompt label stays inside the scrollable form', async ({ page }) => {
      await page.getByTestId('prompt').click();
      const form = page.locator('.q-dialog-plugin__form');
      await expect(form).toHaveCSS('padding-top', '8px');
      await form.locator('input').focus();
      await expect(form.locator('.q-field')).toHaveAttribute('data-notch', '');
      await expect.poll(() => form.evaluate(element => {
        const label = element.querySelector('.q-field__label')!.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        return label.top >= rect.top && label.bottom <= rect.bottom;
      })).toBe(true);
      await page.keyboard.press('Escape');
      await expect(form).toHaveCount(0);
      await page.getByTestId('options-dialog').click();
      // Options retain Quasar's separator and 16px form padding; they have no floating notch.
      const optionPadding = await page.locator('.q-dialog-plugin__form').evaluate(element => parseFloat(getComputedStyle(element).paddingTop));
      expect(optionPadding).toBeGreaterThanOrEqual(8);
      await expect(page.getByRole('radio').first()).toBeVisible();
    });

    test('M3: active dark side sections inherit item foreground', async ({ page }) => {
      for (const id of ['dark-active-side', 'dark-route-side']) {
        const side = page.getByTestId(id);
        const colors = await side.evaluate(element => ({ side: getComputedStyle(element).color, item: getComputedStyle(element.closest('.q-item')!).color }));
        expect(colors.side).toBe(colors.item);
      }
      await expectRole(page.getByTestId('dark-inactive-side'), 'color', '--md3-on-surface-variant');
    });

    for (const variant of ['normal', 'vibrant']) {
      test(`M4–M6: ${variant} menu retains item height and selected contrast`, async ({ page }) => {
        await page.getByTestId(`menu-${variant}`).click();
        const menu = page.getByTestId(`popup-${variant}`);
        await expect(menu).toBeVisible();
        const active = page.getByTestId(`${variant}-item-1`);
        const role = variant === 'vibrant' ? '--md3-on-tertiary' : '--md3-on-tertiary-container';
        await expectRole(active, 'color', role);
        await expectRole(active.locator('.q-item__section--side'), 'color', role);
        expect(await contrast(active)).toBeGreaterThanOrEqual(4.5);
        const layout = await menu.locator('.q-list').evaluate(list => {
          const items = [...list.querySelectorAll('.q-item')].map(item => item.getBoundingClientRect());
          return { heights: items.map(r => r.height), noOverlap: items.every((r, i) => i === 0 || r.top >= items[i - 1]!.bottom), scrollable: list.scrollHeight > list.clientHeight };
        });
        expect(layout.heights.every(height => height >= 48)).toBe(true);
        expect(layout.noOverlap).toBe(true);
        expect(layout.scrollable).toBe(true);
        await menu.locator('.q-list').evaluate(list => { list.scrollTop = list.scrollHeight; });
        await expect(page.getByTestId(`${variant}-item-8`)).toBeInViewport();
      });
    }

    test('M6: selected QSelect option is readable and keyboard selection works', async ({ page }) => {
      const field = page.getByTestId('select');
      await field.click();
      const selected = page.locator('.q-menu .q-item--active').first();
      await expectRole(selected, 'color', '--md3-on-tertiary-container');
      expect(await contrast(selected)).toBeGreaterThanOrEqual(4.5);
      await page.keyboard.press('Escape');
      await expect(page.locator('.q-menu')).toHaveCount(0);
      await field.focus();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(field).toHaveValue('Second');
    });

    test('M8: plain, typed and explicitly colored notifications', async ({ page }) => {
      await page.getByTestId('notify-plain').click();
      const plain = page.locator('.q-notification').filter({ hasText: 'Plain notification' });
      await expectRole(plain, 'color', '--md3-inverse-on-surface');
      expect(await contrast(plain)).toBeGreaterThanOrEqual(4.5);
      for (const type of ['positive', 'negative', 'warning', 'info']) {
        await page.getByTestId(`notify-${type}`).click();
        const notification = page.locator(`.q-notification.bg-${type}`);
        await expect(notification).toBeVisible();
        expect(await contrast(notification)).toBeGreaterThanOrEqual(4.5);
      }
      await page.getByTestId('notify-custom').click();
      await expect(page.locator('.q-notification.bg-purple.text-yellow')).toHaveCSS('color', 'rgb(255, 235, 59)');
    });

    test('palette apply/reset, scopes and all wrapper entries', async ({ page }, testInfo) => {
      const sample = page.getByTestId('scoped-palette').locator('.q-btn');
      const initial = await sample.evaluate(element => getComputedStyle(element).backgroundColor);
      await page.getByTestId('palette-apply').click();
      await expect.poll(() => sample.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(initial);
      await page.getByTestId('palette-reset').click();
      await expect(sample).toHaveCSS('background-color', initial);
      await page.getByTestId('palette-scope').click();
      await expect.poll(() => sample.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(initial);
      await page.getByTestId('wrapper-toggle').click();
      await expect(page.getByTestId('wrapper-toggle')).toHaveClass(/q-btn--selected/);
      await expect(page.getByTestId('wrapper-slider')).toBeVisible();
      await page.getByTestId('wrapper-fab').locator('.q-btn').first().click();
      await expect(page.getByText('Edit', { exact: true })).toBeVisible();
      expect(await page.locator('.override-sentinel').evaluate(element => getComputedStyle(element).getPropertyValue('--playground-override').trim())).toBe('1');
      await testInfo.attach(`${mode}-playground`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    });

    test('narrow viewport, simulated 200% zoom and reduced-motion interactions', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      const calendar = page.getByTestId('date-inline');
      let rect = await calendar.boundingBox();
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(360);
      await page.setViewportSize({ width: 720, height: 1000 });
      await page.evaluate(() => { document.body.style.zoom = '2'; });
      rect = await calendar.boundingBox();
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(720);
      await page.evaluate(() => { document.body.style.zoom = ''; });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.getByTestId('prompt').click();
      await expect(page.locator('.q-dialog-plugin input')).toBeVisible();
      // This verifies operability in the profile, not full suppression of inherited motion.
    });
  });
}
