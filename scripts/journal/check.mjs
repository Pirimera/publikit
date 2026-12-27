import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { web } from './consumer.mjs';
const axe = createRequire(join(web, 'package.json'))('axe-core');

// Expectations are independent of the data producer and the agent projection.
const essays = [
  ['J01', 'Coast paths of Madeira', 8],
  ['J02', 'A winter in Kyoto', 5],
  ['J03', 'The dunes of Wadi Rum', 6],
  ['J04', 'Coast villages of Cornwall', 7],
  ['J05', 'Blue hour in Iceland', 4],
  ['J06', 'The peaks of Val Gardena', 6],
];
const coast = [essays[0], essays[3]];
const studio = [
  ['J07', 'A study in indigo', 9],
  ['J08', 'Printing on paper', 3],
];

async function audit(frame, view) {
  const failures = await frame.evaluate(async () => {
    const result = await window.axe.run(document);
    return result.violations
      .filter((rule) => ['critical', 'serious'].includes(rule.impact))
      .map((rule) => ({ id: rule.id, selector: rule.nodes[0].target, reason: rule.nodes[0].failureSummary }));
  });
  assert.deepEqual(failures, [], view + ' accessibility');
}

async function keyboard(frame, first, query, openLabel) {
  const field = frame.getByRole('textbox', { name: query });
  await field.focus();
  await field.press('Tab');
  const focused = (locator) => locator.evaluate((el) => el === document.activeElement);
  const filter = frame.getByRole('button', { name: openLabel, exact: true });
  assert(await focused(filter), 'Tab from search to first filter');
  await filter.press('Shift+Tab');
  assert(await focused(field), 'Tab back to search');
  await first.press('Enter');
  const drawer = frame.getByRole('dialog');
  await drawer.waitFor();
  await frame.waitForFunction(() =>
    document.querySelector('[role="dialog"], dialog')?.contains(document.activeElement),
  );
  await audit(frame, 'drawer');
  await drawer.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  assert(await focused(first), 'Escape returns focus to the selected essay');
}

async function exercise(frame, context) {
  // The product site renders the journal inside its own page.
  const app = frame.locator('.field-journal');
  const button = (name) => app.getByRole('button', { name, exact: true });
  const view = frame.locator('[data-agent-outcome]');
  const primary = frame.locator('[data-journal-rows]');
  const report = frame.locator('[data-report]');
  const state = [];
  const grants = async () => assert.equal(await view.getAttribute('data-grants'), 'essays.setValue');
  const verify = async (rows, listFirst = false) => {
    const ids = rows.map(([id]) => id);
    const total = rows.reduce((sum, row) => sum + row[2], 0);
    await frame.waitForFunction(
      ({ ids, total }) => {
        const visible = Array.from(document.querySelectorAll('[data-journal-rows] [data-view-item]'), (el) =>
          el.getAttribute('data-view-item'),
        );
        const snapshot = document.querySelector('[data-agent-outcome]');
        const generated = document.querySelector('[data-report=ready]');
        return (
          visible.join() === ids.join() &&
          snapshot?.querySelector('summary')?.innerText.endsWith('· ' + ids.length) &&
          generated?.innerText.includes(total + ' min')
        );
      },
      { ids, total },
    );
    assert.deepEqual(
      await view
        .locator('div > div')
        .evaluateAll((items) => items.map((node) => Array.from(node.querySelectorAll('bdi'), (el) => el.textContent))),
      rows.map(([id, title]) => [id, title]),
    );
    const region = report.getByRole('region', { name: 'Reading report' });
    assert.equal(await region.locator(':scope > *').count(), 2);
    assert.equal(
      await region
        .locator(':scope > *')
        .first()
        .evaluate((node) => node.getAttribute('aria-label') === 'Selected essays'),
      listFirst,
    );
    await region
      .locator(':scope > :not(section)')
      .getByText(total + ' min', { exact: true })
      .waitFor();
    const displayed = region.locator('[data-view-item]');
    assert.deepEqual(
      await displayed.evaluateAll((nodes) =>
        nodes.map((el) => [
          el.getAttribute('data-view-item'),
          ...Array.from(el.querySelectorAll('bdi'), (part) => part.textContent),
        ]),
      ),
      rows.map(([id, title, minutes]) => [id, title, minutes + ' min']),
    );
    await grants();
    state.push({ ids, total, listFirst });
  };
  const act = async (label, expected, listFirst = false) => {
    await button(label).click();
    await verify(expected, listFirst);
    await frame.locator('[data-agent-outcome="applied"]').waitFor();
    assert.equal(await app.getByRole('textbox').inputValue(), label === 'Clear' ? '' : label);
  };
  await view.locator('summary').click();
  await verify(essays);
  await audit(frame, 'initial');
  await keyboard(frame, primary.getByRole('button').first(), 'Search titles', 'Coast');
  await act('Coast', coast);
  await act('Coast paths', [essays[0]]);
  await act('Clear', essays);
  await button('List first').click();
  await frame.getByRole('region', { name: 'Reading report' }).locator(':scope > section:first-child').waitFor();
  await verify(essays, true);
  await frame.getByText('Response tests', { exact: true }).click();
  const run = async (choice) => {
    await app.getByRole('combobox').selectOption(choice);
    await button('Run test').click();
  };
  await run('delay');
  await frame.getByText('Response paused').waitFor();
  await act('Coast', coast, true);
  await button('Finish previous response').click();
  await frame.getByText('Previous response discarded').waitFor();
  await verify(coast, true);
  await button('Time first').click();
  await frame.getByRole('region', { name: 'Reading report' }).locator(':scope > section:last-child').waitFor();
  await verify(coast);
  await context.setOffline(true);
  for (const [choice, reason] of Object.entries({
    invalid: 'source',
    action: 'invalid',
    none: 'empty',
    offline: 'interrupted',
    large: 'limit',
    double: 'invalid',
    timeout: 'timeout',
  })) {
    await run(choice);
    await frame.locator('[data-reason="' + reason + '"]').waitFor({ timeout: choice === 'timeout' ? 20000 : 5000 });
    assert.equal((await report.innerText()).trim(), 'Local summary · 2 · 15 min', choice);
    assert.equal(await report.locator('button,input,a').count(), 0);
    assert.equal(await primary.locator('[data-view-item]').count(), 2);
    await grants();
    if (choice === 'invalid') {
      await audit(frame, 'fallback');
      await act('Coast paths', [essays[0]]);
      await act('Coast', coast);
    }
    state.push({ choice, reason });
  }
  await act('Clear', essays);
  await run('delay');
  await frame.getByText('Response paused').waitFor();
  await button('Switch collection').click();
  await view.locator('summary').click();
  await verify(studio);
  assert.doesNotMatch(await app.textContent(), /Madeira|Cornwall|J01|J04/);
  assert.equal(await button('Finish previous response').count(), 0);
  await button('Switch collection').click();
  await view.locator('summary').click();
  await verify(essays);
  assert.equal(await frame.evaluate(() => ['agent', 'client', 'host'].some((key) => key in window)), false);
  return state;
}

