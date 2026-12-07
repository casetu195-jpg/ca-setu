// Centralized Vacancy Filter, Search, Normalization & Pagination Engine

export const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories', path: '/jobs' },
  { value: 'articleship', label: 'Articleship', path: '/articleship' },
  { value: 'industrial-training', label: 'Industrial Training', path: '/industrial-training' },
  { value: 'ca-jobs', label: 'CA Qualified Jobs', path: '/ca-jobs' },
];

export const PREFERRED_CITY_ORDER = [
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Gurugram',
  'Pune',
  'Hyderabad',
  'Ahmedabad',
  'Chennai',
  'Kolkata',
  'Noida',
  'Pan-India',
];

const CITY_ALIASES = {
  gurgaon: 'Gurugram',
  gurugram: 'Gurugram',
  'new delhi': 'Delhi',
  'delhi ncr': 'Delhi',
  delhi: 'Delhi',
  bangalore: 'Bengaluru',
  bengaluru: 'Bengaluru',
  'navi mumbai': 'Mumbai',
  mumbai: 'Mumbai',
  pune: 'Pune',
  hyderabad: 'Hyderabad',
  ahmedabad: 'Ahmedabad',
  chennai: 'Chennai',
  kolkata: 'Kolkata',
  noida: 'Noida',
  'pan-india': 'Pan-India',
  'pan india': 'Pan-India',
};

export const DOMAIN_DEFINITIONS = [
  {
    label: 'Statutory Audit & Assurance',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['statutory audit', 'statutory audit & assurance', 'audit & assurance', 'audit', 'assurance', 'statutory-audit'],
    titleKeywords: ['statutory audit', 'audit & assurance', 'audit associate', 'assurance'],
  },
  {
    label: 'Internal Audit & Risk Advisory',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['internal audit', 'internal audit & risk advisory', 'risk advisory', 'risk management', 'forensic audit', 'forensic audit & fraud investigation', 'internal-audit'],
    titleKeywords: ['internal audit', 'risk advisory', 'forensic'],
  },
  {
    label: 'Direct Tax & Transfer Pricing',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['direct tax', 'direct tax & international tax', 'transfer pricing', 'international tax', 'direct-tax', 'direct-taxation'],
    titleKeywords: ['direct tax', 'income tax', 'transfer pricing'],
  },
  {
    label: 'Indirect Tax (GST)',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['gst', 'indirect tax', 'indirect taxation (gst)', 'indirect taxation', 'indirect-tax'],
    titleKeywords: ['gst', 'indirect tax'],
  },
  {
    label: 'Investment Banking',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['investment banking', 'investment-banking', 'ib', 'm&a'],
    titleKeywords: ['investment banking', 'mergers', 'm&a'],
  },
  {
    label: 'Private Equity & Venture Capital',
    categories: ['industrial-training', 'ca-jobs'],
    aliases: ['private equity', 'venture capital', 'private equity & venture capital', 'private-equity', 'equity research'],
    titleKeywords: ['private equity', 'venture capital'],
  },
  {
    label: 'Corporate Finance & Treasury',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['corporate finance', 'treasury', 'corporate finance & treasury', 'corporate-finance', 'credit risk'],
    titleKeywords: ['corporate finance', 'treasury', 'credit risk'],
  },
  {
    label: 'FP&A',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['fp&a', 'fpa', 'financial planning'],
    titleKeywords: ['fp&a', 'financial planning'],
  },
  {
    label: 'Valuation & Financial Modeling',
    categories: ['articleship', 'industrial-training', 'ca-jobs'],
    aliases: ['valuation', 'valuation & deal advisory', 'valuation & financial modeling', 'deal advisory', 'consulting', 'consulting & advisory'],
    titleKeywords: ['valuation', 'financial modeling', 'deal advisory'],
  },
];

const GENERIC_PLACEHOLDER_DOMAINS = new Set([
  'ca qualified jobs',
  'ca articleship',
  'ca industrial training',
]);

export const STIPEND_RANGES_MONTHLY = [
  { value: 'disclosed', label: 'Stipend Disclosed' },
  { value: 'under-10k', label: 'Up to ₹10,000 / mo', min: 1, max: 10000, period: 'Monthly' },
  { value: '10k-20k', label: '₹10,000 – ₹20,000 / mo', min: 10000, max: 20000, period: 'Monthly' },
  { value: '20k-30k', label: '₹20,000 – ₹30,000 / mo', min: 20000, max: 30000, period: 'Monthly' },
  { value: '30k-plus', label: '₹30,000+ / mo', min: 30000, max: Infinity, period: 'Monthly' },
];

export const STIPEND_RANGES_ANNUAL = [
  { value: 'disclosed', label: 'Salary Disclosed' },
  { value: 'under-10lpa', label: 'Up to ₹10 LPA', min: 1, max: 1000000, period: 'Per Annum' },
  { value: '10lpa-15lpa', label: '₹10 – ₹15 LPA', min: 1000000, max: 1500000, period: 'Per Annum' },
  { value: '15lpa-plus', label: '₹15 LPA+', min: 1500000, max: Infinity, period: 'Per Annum' },
];

