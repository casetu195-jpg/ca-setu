import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { initialCities } from '../services/mockData';
import { User, FileText, CheckCircle2, AlertCircle, Save, Award } from 'lucide-react';

function buildFormStateFromUser(user) {
  return {
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    caStage: user?.caStage || 'Inter',
    groupsCleared: user?.groupsCleared || 'Both Groups',
    attemptsCount: user?.attemptsCount || 1,
    city: user?.city || 'Mumbai',
    preferredWorkMode: user?.preferredWorkMode || 'Hybrid',
    preferredCities: Array.isArray(user?.preferredCities) ? user.preferredCities : [],
    preferredDomains: Array.isArray(user?.preferredDomains) ? user.preferredDomains : [],
    linkedin: user?.linkedin || '',
    bio: user?.bio || '',
    skills: Array.isArray(user?.skills) ? user.skills : [],
  };
}

export default function StudentProfile() {
  const { user, updateStudentProfile } = useAuth();

  const [formData, setFormData] = useState(() => buildFormStateFromUser(user));
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Re-sync form fields whenever authenticated user identity or server profile refreshes
  useEffect(() => {
    setFormData(buildFormStateFromUser(user));
  }, [
    user?.id,
    user?.name,
    user?.email,
    user?.phone,
    user?.caStage,
    user?.groupsCleared,
    user?.attemptsCount,
    user?.city,
    user?.preferredWorkMode,
    user?.linkedin,
    user?.bio,
  ]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData((prev) => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    const res = await updateStudentProfile({
      name: formData.name,
      phone: formData.phone,
      caStage: formData.caStage,
      groupsCleared: formData.groupsCleared,
      attemptsCount: Number(formData.attemptsCount) || 1,
      city: formData.city,
      preferredWorkMode: formData.preferredWorkMode,
      preferredCities: formData.preferredCities,
      preferredDomains: formData.preferredDomains,
      linkedin: formData.linkedin,
      bio: formData.bio,
      skills: formData.skills,
    });

    setSaving(false);
    if (res?.success) {
      setSuccessMsg('CA Student Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } else {
      setErrorMsg(res?.message || 'Unable to save profile changes. Please try again.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#D9E2EC]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176B87]">
            <User className="w-4 h-4" />
            <span>Profile Management</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#102A43]">
            My CA Profile &amp; Career Record
          </h1>
          <p className="text-sm text-slate-600">
            Keep your ICAI stage, groups cleared, and career preferences up-to-date.
          </p>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Card 1: Basic Info */}
        <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-[#102A43] flex items-center gap-2">
            <User className="w-4 h-4 text-[#176B87]" />
            Personal &amp; Contact Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={formData.email}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Not provided (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              />
              {!formData.phone && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Status: Not provided
                </p>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Current City
              </label>
              <select
                name="city"
                value={formData.city}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              >
                {initialCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Card 2: CA Academic Record */}
        <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102A43] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#176B87]" />
              ICAI Academic &amp; Articleship Credentials
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Current CA Stage
              </label>
              <select
                name="caStage"
                value={formData.caStage}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              >
                <option value="Inter">CA Intermediate Student</option>
                <option value="Final">CA Finalist / Trainee</option>
                <option value="Qualified">Qualified Chartered Accountant</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Groups Cleared
              </label>
              <select
                name="groupsCleared"
                value={formData.groupsCleared}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              >
                <option value="Both Groups">Both Groups Cleared</option>
                <option value="Group 1 Only">Group 1 Cleared</option>
                <option value="Group 2 Only">Group 2 Cleared</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Exam Attempts Taken
              </label>
              <select
                name="attemptsCount"
                value={formData.attemptsCount}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              >
                <option value="1">1st Attempt (Rank / First-Class)</option>
                <option value="2">2 Attempts</option>
                <option value="3">3+ Attempts</option>
              </select>
            </div>
          </div>
        </div>

        {/* Card 3: Professional Bio & Skills */}
        <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-[#102A43] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#176B87]" />
            Professional Summary &amp; Skills
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                LinkedIn Profile URL (Optional)
              </label>
              <input
                type="url"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleChange}
                placeholder="https://www.linkedin.com/in/your-profile"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Professional Bio / Pitch
              </label>
              <textarea
                name="bio"
                rows={3}
                value={formData.bio}
                onChange={handleChange}
                placeholder="Briefly describe your academic background, articleship exposure, and target domains..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#176B87] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-2">
                Technical Skills (Tools &amp; Software)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-slate-400 hover:text-rose-500 font-bold"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="e.g. SAP FICO, PowerBI, Tally Prime"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-[#102A43] hover:bg-[#176B87] text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
