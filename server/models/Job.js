import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      index: true,
    },
    companyName: {
      type: String,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide job title'],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['articleship', 'industrial-training', 'ca-jobs'],
      required: true,
      index: true,
    },
    categoryName: String,
    domain: {
      type: String,
      required: true,
      index: true,
    },
    city: {
      type: String,
      required: true,
      index: true,
    },
    workMode: {
      type: String,
      enum: ['On-site', 'Hybrid', 'Remote'],
      default: 'On-site',
      required: true,
    },
    stipendMin: {
      type: Number,
    },
    stipendMax: {
      type: Number,
    },
    stipendPeriod: {
      type: String,
      enum: ['Monthly', 'Per Annum'],
      default: 'Monthly',
    },
    openVacancies: {
      type: Number,
      default: 1,
      min: 1,
    },
    requiredGroups: {
      type: String,
      enum: ['Both Groups', 'Group 1', 'Group 2', 'Either Group'],
      default: 'Both Groups',
      required: true,
    },
    attempts: {
      type: String,
      default: 'Any',
    },
    eligibility: {
      type: String,
      required: true,
    },
    deadline: {
      type: String,
      default: '15 days left',
    },
    description: {
      type: String,
      required: true,
    },
    responsibilities: [String],
    whatYouWillLearn: [String],
    requiredSkills: [String],
    preferredSkills: [String],
    status: {
      type: String,
      enum: ['Draft', 'Pending Review', 'Published', 'Paused', 'Closed', 'Rejected'],
      default: 'Draft',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    applicantCount: {
      type: Number,
      default: 0,
    },
    postedTime: {
      type: String,
      default: 'Recently',
    },
    applicationMethod: {
      type: String,
      enum: ['external', 'email', 'internal', 'multiple', 'unavailable'],
      index: true,
    },
    applicationLink: {
      type: String,
      trim: true,
    },
    applicationFormUrl: {
      type: String,
      trim: true,
    },
    officialApplicationUrl: {
      type: String,
      trim: true,
    },
    applicationPortalUrl: {
      type: String,
      trim: true,
    },
    applicationOptions: {
      type: [
        {
          type: {
            type: String,
            enum: ['email', 'google_form', 'official_website', 'ats_portal'],
            required: true,
          },
          value: {
            type: String,
            trim: true,
            required: true,
          },
          label: {
            type: String,
            trim: true,
            default: '',
          },
        },
      ],
      default: [],
    },
    applicationDetailsVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    applicationExtractionStatus: {
      type: String,
      trim: true,
      default: '',
    },
    recruiterEmail: {
      type: String,
      trim: true,
    },
    sourceUrl: {
      type: String,
      trim: true,
    },
    postedByRole: {
      type: String,
      enum: ['admin', 'employer'],
      default: 'employer',
      index: true,
    },
    externalId: {
      type: String,
      trim: true,
      index: true,
    },
    postingSource: {
      type: String,
      enum: ['admin_dashboard', 'employer_portal', 'api', 'seed', 'sheets_automation'],
      default: 'employer_portal',
    },
    isAdminVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    verifiedAt: Date,
    publishedAt: Date,
    expiresAt: Date,
  },
  {
    timestamps: true,
  }
);

// Safe partial unique index: enforces uniqueness only on non-empty externalId strings
jobSchema.index(
  { externalId: 1 },
  {
    unique: true,
    partialFilterExpression: { externalId: { $type: 'string', $gt: '' } },
  }
);

export const Job = mongoose.model('Job', jobSchema);
