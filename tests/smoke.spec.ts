import { test, expect } from '@playwright/test';

test('design popup opens, pages, zooms and closes', async ({ page }) => {
  await page.goto('/design/');

  await page.locator('#articles > article').first().locator('img').click();
  const modal = page.locator('#modal');
  await expect(modal).toBeVisible();

  const slides = page.locator('#slidesContainer .slides');
  await expect(slides.first()).toBeVisible();
  const total = await slides.count();
  expect(total).toBeGreaterThan(1);

  const firstSrc = await slides.first().locator('img').getAttribute('src');
  await page.locator('#modal button.next').click();
  await expect(slides.nth(1)).toBeVisible();
  expect(await slides.nth(1).locator('img').getAttribute('src')).not.toBe(firstSrc);

  // A click on the photo zooms in; a second click puts it back.
  const photo = slides.nth(1).locator('img');
  await photo.click();
  await expect(slides.nth(1)).toHaveClass(/is-zoomed/);
  await photo.click();
  await expect(slides.nth(1)).not.toHaveClass(/is-zoomed/);

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
});

test('background switcher swaps the hero and the fragment', async ({ page }) => {
  await page.goto('/design/post/002/');
  const thumbs = page.locator('.dp-thumb');
  expect(await thumbs.count()).toBeGreaterThan(1);
  await expect(thumbs.first()).toHaveAttribute('aria-pressed', 'true');

  const hero = page.locator('#dpHero');
  const firstSrc = await hero.getAttribute('src');

  await thumbs.nth(2).click();
  await expect(thumbs.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(thumbs.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/#bg-3$/);
  expect(await hero.getAttribute('src')).not.toBe(firstSrc);
  await expect(page.locator('#dpCaption')).toContainText('3');
});

test('a #bg- fragment opens that background', async ({ page }) => {
  await page.goto('/design/post/002/#bg-4');
  await expect(page.locator('.dp-thumb').nth(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.dp-thumb').first()).toHaveAttribute('aria-pressed', 'false');
});
