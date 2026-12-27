import mongoose from 'mongoose';

const applyClickSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    userRole: {
      type: String,
      enum: ['student', 'employer', 'admin', 'guest'],
      default: 'guest',
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    actionChannel: {
      type: String,
      enum: ['external_link', 'email_mailto', 'email_gmail'],
      required: true,
    },
    destinationType: {
      type: String,
      enum: [
        'google_form',
        'external_form',
        'linkedin',
        'official_website',
        'ats_portal',
        'company_website',
        'recruiter_email',
        'gmail_web',
      ],
      required: true,
      index: true,
    },
    destinationUrl: {
      type: String,
      default: '',
    },
    jobTitleSnapshot: {
      type: String,
      default: '',
    },
    companyNameSnapshot: {
      type: String,
      default: '',
    },
    categorySnapshot: {
      type: String,
      default: '',
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

applyClickSchema.index({ studentId: 1, clickedAt: -1 });
applyClickSchema.index({ jobId: 1, clickedAt: -1 });

export const ApplyClick = mongoose.model('ApplyClick', applyClickSchema);