async function checkPage(browser, base, target, mobile) {
  const locale = mobile ? 'ar' : 'en';
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1480, height: 1000 },
    reducedMotion: mobile ? 'reduce' : 'no-preference',
    serviceWorkers: 'block',
  });
  const context = page.context();
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      url.origin === new URL(base).origin &&
      request.method() === 'GET' &&
      (['document', 'script', 'stylesheet', 'image', 'font', 'manifest'].includes(request.resourceType()) ||
        /^\/favicon\.(?:svg|ico)$/.test(url.pathname))
    )
      return route.continue();
    errors.push('Unexpected request ' + url.origin + url.pathname);
    return route.abort();
  });
  try {
    const shell = target === 'web' && !mobile;
    const path =
      target === 'web'
        ? shell
          ? 'examples/field-journal/'
          : 'frame/?demo=journal#locale=ar&dir=rtl&theme=dark'
        : mobile
          ? '?locale=ar&theme=dark'
          : '';
    await page.goto(base + path);
    const frame = page.mainFrame();
    await frame.locator('[data-grants="essays.setValue"]').waitFor();
    await frame.locator('[data-report=ready]').waitFor();
    await frame.addScriptTag({ content: axe.source });
    const actual = await frame.evaluate(() => [
      document.documentElement.lang,
      document.documentElement.dir,
      document.documentElement.classList.contains('dark'),
      document.documentElement.scrollWidth <= innerWidth,
    ]);
    assert.deepEqual(actual, [locale, mobile ? 'rtl' : 'ltr', mobile, true]);
    let result;
    if (mobile) {
      const first = frame.locator('[data-journal-rows] button').first();
      await audit(frame, 'mobile RTL');
      assert.equal(await first.evaluate((el) => getComputedStyle(el).transitionDuration), '0s');
      await keyboard(frame, first, 'البحث في العناوين', 'ساحل');
      await frame.getByRole('button', { name: 'ساحل', exact: true }).click();
      await frame.locator('[data-agent-outcome=applied]').waitFor();
      await frame.getByText('15 دقيقة', { exact: true }).waitFor();
      assert.equal(await frame.locator('[data-journal-rows] [data-view-item]').count(), 2);
    } else result = await exercise(frame, context);
    assert.deepEqual(errors, [], target + ' errors or network');
    console.log(target, locale, 'passed');
    return result;
  } catch (error) {
    const main = page.mainFrame();
    console.error(
      target,
      locale,
      errors,
      (
        await main
          .locator('body')
          .innerText({ timeout: 1500 })
          .catch(() => '')
      ).slice(-440),
    );
    throw error;
  } finally {
    await page.close();
  }
}

export async function checkJournal(browser, base, target) {
  const state = await checkPage(browser, base, target, false);
  await checkPage(browser, base, target, true);
  return state;
}