export const STIPEND_RANGES_ALL = [
  { value: 'disclosed', label: 'Stipend / Salary Disclosed' },
  { value: 'under-15k-mo', label: 'Monthly: Up to ₹15,000 / mo', min: 1, max: 15000, period: 'Monthly' },
  { value: '15k-plus-mo', label: 'Monthly: ₹15,000+ / mo', min: 15000, max: Infinity, period: 'Monthly' },
  { value: '6lpa-12lpa', label: 'Annual CTC: ₹6 – ₹12 LPA', min: 600000, max: 1200000, period: 'Per Annum' },
  { value: '12lpa-plus', label: 'Annual CTC: ₹12 LPA+', min: 1200000, max: Infinity, period: 'Per Annum' },
];

export function slugifyValue(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeCityName(cityStr) {
  const cleaned = String(cityStr || '').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (CITY_ALIASES[lower]) return CITY_ALIASES[lower];
  return cleaned;
}

export function extractJobCities(jobCityStr) {
  if (!jobCityStr) return [];
  const rawTokens = String(jobCityStr)
    .split(/[,/|]+/)
    .map((t) => normalizeCityName(t))
    .filter((t) => t && t.toLowerCase() !== 'ncr' && t.toLowerCase() !== 'hybrid');
  return Array.from(new Set(rawTokens));
}

export function getAvailableCities(jobs = [], category = 'all') {
  const counts = {};
  jobs.forEach((j) => {
    if (j.status !== 'Published') return;
    if (category !== 'all' && j.category !== category) return;
    const tokens = extractJobCities(j.city);
    tokens.forEach((c) => {
      counts[c] = (counts[c] || 0) + 1;
    });
  });

  const ordered = [];
  PREFERRED_CITY_ORDER.forEach((city) => {
    if (counts[city] > 0) {
      ordered.push(city);
    }
  });

  Object.keys(counts)
    .sort()
    .forEach((city) => {
      if (!ordered.includes(city)) {
        ordered.push(city);
      }
    });

  // Ensure standard cities still appear even when jobs list is empty
  if (ordered.length === 0) {
    return PREFERRED_CITY_ORDER.slice(0, 10);
  }

  return ordered;
}

export function resolveCanonicalDomainLabel(domainOrSlug) {
  const raw = String(domainOrSlug || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  const slug = slugifyValue(raw);

  for (const def of DOMAIN_DEFINITIONS) {
    if (def.label.toLowerCase() === lower || slugifyValue(def.label) === slug) {
      return def.label;
    }
    if (def.aliases.some((a) => a.toLowerCase() === lower || slugifyValue(a) === slug)) {
      return def.label;
    }
  }
  return raw;
}

export function getAvailableDomains(jobs = [], category = 'all') {
  const relevantDefs = DOMAIN_DEFINITIONS.filter(
    (def) => category === 'all' || def.categories.includes(category)
  );
  const result = new Set(relevantDefs.map((d) => d.label));

  // Add any genuinely custom domains present in published jobs for the active category
  jobs.forEach((j) => {
    if (j.status !== 'Published') return;
    if (category !== 'all' && j.category !== category) return;
    const rawDomain = (j.domain || '').trim();
    if (!rawDomain) return;
    if (GENERIC_PLACEHOLDER_DOMAINS.has(rawDomain.toLowerCase())) return;
    const canonical = resolveCanonicalDomainLabel(rawDomain);
    if (canonical) result.add(canonical);
  });

  return Array.from(result);
}

export function getStipendOptionsForCategory(category = 'all') {
  if (category === 'ca-jobs') return STIPEND_RANGES_ANNUAL;
  if (category === 'articleship' || category === 'industrial-training') {
    return STIPEND_RANGES_MONTHLY;
  }
  return STIPEND_RANGES_ALL;
}

export function getStipendLabel(value, category = 'all') {
  const all = [...STIPEND_RANGES_MONTHLY, ...STIPEND_RANGES_ANNUAL, ...STIPEND_RANGES_ALL];
  const found = getStipendOptionsForCategory(category).find((o) => o.value === value) || all.find((o) => o.value === value);
  return found ? found.label : value;
}

export function doesJobMatchCities(job, selectedCities = []) {
  if (!selectedCities || selectedCities.length === 0) return true;
  const jobCities = extractJobCities(job.city);
  const normalizedSelected = selectedCities.map((c) => normalizeCityName(c).toLowerCase());

  return normalizedSelected.some((sel) =>
    jobCities.some((jc) => jc.toLowerCase() === sel) ||
    String(job.city || '').toLowerCase().includes(sel)
  );
}

export function doesJobMatchDomains(job, selectedDomains = []) {
  if (!selectedDomains || selectedDomains.length === 0) return true;

  const jobDomainRaw = String(job.domain || '').trim();
  const jobDomainLower = jobDomainRaw.toLowerCase();
  const jobDomainSlug = slugifyValue(jobDomainRaw);
  const jobDomainCanonical = resolveCanonicalDomainLabel(jobDomainRaw).toLowerCase();
  const jobTitleLower = String(job.title || '').toLowerCase();
  const isGenericDomain = GENERIC_PLACEHOLDER_DOMAINS.has(jobDomainLower);

  return selectedDomains.some((selected) => {
    const selRaw = String(selected || '').trim();
    if (!selRaw) return false;
    const selLower = selRaw.toLowerCase();
    const selSlug = slugifyValue(selRaw);
    const selCanonical = resolveCanonicalDomainLabel(selRaw);
    const selCanonicalLower = selCanonical.toLowerCase();

    if (
      jobDomainLower === selLower ||
      jobDomainSlug === selSlug ||
      jobDomainCanonical === selCanonicalLower
    ) {
      return true;
    }

    const def = DOMAIN_DEFINITIONS.find(
      (d) =>
        d.label.toLowerCase() === selCanonicalLower ||
        d.aliases.some((a) => slugifyValue(a) === selSlug)
    );

    if (def) {
      if (
        def.aliases.some((a) => a.toLowerCase() === jobDomainLower || slugifyValue(a) === jobDomainSlug)
      ) {
        return true;
      }
      if (isGenericDomain && def.titleKeywords.some((kw) => jobTitleLower.includes(kw))) {
        return true;
      }
    }

    return false;
  });
}

function getNormalizedNumericCompensation(job) {
  const rawMin = Number(job.stipendMin);
  const rawMax = Number(job.stipendMax);
  const hasMin = !Number.isNaN(rawMin) && rawMin > 0;
  const hasMax = !Number.isNaN(rawMax) && rawMax > 0;
  if (!hasMin && !hasMax) return null;

  const min = hasMin ? rawMin : rawMax;
  const max = hasMax ? rawMax : rawMin;
  const low = Math.min(min, max);
  const high = Math.max(min, max);

  // Detect period reliably
  const period = job.stipendPeriod === 'Per Annum' ? 'Per Annum' : 'Monthly';
  return { low, high, period };
}

export function doesJobMatchStipends(job, selectedStipends = [], category = 'all') {
  if (!selectedStipends || selectedStipends.length === 0) return true;

  const comp = getNormalizedNumericCompensation(job);
  const options = [
    ...getStipendOptionsForCategory(category),
    ...STIPEND_RANGES_MONTHLY,
    ...STIPEND_RANGES_ANNUAL,
    ...STIPEND_RANGES_ALL,
  ];

  return selectedStipends.some((val) => {
    if (val === 'disclosed') {
      return comp !== null;
    }
    if (!comp) return false;

    const range = options.find((o) => o.value === val);
    if (!range || range.min === undefined) return false;

    // Normalize comparison period
    let jobLow = comp.low;
    let jobHigh = comp.high;

    if (range.period === 'Per Annum' && comp.period === 'Monthly') {
      jobLow = comp.low * 12;
      jobHigh = comp.high * 12;
    } else if (range.period === 'Monthly' && comp.period === 'Per Annum') {
      // Handle rare mislabeled small numbers cleanly (e.g. <= 100,000 labeled Per Annum)
      if (comp.high > 100000) {
        jobLow = Math.round(comp.low / 12);
        jobHigh = Math.round(comp.high / 12);
      }
    }

    return jobHigh >= range.min && jobLow <= range.max;
  });
}

export function filterAndSortJobs(
  jobs = [],
  {
    category = 'all',
    query = '',
    cities = [],
    domains = [],
    stipends = [],
    sortBy = 'newest',
  } = {}
) {
  const q = String(query || '').trim().toLowerCase();

  return jobs
    .filter((job) => {
      if (!job || job.status !== 'Published') return false;
      if (category && category !== 'all' && job.category !== category) return false;

      if (q) {
        const skillsText = Array.isArray(job.requiredSkills) ? job.requiredSkills.join(' ') : '';
        const haystack = [
          job.title,
          job.companyName,
          job.domain,
          job.city,
          job.eligibility,
          job.description,
          skillsText,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      if (!doesJobMatchCities(job, cities)) return false;
      if (!doesJobMatchDomains(job, domains)) return false;
      if (!doesJobMatchStipends(job, stipends, category)) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'stipend') {
        const compA = getNormalizedNumericCompensation(a);
        const compB = getNormalizedNumericCompensation(b);
        const valA = compA ? (compA.period === 'Per Annum' && compA.high > 100000 ? compA.high / 12 : compA.high) : -1;
        const valB = compB ? (compB.period === 'Per Annum' && compB.high > 100000 ? compB.high / 12 : compB.high) : -1;
        if (valB !== valA) return valB - valA;
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
}

export function paginateJobs(items = [], requestedPage = 1, pageSize = 12) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, Number(requestedPage) || 1), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  return {
    items: items.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    currentPage,
    startIndex,
    endIndex,
  };
}
