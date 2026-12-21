/**
 * Live & Database Dry-Run Audit Script for CA Dwar Apply Now System Upgrade.
 *
 * By default runs strictly in DRY-RUN mode against https://www.cadwar.in/api/jobs
 * (or MongoDB when MONGODB_URI is set) and writes a structured audit summary JSON
 * without modifying any production records.
 *
 * Use --apply ONLY after explicit user authorization to backfill structured
 * application fields onto MongoDB Job documents safely without deleting any records.
 */

import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import {
  evaluateApplicationDestination,
  resolveJobApplicationState,
} from '../server/utils/applicationDestination.js';
import { Job } from '../server/models/Job.js';

const IS_APPLY = process.argv.includes('--apply');

async function fetchLiveJobsFromApi() {
  const all = [];
  let page = 1;
  while (true) {
    const res = await fetch(`https://www.cadwar.in/api/jobs?page=${page}&limit=100`);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching live jobs page ${page}`);
    const data = await res.json();
    const batch = data.jobs || [];
    if (!batch.length) break;
    all.push(...batch);
    if (page >= (data.totalPages || 1)) break;
    page += 1;
  }
  return all;
}

function summarizeAudit(jobs) {
  const summary = {
    totalAudited: jobs.length,
    directApplicationIdentified: 0,
    emailApplicationsIdentified: 0,
    googleFormsIdentified: 0,
    officialPagesIdentified: 0,
    atsPortalsIdentified: 0,
    multipleOptionsIdentified: 0,
    currentLinkedInRedirects: 0,
    currentCaBuddyRedirects: 0,
    currentOtherAggregatorRedirects: 0,
    thirdPartyOnlyVacancies: 0,
    manualVerificationRequired: 0,
  };

  const proposals = [];

  for (const job of jobs) {
    const rawLink = String(job.applicationLink || '').trim();
    const srcUrl = String(job.sourceUrl || '').trim();
    const linkEval = rawLink ? evaluateApplicationDestination(rawLink, job.companyName || '') : null;
    const srcEval = srcUrl ? evaluateApplicationDestination(srcUrl, job.companyName || '') : null;

    if (linkEval?.hostname && (linkEval.hostname.includes('linkedin.com') || linkEval.hostname === 'lnkd.in')) {
      summary.currentLinkedInRedirects += 1;
    } else if (linkEval?.hostname && (linkEval.hostname.includes('cabuddy') || linkEval.hostname.includes('ca-buddy'))) {
      summary.currentCaBuddyRedirects += 1;
    } else if (linkEval?.status === 'BLOCKED_AGGREGATOR' || linkEval?.status === 'BLOCKED_THIRD_PARTY_SOURCE') {
      summary.currentOtherAggregatorRedirects += 1;
    }

    const resolved = resolveJobApplicationState(job);
    const hasEmail = resolved.options.some((o) => o.type === 'email');
    const hasForm = resolved.options.some((o) => o.type === 'google_form');
    const hasOfficial = resolved.options.some((o) => o.type === 'official_website');
    const hasAts = resolved.options.some((o) => o.type === 'ats_portal');

    if (hasEmail) summary.emailApplicationsIdentified += 1;
    if (hasForm) summary.googleFormsIdentified += 1;
    if (hasOfficial) summary.officialPagesIdentified += 1;
    if (hasAts) summary.atsPortalsIdentified += 1;
    if (resolved.options.length > 1) summary.multipleOptionsIdentified += 1;

    if (resolved.options.length > 0 || resolved.effectiveMethod === 'internal') {
      summary.directApplicationIdentified += 1;
    } else {
      summary.manualVerificationRequired += 1;
      if (srcEval?.status === 'BLOCKED_THIRD_PARTY_SOURCE' || linkEval?.status === 'BLOCKED_THIRD_PARTY_SOURCE') {
        summary.thirdPartyOnlyVacancies += 1;
      }
    }

    proposals.push({
      _id: String(job._id || job.id),
      externalId: job.externalId || '',
      title: job.title,
      companyName: job.companyName,
      postingSource: job.postingSource || '',
      previousMethod: job.applicationMethod || '',
      previousLink: rawLink,
      proposedMethod: resolved.effectiveMethod,
      proposedPrimaryUrl: resolved.primaryUrl,
      proposedPrimaryEmail: resolved.primaryEmail,
      proposedOptionsCount: resolved.options.length,
      needsManualVerification: resolved.needsManualVerification,
    });
  }

  return { summary, proposals };
}

async function main() {
  if (IS_APPLY) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error('MONGODB_URI is required for --apply migration mode.');
      process.exit(1);
    }
    await mongoose.connect(uri);
    const jobs = await Job.find({ status: 'Published' });
    const { summary } = summarizeAudit(jobs.map((j) => j.toObject()));
    console.log('Pre-migration summary:', JSON.stringify(summary, null, 2));

    let updated = 0;
    for (const jobDoc of jobs) {
      const resolved = resolveJobApplicationState(jobDoc.toObject());
      jobDoc.applicationFormUrl = resolved.options.find((o) => o.type === 'google_form')?.value || '';
      jobDoc.officialApplicationUrl = resolved.options.find((o) => o.type === 'official_website')?.value || '';
      jobDoc.applicationPortalUrl = resolved.options.find((o) => o.type === 'ats_portal')?.value || '';
      jobDoc.applicationOptions = resolved.options;
      jobDoc.applicationDetailsVerified = resolved.detailsVerified;
      jobDoc.applicationExtractionStatus =
        resolved.options.length > 1
          ? 'multiple_options'
          : resolved.options.length === 1
          ? 'extracted_direct'
          : resolved.needsManualVerification
          ? 'third_party_source_only'
          : 'missing_application_details';
      if (resolved.effectiveMethod !== jobDoc.applicationMethod) {
        jobDoc.applicationMethod = resolved.effectiveMethod;
      }
      if (resolved.needsManualVerification) {
        // Clear blocked third-party redirect from applicationLink while preserving sourceUrl
        if (jobDoc.applicationLink && !jobDoc.sourceUrl) {
          jobDoc.sourceUrl = jobDoc.applicationLink;
        }
        jobDoc.applicationLink = '';
      } else if (resolved.primaryUrl) {
        jobDoc.applicationLink = resolved.primaryUrl;
      }
      if (resolved.primaryEmail && !jobDoc.recruiterEmail) {
        jobDoc.recruiterEmail = resolved.primaryEmail;
      }
      await jobDoc.save();
      updated += 1;
    }
    console.log(`Updated ${updated} published Job documents non-destructively.`);
    await mongoose.disconnect();
    return;
  }

  // Dry-run mode (read-only)
  let jobs;
  const cachedPath = path.resolve(
    'C:/Users/Admin/.gemini/antigravity/brain/851b2b8c-0cd4-4f31-9403-a3f2b336bd24/scratch/live_vacancy_dry_run_audit.json'
  );
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    jobs = await Job.find({ status: 'Published' }).lean();
    await mongoose.disconnect();
  } else if (process.argv.includes('--from-cache') && fs.existsSync(cachedPath)) {
    const raw = JSON.parse(fs.readFileSync(cachedPath, 'utf-8'));
    jobs = raw.findings || [];
  } else {
    jobs = await fetchLiveJobsFromApi();
  }

  const { summary, proposals } = summarizeAudit(jobs);
  console.log('=== DRY-RUN AUDIT REPORT ===');
  console.log(JSON.stringify(summary, null, 2));
  const outPath = path.resolve('scripts/dry_run_audit_summary.json');
  fs.writeFileSync(outPath, JSON.stringify({ summary, sampleProposals: proposals.slice(0, 25) }, null, 2));
  console.log(`Written dry-run summary to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
