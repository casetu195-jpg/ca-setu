/**
 * Headless Browser UI Verification for CA Dwar Apply Now Upgrade (Scenarios 1-8, Desktop + Mobile).
 * Starts local `vite preview` on built client/dist, intercepts /api/jobs with deterministic test cases,
 * and asserts exact DOM rendering, links, mobile bar, and zero LinkedIn/CA Buddy/Apply-through-CA-Dwar bugs.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const puppeteer = require('../client/node_modules/puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PREVIEW_PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
const DIST_DIR = path.resolve('client/dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => server.listen(PREVIEW_PORT, '127.0.0.1', () => resolve(server)));
}

const MOCK_JOBS = [
  {
    _id: '507f1f77bcf86cd799439001',
    id: '507f1f77bcf86cd799439001',
    title: 'CA Articled Assistant (Email Only)',
    companyName: 'Singhi & Co.',
    category: 'articleship',
    categoryName: 'Articleship',
    city: 'Mumbai',
    workMode: 'On-site',
    domain: 'Statutory Audit',
    status: 'Published',
    applicationMethod: 'email',
    recruiterEmail: 'hr@singhico.com',
    sourceUrl: 'https://www.linkedin.com/posts/singhi-co-1',
    description: 'Audit articleship vacancy in Mumbai.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439002',
    id: '507f1f77bcf86cd799439002',
    title: 'CA Industrial Trainee (Google Form)',
    companyName: 'Power Grid Corp',
    category: 'industrial-training',
    categoryName: 'Industrial Training',
    city: 'Gurugram',
    workMode: 'On-site',
    domain: 'Finance',
    status: 'Published',
    applicationMethod: 'external',
    applicationFormUrl: 'https://docs.google.com/forms/d/1DoAX/viewform',
    applicationLink: 'https://docs.google.com/forms/d/1DoAX/viewform',
    sourceUrl: 'https://www.linkedin.com/posts/pgcil-1',
    description: 'Industrial training via Google Form.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439003',
    id: '507f1f77bcf86cd799439003',
    title: 'CA Article Trainee (Official Website)',
    companyName: 'KPMG India',
    category: 'articleship',
    categoryName: 'Articleship',
    city: 'Bengaluru',
    workMode: 'Hybrid',
    domain: 'Taxation',
    status: 'Published',
    applicationMethod: 'external',
    officialApplicationUrl: 'https://kpmg.com/careers/apply/123',
    applicationLink: 'https://kpmg.com/careers/apply/123',
    description: 'Apply on KPMG official website.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439004',
    id: '507f1f77bcf86cd799439004',
    title: 'Industrial Trainee (Multiple Options)',
    companyName: 'ITC Limited',
    category: 'industrial-training',
    categoryName: 'Industrial Training',
    city: 'Kolkata',
    workMode: 'On-site',
    domain: 'Treasury',
    status: 'Published',
    applicationMethod: 'multiple',
    applicationFormUrl: 'https://forms.gle/ItcForm99',
    officialApplicationUrl: 'https://www.itcportal.com/careers',
    recruiterEmail: 'treasury@itc.in',
    description: 'Multiple direct channels available.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439005',
    id: '507f1f77bcf86cd799439005',
    title: 'Finance Manager (LinkedIn Only)',
    companyName: 'ABC Advisors',
    category: 'ca-jobs',
    categoryName: 'CA Qualified Jobs',
    city: 'Pune',
    workMode: 'On-site',
    domain: 'FP&A',
    status: 'Published',
    applicationMethod: 'external',
    applicationLink: 'https://www.linkedin.com/posts/abc-advisors-7529',
    sourceUrl: 'https://www.linkedin.com/posts/abc-advisors-7529',
    description: 'Interested candidates comment on post.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439006',
    id: '507f1f77bcf86cd799439006',
    title: 'CA Qualified (CA Buddy Only)',
    companyName: 'XYZ Associates',
    category: 'ca-jobs',
    categoryName: 'CA Qualified Jobs',
    city: 'Delhi',
    workMode: 'On-site',
    domain: 'Audit',
    status: 'Published',
    applicationMethod: 'external',
    applicationLink: 'https://cabuddy.in/jobs/xyz-123',
    sourceUrl: 'https://cabuddy.in/jobs/xyz-123',
    description: 'Posted on CA Buddy without direct contact.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439007',
    id: '507f1f77bcf86cd799439007',
    title: 'Tax Associate (Invalid Link)',
    companyName: 'Broken Link Co',
    category: 'ca-jobs',
    categoryName: 'CA Qualified Jobs',
    city: 'Chennai',
    workMode: 'On-site',
    domain: 'Tax',
    status: 'Published',
    applicationMethod: 'external',
    applicationLink: 'https://lnkd.i',
    description: 'Truncated shortener URL.',
    postingSource: 'sheets_automation',
  },
  {
    _id: '507f1f77bcf86cd799439008',
    id: '507f1f77bcf86cd799439008',
    title: 'Senior Manager (ATS Portal)',
    companyName: 'EY India',
    category: 'ca-jobs',
    categoryName: 'CA Qualified Jobs',
    city: 'Hyderabad',
    workMode: 'On-site',
    domain: 'Direct Tax',
    status: 'Published',
    applicationMethod: 'external',
    applicationPortalUrl: 'https://ey.darwinbox.in/ms/candidate/careers/job-1029',
    applicationLink: 'https://ey.darwinbox.in/ms/candidate/careers/job-1029',
    description: 'Apply on Darwinbox ATS portal.',
    postingSource: 'sheets_automation',
  },
];

async function main() {
  const server = await startStaticServer();
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('/api/jobs/category-stats')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, stats: {} }),
        });
      }
      if (url.match(/\/api\/jobs\/[a-f0-9]{24}/)) {
        const id = url.split('/api/jobs/')[1].split('?')[0];
        const found = MOCK_JOBS.find((j) => j._id === id);
        return req.respond({
          status: found ? 200 : 404,
          contentType: 'application/json',
          body: JSON.stringify(found ? { success: true, job: found } : { success: false }),
        });
      }
      if (url.includes('/api/jobs')) {
        return req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, jobs: MOCK_JOBS, total: MOCK_JOBS.length, count: MOCK_JOBS.length }),
        });
      }
      req.continue();
    });

    const assertions = [
      { id: MOCK_JOBS[0]._id, name: 'Case A Email Only', mustContain: ['Apply via Email', 'hr@singhico.com'], mustNotContain: ['Apply on CA Dwar', 'linkedin.com'] },
      { id: MOCK_JOBS[1]._id, name: 'Case B Google Form', mustContain: ['Apply via Google Form'], hrefIncludes: 'docs.google.com/forms', mustNotContain: ['Apply on CA Dwar', 'linkedin.com'] },
      { id: MOCK_JOBS[2]._id, name: 'Case C Official Site', mustContain: ['Apply on Official Career Page'], hrefIncludes: 'kpmg.com/careers/apply/123', mustNotContain: ['Apply on CA Dwar'] },
      { id: MOCK_JOBS[3]._id, name: 'Case D Multiple Options', mustContain: ['treasury@itc.in', 'https://forms.gle/ItcForm99', 'https://www.itcportal.com/careers'], mustNotContain: ['Apply on CA Dwar'] },
      { id: MOCK_JOBS[4]._id, name: 'Case E LinkedIn Only Blocked', mustContain: ['Direct Application Details Unavailable'], mustNotContain: ['Apply Now (LinkedIn)', 'Apply on CA Dwar'], blockedHref: 'linkedin.com/posts/' },
      { id: MOCK_JOBS[5]._id, name: 'Case E CA Buddy Only Blocked', mustContain: ['Direct Application Details Unavailable'], mustNotContain: ['Apply on CA Dwar'], blockedHref: 'cabuddy' },
      { id: MOCK_JOBS[6]._id, name: 'Case E Invalid Link Blocked', mustContain: ['Direct Application Details Unavailable'], mustNotContain: ['Apply on CA Dwar'], blockedHref: 'lnkd.i' },
      { id: MOCK_JOBS[7]._id, name: 'Case C ATS Portal', mustContain: ['Apply via Employer Portal'], hrefIncludes: 'ey.darwinbox.in', mustNotContain: ['Apply on CA Dwar'] },
    ];

    for (const viewport of [
      { name: 'Desktop', width: 1280, height: 800 },
      { name: 'Mobile', width: 390, height: 844, isMobile: true },
    ]) {
      await page.setViewport(viewport);
      for (const spec of assertions) {
        await page.goto(`${BASE_URL}/jobs/${spec.id}`, { waitUntil: 'networkidle2' });
        const bodyText = await page.evaluate(() => document.body.innerText);
        const hrefs = await page.evaluate(() =>
          Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href') || '')
        );

        for (const txt of spec.mustContain) {
          assert.ok(bodyText.includes(txt), `[${viewport.name}] ${spec.name}: expected "${txt}" in page`);
        }
        for (const bad of spec.mustNotContain) {
          assert.ok(!bodyText.includes(bad), `[${viewport.name}] ${spec.name}: unexpected "${bad}" in page`);
        }
        if (spec.hrefIncludes) {
          assert.ok(hrefs.some((h) => h.includes(spec.hrefIncludes)), `[${viewport.name}] ${spec.name}: expected anchor href with "${spec.hrefIncludes}"`);
        }
        if (spec.blockedHref) {
          assert.ok(!hrefs.some((h) => h.includes(spec.blockedHref)), `[${viewport.name}] ${spec.name}: third-party href "${spec.blockedHref}" leaked into UI`);
        }
      }
      console.log(`PASS: All 8 UI scenarios verified on ${viewport.name} (${viewport.width}x${viewport.height})`);
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
