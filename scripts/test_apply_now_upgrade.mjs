/**
 * Comprehensive Automated Tests for CA Dwar Apply Now Upgrade (Scenarios 1-8 + Legacy Compatibility + API Controllers).
 * Runs offline without mutating production MongoDB Atlas.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  evaluateApplicationDestination as serverEval,
  resolveJobApplicationState as serverResolve,
} from '../server/utils/applicationDestination.js';
import {
  evaluateApplicationDestination as clientEval,
  resolveJobApplicationState as clientResolve,
} from '../client/src/utils/applicationDestination.js';
import { parseLinkedInPost } from '../client/src/utils/linkedInParser.js';
import { publishJobFromAutomation } from '../server/controllers/automationController.js';
import { trackApplyClick } from '../server/controllers/applyClickController.js';
import { Job } from '../server/models/Job.js';
import { Company } from '../server/models/Company.js';
import { ApplyClick } from '../server/models/ApplyClick.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('Domain & Destination Evaluator blocks LinkedIn non-job URLs, lookalikes, CA Buddy, Google News, aggregators, shorteners, malformed TLDs while allowing LinkedIn /jobs/view/', () => {
  const allowedLinkedInUrls = [
    'https://www.linkedin.com/jobs/view/40129384/',
    'https://linkedin.com/jobs/view/40129384?trk=public_jobs&utm_source=test',
    'https://in.linkedin.com/jobs/view/ca-industrial-trainee-at-kpmg-4494277775',
  ];
  for (const url of allowedLinkedInUrls) {
    const srv = serverEval(url, 'KPMG India');
    const cli = clientEval(url, 'KPMG India');
    assert.equal(srv.isAllowed, true, `Server should allow ${url}`);
    assert.equal(cli.isAllowed, true, `Client should allow ${url}`);
    assert.equal(srv.destinationType, 'ats_portal');
  }

  const blockedUrls = [
    'https://www.linkedin.com/',
    'https://www.linkedin.com/login',
    'https://www.linkedin.com/company/kpmg-india/',
    'https://www.linkedin.com/posts/hiring-ca-123',
    'https://www.linkedin.com/jobs/',
    'https://www.linkedin.com/jobs/search?keywords=CA',
    'https://linkedin.com.fake-example.com/jobs/view/40129384',
    'https://evil-linkedin.com/jobs/view/40129384',
    'https://lnkd.in/dX1234',
    'https://lnkd.i',
    'https://cabuddy.in/jobs/123',
    'https://www.cabuddy.com/articleship/45',
    'https://news.google.com/rss/articles/CBMi123',
    'https://www.naukri.com/job-listings-ca-123',
    'https://www.indeed.com/viewjob?jk=123',
    'https://internshala.com/internship/detail/ca-123',
    'https://www.iimjobs.com/j/ca-123',
    'https://bit.ly/ca-job',
    'javascript:alert(1)',
  ];

  for (const url of blockedUrls) {
    const srv = serverEval(url, 'Test Corp');
    const cli = clientEval(url, 'Test Corp');
    assert.equal(srv.isAllowed, false, `Server should block ${url}`);
    assert.equal(cli.isAllowed, false, `Client should block ${url}`);
  }

  for (const closedUrl of [
    'https://docs.google.com/forms/d/123/closedform',
    'https://careers.company.in/apply/closed',
  ]) {
    const srv = serverEval(closedUrl, 'Test Corp');
    const cli = clientEval(closedUrl, 'Test Corp');
    assert.equal(srv.isAllowed, false);
    assert.equal(cli.isAllowed, false);
    assert.equal(srv.status, 'CLOSED_FORM');
    assert.equal(cli.status, 'CLOSED_FORM');
  }

  for (const unrelatedUrl of [
    'https://linkedinsurance.in/careers/apply',
    'https://linkedinvest.com/jobs/ca',
  ]) {
    const srv = serverEval(unrelatedUrl, 'Employer');
    const cli = clientEval(unrelatedUrl, 'Employer');
    assert.equal(srv.isAllowed, true, `Server should allow unrelated domain ${unrelatedUrl}`);
    assert.equal(cli.isAllowed, true, `Client should allow unrelated domain ${unrelatedUrl}`);
    assert.equal(srv.destinationType, 'official_website');
    assert.equal(cli.destinationType, 'official_website');
  }
});

test('All 8 required Scenarios resolve consistently on both Server and Client', () => {
  // 1. Vacancy with only an email address (Case A)
  const jobEmailOnly = {
    title: 'CA Articled Assistant',
    companyName: 'Singhi & Co.',
    recruiterEmail: 'hr@singhico.com',
    sourceUrl: 'https://www.linkedin.com/posts/singhi-co-123',
    applicationMethod: 'email',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(jobEmailOnly);
    assert.equal(s.caseType, 'A');
    assert.equal(s.effectiveMethod, 'email');
    assert.equal(s.primaryEmail, 'hr@singhico.com');
    assert.equal(s.primaryUrl, '');
    assert.equal(s.needsManualVerification, false);
  }

  // 2. Vacancy with only a Google Form (Case B)
  const jobFormOnly = {
    title: 'CA Industrial Trainee',
    companyName: 'Power Grid',
    applicationFormUrl: 'https://docs.google.com/forms/d/1DoAX/viewform',
    applicationLink: 'https://docs.google.com/forms/d/1DoAX/viewform',
    sourceUrl: 'https://www.linkedin.com/posts/pgcil-456',
    applicationMethod: 'external',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(jobFormOnly);
    assert.equal(s.caseType, 'B');
    assert.equal(s.effectiveMethod, 'external');
    assert.equal(s.options[0].type, 'google_form');
    assert.equal(s.primaryUrl, 'https://docs.google.com/forms/d/1DoAX/viewform');
  }

  // 3. Vacancy with an official company website (Case C)
  const jobOfficial = {
    title: 'CA Articleship',
    companyName: 'KPMG India',
    officialApplicationUrl: 'https://kpmg.com/careers/apply/123',
    applicationLink: 'https://kpmg.com/careers/apply/123',
    applicationMethod: 'external',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(jobOfficial);
    assert.equal(s.caseType, 'C');
    assert.equal(s.effectiveMethod, 'external');
    assert.equal(s.options[0].type, 'official_website');
    assert.equal(s.primaryUrl, 'https://kpmg.com/careers/apply/123');
  }

  // 4. Vacancy with multiple application options (Case D)
  const jobMultiple = {
    title: 'Industrial Trainee',
    companyName: 'Power Grid Corporation',
    applicationFormUrl: 'https://docs.google.com/forms/d/1DoAX/viewform',
    officialApplicationUrl: 'https://www.powergrid.in/careers',
    recruiterEmail: 'careers@powergrid.in',
    applicationMethod: 'multiple',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(jobMultiple);
    assert.equal(s.caseType, 'D');
    assert.equal(s.effectiveMethod, 'multiple');
    assert.equal(s.options.length, 3);
  }

  // 5. Legacy live LinkedIn post without direct application details (Case E)
  const legacyLinkedIn = {
    title: 'Finance Manager',
    companyName: 'ABC Corp',
    applicationMethod: 'external',
    applicationLink: 'https://www.linkedin.com/posts/abc_hiring-activity-7529',
    sourceUrl: 'https://www.linkedin.com/posts/abc_hiring-activity-7529',
    postingSource: 'sheets_automation',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(legacyLinkedIn);
    assert.equal(s.caseType, 'E');
    assert.equal(s.effectiveMethod, 'unavailable');
    assert.equal(s.primaryUrl, '');
    assert.equal(s.options.length, 0);
    assert.equal(s.needsManualVerification, true);
  }

  // 6. CA Buddy post without direct application details (Case E)
  const caBuddyOnly = {
    title: 'CA Qualified Audit',
    companyName: 'XYZ Firm',
    applicationMethod: 'external',
    applicationLink: 'https://cabuddy.in/jobs/ca-xyz',
    sourceUrl: 'https://cabuddy.in/jobs/ca-xyz',
    postingSource: 'sheets_automation',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(caBuddyOnly);
    assert.equal(s.caseType, 'E');
    assert.equal(s.effectiveMethod, 'unavailable');
    assert.equal(s.needsManualVerification, true);
  }

  // 7. Vacancy with missing or invalid application info (Case E)
  const invalidInfo = {
    title: 'Tax Executive',
    companyName: 'Unknown Co',
    applicationMethod: 'external',
    applicationLink: 'https://lnkd.i',
    recruiterEmail: 'not-an-email',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(invalidInfo);
    assert.equal(s.caseType, 'E');
    assert.equal(s.effectiveMethod, 'unavailable');
    assert.equal(s.needsManualVerification, true);
  }

  // 8. Vacancy with an external ATS application portal (Case C)
  const jobAts = {
    title: 'Manager - Tax',
    companyName: 'EY India',
    applicationPortalUrl: 'https://ey.darwinbox.in/ms/candidate/careers/job-10',
    applicationLink: 'https://ey.darwinbox.in/ms/candidate/careers/job-10',
    applicationMethod: 'external',
  };
  for (const fn of [serverResolve, clientResolve]) {
    const s = fn(jobAts);
    assert.equal(s.caseType, 'C');
    assert.equal(s.effectiveMethod, 'external');
    assert.equal(s.options[0].type, 'ats_portal');
    assert.equal(s.primaryUrl, 'https://ey.darwinbox.in/ms/candidate/careers/job-10');
  }
});

test('parseLinkedInPost never falls back applicationLink to LinkedIn sourceUrl', () => {
  const parsedNoLink = parseLinkedInPost(
    'We are hiring CA Articleship Trainee in Mumbai. Comment interested below.',
    'https://www.linkedin.com/posts/demo_hiring-123'
  );
  assert.equal(parsedNoLink.extracted.applicationLink, '');
  assert.equal(parsedNoLink.extracted.applicationMethod, 'internal');

  const parsedWithForm = parseLinkedInPost(
    'Hiring CA Industrial Trainee in Bengaluru. Apply at https://forms.gle/DemoForm123',
    'https://www.linkedin.com/posts/demo_hiring-456'
  );
  assert.equal(parsedWithForm.extracted.applicationLink, 'https://forms.gle/DemoForm123');
  assert.equal(parsedWithForm.extracted.applicationMethod, 'external');
});

test('publishJobFromAutomation stores multi-option channels & rejects LinkedIn-only posts cleanly', async () => {
  const origApiKey = process.env.AUTOMATION_API_KEY;
  process.env.AUTOMATION_API_KEY = 'unit-test-secret-key';

  const origCompanyFindOne = Company.findOne;
  const origCompanyCreate = Company.create;
  const origJobFindOne = Job.findOne;
  const origJobCreate = Job.create;

  let createdPayload = null;

  Company.findOne = async () => ({ _id: '507f1f77bcf86cd799439011', name: 'Deloitte India' });
  Company.create = async (d) => ({ _id: '507f1f77bcf86cd799439011', ...d });
  Job.findOne = async () => null;
  Job.create = async (d) => {
    createdPayload = d;
    return { _id: '507f1f77bcf86cd799439099', ...d };
  };

  try {
    // 1. Multiple options (Google Form + Official Page + Email) preserved together
    const reqMulti = {
      method: 'POST',
      headers: { 'x-api-key': 'unit-test-secret-key' },
      body: {
        vacancyId: 'vac-multi-1',
        jobTitle: 'CA Articled Assistant',
        companyName: 'Deloitte India',
        category: 'articleship',
        location: 'Mumbai',
        approvalStatus: 'Approved',
        verificationStatus: 'Verified',
        duplicateCheck: 'No Duplicate',
        originalSourceUrl: 'https://www.linkedin.com/posts/deloitte-multi-1',
        applicationFormUrl: 'https://forms.gle/DeloitteForm',
        officialApplicationUrl: 'https://careers.deloitte.com/jobs/1',
        contactDetails: 'careers@deloitte.com',
      },
    };
    const resMulti = createMockRes();
    await publishJobFromAutomation(reqMulti, resMulti, (err) => { throw err; });

    assert.equal(resMulti.statusCode, 201);
    assert.equal(resMulti.body.success, true);
    assert.equal(createdPayload.applicationMethod, 'multiple');
    assert.equal(createdPayload.applicationFormUrl, 'https://forms.gle/DeloitteForm');
    assert.equal(createdPayload.officialApplicationUrl, 'https://careers.deloitte.com/jobs/1');
    assert.equal(createdPayload.recruiterEmail, 'careers@deloitte.com');
    assert.equal(createdPayload.sourceUrl, 'https://www.linkedin.com/posts/deloitte-multi-1');
    assert.equal(createdPayload.applicationOptions.length, 3);

    // 2. LinkedIn-only without email rejected with 400
    const reqLinkedInOnly = {
      method: 'POST',
      headers: { 'x-api-key': 'unit-test-secret-key' },
      body: {
        vacancyId: 'vac-li-only',
        jobTitle: 'Finance Manager',
        companyName: 'Test Co',
        category: 'ca-jobs',
        approvalStatus: 'Approved',
        verificationStatus: 'Verified',
        duplicateCheck: 'No Duplicate',
        originalSourceUrl: 'https://www.linkedin.com/posts/test-1',
        applicationUrl: 'https://www.linkedin.com/posts/test-1',
      },
    };
    const resLi = createMockRes();
    await publishJobFromAutomation(reqLinkedInOnly, resLi, (err) => { throw err; });
    assert.equal(resLi.statusCode, 400);
    assert.equal(resLi.body.success, false);
    assert.match(resLi.body.message, /Third-party post URLs/i);
  } finally {
    process.env.AUTOMATION_API_KEY = origApiKey;
    Company.findOne = origCompanyFindOne;
    Company.create = origCompanyCreate;
    Job.findOne = origJobFindOne;
    Job.create = origJobCreate;
  }
});

test('trackApplyClick handles email mailto subject, multiple options selection, and blocks legacy LinkedIn redirect', async () => {
  const origJobFindById = Job.findById;
  const origJobFindOneAndUpdate = Job.findOneAndUpdate;
  const origClickFindOne = ApplyClick.findOne;
  const origClickCreate = ApplyClick.create;

  let currentMockJob = null;
  Job.findById = () => ({
    populate: async () => currentMockJob,
  });
  Job.findOneAndUpdate = () => ({
    select: async () => ({ applicantCount: 1 }),
  });
  ApplyClick.findOne = async () => null;
  ApplyClick.create = async (doc) => ({ _id: '507f1f77bcf86cd799439055', ...doc });

  try {
    // 1. Legacy LinkedIn-only job must be blocked cleanly (never redirected to LinkedIn!)
    currentMockJob = {
      _id: '507f1f77bcf86cd799439012',
      title: 'FP&A Associate',
      companyName: 'Test Ltd',
      category: 'ca-jobs',
      status: 'Published',
      applicationMethod: 'external',
      applicationLink: 'https://www.linkedin.com/posts/legacy-1',
      sourceUrl: 'https://www.linkedin.com/posts/legacy-1',
      postingSource: 'sheets_automation',
    };
    const resBlocked = createMockRes();
    await trackApplyClick(
      {
        params: { id: '507f1f77bcf86cd799439012' },
        body: { idempotencyKey: 'clk_test_12345678', actionChannel: 'external_link' },
      },
      resBlocked,
      (e) => { throw e; }
    );
    assert.equal(resBlocked.statusCode, 400);
    assert.match(resBlocked.body.message, /unavailable/i);

    // 2. Email mailto resolves with prefilled subject
    currentMockJob = {
      _id: '507f1f77bcf86cd799439013',
      title: 'Audit Article',
      companyName: 'BDO India',
      category: 'articleship',
      status: 'Published',
      applicationMethod: 'email',
      recruiterEmail: 'careers@bdo.in',
    };
    const resEmail = createMockRes();
    await trackApplyClick(
      {
        params: { id: '507f1f77bcf86cd799439013' },
        body: { idempotencyKey: 'clk_email_12345678', actionChannel: 'email_mailto' },
      },
      resEmail,
      (e) => { throw e; }
    );
    assert.equal(resEmail.statusCode, 201);
    assert.ok(resEmail.body.redirectUrl.startsWith('mailto:careers@bdo.in?subject='));

    // 3. Multiple options: choosing secondary official website returns exact destination & destinationType
    currentMockJob = {
      _id: '507f1f77bcf86cd799439014',
      title: 'Industrial Trainee',
      companyName: 'ITC Limited',
      category: 'industrial-training',
      status: 'Published',
      applicationMethod: 'multiple',
      applicationFormUrl: 'https://forms.gle/ItcForm123',
      officialApplicationUrl: 'https://www.itcportal.com/careers',
      recruiterEmail: 'campus@itc.in',
    };
    const resMultiChoice = createMockRes();
    await trackApplyClick(
      {
        params: { id: '507f1f77bcf86cd799439014' },
        body: {
          idempotencyKey: 'clk_multi_12345678',
          actionChannel: 'external_link',
          destinationUrl: 'https://www.itcportal.com/careers',
        },
      },
      resMultiChoice,
      (e) => { throw e; }
    );
    assert.equal(resMultiChoice.statusCode, 201);
    assert.equal(resMultiChoice.body.redirectUrl, 'https://www.itcportal.com/careers');
    assert.equal(resMultiChoice.body.click.destinationType, 'official_website');

    // 4. Genuine LinkedIn job posting URL increments applicantCount before redirect
    currentMockJob = {
      _id: '507f1f77bcf86cd799439015',
      title: 'CA Articleship Trainee',
      companyName: 'KPMG India',
      category: 'articleship',
      status: 'Published',
      applicationMethod: 'external',
      applicationPortalUrl: 'https://www.linkedin.com/jobs/view/40129384/?trk=public_jobs&utm_source=test',
      applicationLink: 'https://www.linkedin.com/jobs/view/40129384/?trk=public_jobs&utm_source=test',
    };
    const resLiJob = createMockRes();
    await trackApplyClick(
      {
        params: { id: '507f1f77bcf86cd799439015' },
        body: {
          idempotencyKey: 'clk_lijob_12345678',
          actionChannel: 'external_link',
        },
      },
      resLiJob,
      (e) => { throw e; }
    );
    assert.equal(resLiJob.statusCode, 201);
    assert.equal(resLiJob.body.applicantCount, 1);
    assert.equal(resLiJob.body.click.destinationType, 'ats_portal');
    assert.equal(
      resLiJob.body.redirectUrl,
      'https://www.linkedin.com/jobs/view/40129384/?trk=public_jobs&utm_source=test'
    );
  } finally {
    Job.findById = origJobFindById;
    Job.findOneAndUpdate = origJobFindOneAndUpdate;
    ApplyClick.findOne = origClickFindOne;
    ApplyClick.create = origClickCreate;
  }
});
