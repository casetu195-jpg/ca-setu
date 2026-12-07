import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getAvailableCities,
  getAvailableDomains,
  doesJobMatchCities,
  doesJobMatchDomains,
  doesJobMatchStipends,
  filterAndSortJobs,
  paginateJobs,
} from './client/src/utils/jobFilters.js';
import { initialJobs } from './client/src/services/mockData.js';

const require = createRequire(import.meta.url);
const puppeteer = require('./client/node_modules/puppeteer-core');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function runUnitTests(realJobs) {
  console.log('\n=== PART A: UNIT TESTS FOR FILTER ENGINE ===');

  const testDataset = [
    ...initialJobs,
    {
      id: 'ext-1',
      title: 'CA Articleship – Audit & GST',
      companyName: 'Test Firm LLP',
      category: 'articleship',
      domain: 'GST',
      city: 'Mumbai, Navi Mumbai',
      stipendMin: 12000,
      stipendMax: 15000,
      stipendPeriod: 'Monthly',
      status: 'Published',
      applicationMethod: 'external',
      applicationLink: 'https://forms.gle/example123',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'ext-2',
      title: 'Qualified CA – Statutory Audit Manager',
      companyName: 'Big 6 Partner',
      category: 'ca-jobs',
      domain: 'CA Qualified Jobs',
      city: 'Gurgaon',
      stipendMin: 1200000,
      stipendMax: 1600000,
      stipendPeriod: 'Per Annum',
      status: 'Published',
      applicationMethod: 'external',
      applicationLink: 'https://www.linkedin.com/jobs/view/123456',
      createdAt: '2026-12-02T10:00:00Z',
    },
    {
      id: 'ext-3',
      title: 'CA Industrial Trainee – Treasury',
      companyName: 'Global Corp',
      category: 'industrial-training',
      domain: 'Treasury',
      city: 'Delhi, New Delhi',
      stipendMin: 35000,
      stipendMax: 45000,
      stipendPeriod: 'Monthly',
      status: 'Published',
      applicationMethod: 'external',
      applicationLink: 'https://careers.globalcorp.com/apply',
      createdAt: '2026-12-03T10:00:00Z',
    },
  ];

  // 1. Multi-city and Gurugram/Gurgaon alias matching
  assert.equal(doesJobMatchCities(testDataset.find((j) => j.id === 'ext-1'), ['Mumbai']), true);
  assert.equal(doesJobMatchCities(testDataset.find((j) => j.id === 'ext-2'), ['Gurugram']), true);
  assert.equal(doesJobMatchCities(testDataset.find((j) => j.id === 'ext-3'), ['Delhi']), true);
  assert.equal(doesJobMatchCities(testDataset.find((j) => j.id === 'ext-1'), ['Pune']), false);
  console.log('✓ 1. City normalization & multi-city matching verified (Mumbai, Gurugram/Gurgaon, Delhi).');

  // 2. Domain slug & group alias matching
  assert.equal(
    doesJobMatchDomains({ domain: 'Statutory Audit & Assurance', title: 'Article' }, ['statutory-audit']),
    true
  );
  assert.equal(
    doesJobMatchDomains({ domain: 'GST', title: 'GST Trainee' }, ['Indirect Tax (GST)']),
    true
  );
  assert.equal(
    doesJobMatchDomains({ domain: 'Venture Capital', title: 'VC Trainee' }, ['private-equity']),
    true
  );
  assert.equal(
    doesJobMatchDomains({ domain: 'CA Qualified Jobs', title: 'Qualified CA – Statutory Audit Manager' }, ['Statutory Audit & Assurance']),
    true
  );
  console.log('✓ 2. Domain slug & alias normalization verified.');

  // 3. Stipend / Salary range matching
  assert.equal(
    doesJobMatchStipends({ stipendMin: 12000, stipendMax: 15000, stipendPeriod: 'Monthly' }, ['10k-20k'], 'articleship'),
    true
  );
  assert.equal(
    doesJobMatchStipends({ stipendMin: 12000, stipendMax: 15000, stipendPeriod: 'Monthly' }, ['30k-plus'], 'articleship'),
    false
  );
  assert.equal(
    doesJobMatchStipends({ stipendMin: 1200000, stipendMax: 1600000, stipendPeriod: 'Per Annum' }, ['10lpa-15lpa'], 'ca-jobs'),
    true
  );
  assert.equal(
    doesJobMatchStipends({ stipendMin: undefined, stipendMax: undefined }, ['disclosed'], 'ca-jobs'),
    false
  );
  console.log('✓ 3. Stipend / Salary range overlap and Disclosed filter verified.');

  // 4. Combined filters + search + pagination
  const combined = filterAndSortJobs(testDataset, {
    category: 'articleship',
    cities: ['Mumbai'],
    domains: ['Indirect Tax (GST)'],
    stipends: ['10k-20k'],
    query: 'GST',
  });
  assert.equal(combined.length, 1);
  assert.equal(combined[0].id, 'ext-1');

  const paged = paginateJobs(testDataset.filter((j) => j.status === 'Published'), 2, 4);
  assert.equal(paged.currentPage, 2);
  assert.equal(paged.items.length, 4);
  console.log('✓ 4. Combined filters, keyword search, and pagination math verified.');

  // 5. Real production jobs dataset check (300 jobs)
  if (realJobs && realJobs.length > 0) {
    const mumbaiArt = filterAndSortJobs(realJobs, {
      category: 'articleship',
      cities: ['Mumbai'],
      domains: ['Statutory Audit & Assurance'],
    });
    assert.ok(mumbaiArt.length > 0, 'Expected Mumbai Statutory Audit articleship jobs in live dataset');

    const gurugramJobs = filterAndSortJobs(realJobs, {
      cities: ['Gurugram'],
    });
    assert.ok(gurugramJobs.length > 0, 'Expected Gurugram/Gurgaon jobs in live dataset');

    const disclosedIT = filterAndSortJobs(realJobs, {
      category: 'industrial-training',
      stipends: ['disclosed'],
    });
    assert.ok(disclosedIT.length > 0, 'Expected disclosed industrial training stipends in live dataset');

    const availCities = getAvailableCities(realJobs, 'all');
    const availDomains = getAvailableDomains(realJobs, 'articleship');
    assert.ok(availCities.includes('Mumbai') && availCities.includes('Gurugram'));
    assert.ok(availDomains.includes('Statutory Audit & Assurance'));
    console.log(`✓ 5. Verified against ${realJobs.length} real production jobs (Mumbai Audit Articleship: ${mumbaiArt.length}, Gurugram: ${gurugramJobs.length}, Disclosed IT: ${disclosedIT.length}).`);
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Preview server failed to start in time');
}

async function runBrowserTests(realJobs) {
  console.log('\n=== PART B: END-TO-END BROWSER TESTS (DESKTOP + MOBILE) ===');

  const viteBin = path.join(__dirname, 'client', 'node_modules', 'vite', 'bin', 'vite.js');
  const previewProc = spawn(process.execPath, [viteBin, 'preview', '--port', '4175', '--host', '127.0.0.1', '--strictPort'], {
    cwd: path.join(__dirname, 'client'),
    stdio: 'ignore',
  });

  const BASE_URL = 'http://127.0.0.1:4175';
  let browser;

  try {
    await waitForServer(BASE_URL);
    console.log('✓ Local Vite preview server running at ' + BASE_URL);

    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // Intercept /api/jobs to serve live production snapshot locally (read-only) + local test vacancies
    const mockedPayloadJobs = [
      ...(realJobs || []),
      {
        _id: 'internal-test-job-1',
        title: 'Internal Test Articleship Role',
        companyName: 'Internal CA Firm',
        category: 'articleship',
        domain: 'Statutory Audit & Assurance',
        city: 'Mumbai',
        workMode: 'On-site',
        stipendMin: 15000,
        stipendMax: 20000,
        stipendPeriod: 'Monthly',
        eligibility: 'CA Inter Both Groups',
        description: 'Test internal vacancy for verifying zero resume fields in ApplicationModal.',
        status: 'Published',
        applicationMethod: 'internal',
        createdAt: '2026-12-07T00:00:00Z',
      },
      {
        _id: 'external-gform-test-1',
        title: 'Google Form Test Industrial Training',
        companyName: 'External Corp',
        category: 'industrial-training',
        domain: 'Corporate Finance',
        city: 'Delhi',
        workMode: 'Hybrid',
        stipendMin: 30000,
        stipendMax: 40000,
        stipendPeriod: 'Monthly',
        eligibility: 'CA Finalist',
        description: 'Test Google Form vacancy redirect.',
        status: 'Published',
        applicationMethod: 'external',
        applicationLink: 'https://docs.google.com/forms/d/e/test-form/viewform',
        createdAt: '2026-12-07T01:00:00Z',
      },
    ];

    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('/api/jobs/category-stats')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            stats: {
              articleship: { activeOpenings: 144, applicationsSubmitted: 10 },
              'industrial-training': { activeOpenings: 59, applicationsSubmitted: 5 },
              'ca-jobs': { activeOpenings: 97, applicationsSubmitted: 8 },
            },
          }),
        });
      }
      if (url.includes('/api/jobs/internal-test-job-1')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            job: mockedPayloadJobs.find((j) => j._id === 'internal-test-job-1'),
          }),
        });
      }
      if (url.includes('/api/jobs/external-gform-test-1')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            job: mockedPayloadJobs.find((j) => j._id === 'external-gform-test-1'),
          }),
        });
      }
      if (url.endsWith('/api/jobs') || url.includes('/api/jobs?')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            count: mockedPayloadJobs.length,
            jobs: mockedPayloadJobs,
          }),
        });
      }
      return req.continue();
    });

    // TEST 1: Desktop Home SearchBar routing ("All Categories" -> /jobs)
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle0' });
    await page.click('form button[type="submit"]');
    await page.waitForFunction(() => window.location.pathname === '/jobs');
    console.log('✓ Test 1: SearchBar "All Categories" routes correctly to /jobs.');

    // TEST 2: Verify only 4 simplified filter sections & pagination on /jobs
    await page.waitForSelector('aside');
    const sidebarText = await page.$eval('aside', (el) => el.innerText);
    assert.ok(sidebarText.includes('1. JOB CATEGORY') || sidebarText.includes('Job Category'));
    assert.ok(sidebarText.includes('2. LOCATION (CITY)') || sidebarText.includes('Location (City)'));
    assert.ok(sidebarText.includes('3. DOMAIN') || sidebarText.includes('Domain'));
    assert.ok(sidebarText.includes('4. STIPEND / SALARY') || sidebarText.includes('Stipend / Salary'));
    assert.ok(!sidebarText.includes('Firm Type'), 'Firm Type clutter should be removed');
    assert.ok(!sidebarText.includes('Work Mode'), 'Work Mode clutter should be removed');
    assert.ok(!sidebarText.includes('Groups Cleared'), 'Groups Cleared clutter should be removed');

    const paginationPresent = await page.$('nav[aria-label="Vacancy pagination"]');
    assert.ok(paginationPresent, 'Pagination controls must render on /jobs');
    console.log('✓ Test 2: Simplified 4-filter sidebar & pagination verified on /jobs.');

    // TEST 3: City filter fixes ?city= (not ?citi=) & dynamic update without page reload
    const mumbaiLabel = await page.evaluateHandle(() => {
      const labels = Array.from(document.querySelectorAll('aside label'));
      return labels.find((l) => l.textContent.trim() === 'Mumbai');
    });
    await mumbaiLabel.click();
    await page.waitForFunction(() => window.location.search.includes('city=Mumbai'));
    assert.ok(!page.url().includes('citi='), 'Broken citi= param must NOT exist');
    const afterCityCount = await page.$$eval('main .grid > div', (els) => els.length);
    assert.ok(afterCityCount > 0 && afterCityCount <= 12, 'Filtered Mumbai page should show 1..12 cards');
    console.log(`✓ Test 3: City filter (?city=Mumbai) works dynamically without reload (${afterCityCount} cards on page 1).`);

    // TEST 4: Combine with Category + Domain + Search + Pagination
    const articleshipRadio = await page.evaluateHandle(() => {
      const labels = Array.from(document.querySelectorAll('aside label'));
      return labels.find((l) => l.textContent.trim() === 'Articleship');
    });
    await articleshipRadio.click();
    await page.waitForFunction(() => window.location.pathname === '/articleship' && window.location.search.includes('city=Mumbai'));

    const auditLabel = await page.evaluateHandle(() => {
      const labels = Array.from(document.querySelectorAll('aside label'));
      return labels.find((l) => l.textContent.trim() === 'Statutory Audit & Assurance');
    });
    await auditLabel.click();
    await page.waitForFunction(() => window.location.search.includes('domain='));

    // Pagination Next test (if multiple pages exist) or search test
    const nextBtn = await page.$('nav[aria-label="Vacancy pagination"] button:last-child');
    if (nextBtn) {
      const isDisabled = await page.evaluate((b) => b.disabled, nextBtn);
      if (!isDisabled) {
        await nextBtn.click();
        await page.waitForFunction(() => window.location.search.includes('page=2'));
        console.log('✓ Test 4a: Pagination Next button works with applied filters (?page=2).');
      }
    }

    // TEST 4b: Stipend filter + Search combined with filters
    const stipendLabel = await page.evaluateHandle(() => {
      const labels = Array.from(document.querySelectorAll('aside label'));
      return labels.find((l) => l.textContent.includes('Stipend Disclosed'));
    });
    await stipendLabel.click();
    await page.waitForFunction(() => window.location.search.includes('stipend=disclosed'));

    // Search combined with filters resets page back to 1
    await page.type('input[aria-label="Search vacancies"]', 'Audit');
    await page.waitForFunction(() => window.location.search.includes('q=Audit') && !window.location.search.includes('page=2'));
    console.log('✓ Test 4b: Combined Category + City + Domain + Stipend + Search filters work and reset to page 1.');

    // TEST 5: Reset Filters + Quick Search slug matching (/articleship?domain=statutory-audit)
    const resetBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Reset Filters'));
    });
    await resetBtn.click();
    await page.waitForFunction(() => window.location.pathname === '/jobs' && window.location.search === '');

    await page.goto(`${BASE_URL}/articleship?domain=statutory-audit`, { waitUntil: 'networkidle0' });
    const slugDomainCount = await page.$$eval('main .grid > div', (els) => els.length);
    assert.ok(slugDomainCount > 0, 'Home quick search ?domain=statutory-audit must return matching vacancies');
    console.log(`✓ Test 5: Reset Filters verified & slug URL ?domain=statutory-audit returned ${slugDomainCount} vacancies.`);

    // TEST 6: Mobile Responsiveness & Mobile Filter Drawer (390x844)
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/articleship`, { waitUntil: 'networkidle0' });
    const mobileFilterBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Filters'));
    });
    await mobileFilterBtn.click();
    await page.waitForFunction(() => document.body.innerText.includes('Filter Vacancies'));
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    assert.equal(hasOverflow, false, 'Mobile layout should not have horizontal overflow');
    console.log('✓ Test 6: Mobile filter drawer & responsive layout verified without overflow.');

    // TEST 7: External Apply Now Direct Redirection (Google Form & LinkedIn)
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/jobs/external-gform-test-1`, { waitUntil: 'networkidle0' });
    const applyHref = await page.$eval('a[href*="docs.google.com/forms"]', (el) => ({
      href: el.getAttribute('href'),
      target: el.getAttribute('target'),
      text: el.innerText.trim(),
    }));
    assert.equal(applyHref.href, 'https://docs.google.com/forms/d/e/test-form/viewform');
    assert.equal(applyHref.target, '_blank');
    assert.ok(applyHref.text.includes('Apply Now'), 'External link button should display Apply Now');
    const detailText = await page.$eval('body', (el) => el.innerText);
    assert.ok(!/upload.*resume|attach.*resume|replace resume/i.test(detailText), 'No resume upload prompts on external job');
    console.log('✓ Test 7: External Apply Now redirects directly to Google Form/external link without resume requirements.');

    // TEST 8: Internal Application Modal has ZERO resume fields or prompts
    await page.evaluate(() => {
      localStorage.setItem(
        'ca_setu_user',
        JSON.stringify({
          id: 'usr-student-1',
          name: 'Test Student',
          email: 'test@student.com',
          role: 'student',
          caStage: 'Final',
          groupsCleared: 'Both Groups',
          privacyConsent: { accepted: true, version: '1.1' },
          termsConsent: { accepted: true, version: '1.1' },
        })
      );
      localStorage.setItem('ca_setu_token', 'test-token');
    });
    await page.goto(`${BASE_URL}/jobs/internal-test-job-1`, { waitUntil: 'networkidle0' });
    const applyInternalBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Apply on CA Dwar'));
    });
    await applyInternalBtn.click();
    await page.waitForFunction(() => document.body.innerText.includes('Submit Application'));
    const modalContent = await page.evaluate(() => document.body.innerText);
    assert.ok(!/Resume Status|Resume Link|No resume on file|Attach.*resume/i.test(modalContent), 'ApplicationModal must NOT contain resume fields');
    console.log('✓ Test 8: ApplicationModal confirmed free of all resume upload/link fields.');

    // TEST 9: Student Profile has ZERO resume upload box or file input
    await page.goto(`${BASE_URL}/student/profile`, { waitUntil: 'networkidle0' });
    const fileInputCount = await page.$$eval('input[type="file"]', (els) => els.length);
    const profileText = await page.$eval('body', (el) => el.innerText);
    assert.equal(fileInputCount, 0, 'Student Profile must have 0 file upload inputs');
    assert.ok(!/Replace Resume|Resume Attachment/i.test(profileText), 'Student Profile must not prompt for resume');
    console.log('✓ Test 9: Student Profile has 0 resume upload inputs or resume prompts.');

    // TEST 10: Registration (Student & Employer toggle), Login, Employer Post Job routes remain healthy
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle0' });
    assert.equal(await page.$$eval('input[type="file"]', (els) => els.length), 0, 'Register must not require file upload');
    const empTabBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Corporate Employer'));
    });
    await empTabBtn.click();
    await page.waitForFunction(() => document.body.textContent.includes('ICAI Firm Registration Number'));

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' });
    assert.ok(await page.$eval('body', (el) => el.innerText.trim().length) > 100, 'Expected login content');

    await page.evaluate(() => {
      localStorage.setItem(
        'ca_setu_user',
        JSON.stringify({
          id: 'usr-employer-1',
          name: 'Test Firm',
          email: 'firm@test.com',
          role: 'employer',
          companyId: 'comp-1',
          privacyConsent: { accepted: true, version: '1.1' },
          termsConsent: { accepted: true, version: '1.1' },
        })
      );
      localStorage.setItem('ca_setu_token', 'test-employer-token');
    });
    await page.goto(`${BASE_URL}/employer/post-job`, { waitUntil: 'networkidle0' });
    const postJobText = await page.$eval('body', (el) => el.textContent);
    assert.ok(postJobText.includes('Application Method'), 'Expected Employer Post Job form to render');
    assert.ok(!/uploaded resume/i.test(postJobText), 'Employer Post Job must not mention uploaded resume');
    console.log('✓ Test 10: Student/Employer Register, Login, and Employer Post Job routes verified cleanly.');

    assert.equal(consoleErrors.length, 0, `Unexpected page errors: ${consoleErrors.join('; ')}`);
    console.log('\n🎉 ALL UNIT AND E2E BROWSER TESTS PASSED WITH 0 ERRORS!');
  } finally {
    if (browser) await browser.close();
    previewProc.kill('SIGTERM');
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', previewProc.pid, '/f', '/t']);
    }
  }
}

async function main() {
  let realJobs = [];
  try {
    const res = await fetch('https://www.cadwar.in/api/jobs');
    const data = await res.json();
    if (data?.jobs) realJobs = data.jobs;
  } catch (e) {
    console.warn('Could not fetch live production jobs snapshot; using mock fallback:', e.message);
  }

  runUnitTests(realJobs);
  await runBrowserTests(realJobs);
}

main().catch((err) => {
  console.error('❌ Test failure:', err);
  process.exit(1);
});
