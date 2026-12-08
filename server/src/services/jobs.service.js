// import axios from 'axios';
// import { env } from '../config/env.js';
// import ApiError from '../utils/ApiError.js';

// const TTL_MS = 5 * 60 * 1000;
// const MAX_PAGES = 40;

// /** The only work types shown to students, keyed by their normalised form. */
// const WORK_TYPES = { parttime: 'Part-time', remote: 'Remote', internship: 'Internship', temporary: 'Temporary' };

// const client = axios.create({ baseURL: env.ejobs.apiUrl, timeout: 15000 });

// const norm = (v) => String(v ?? '').toLowerCase().replace(/[\s_-]+/g, '');
// const clean = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
// const cleanList = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(clean).filter(Boolean);
// const httpsUrl = (v) => (/^https:\/\//i.test(String(v ?? '')) ? String(v) : '');
// const bool = (v) => (typeof v === 'boolean' ? v : undefined);

// /** Active + open for students + one of the four allowed work types. */
// export const isEligible = (job) =>
//   Boolean(WORK_TYPES[norm(job.workType)]) &&
//   ['yes', 'true', 'y', '1'].includes(norm(job.openForStudents)) &&
//   (!job.status || norm(job.status) === 'online') &&
//   (!job.expiryDate || new Date(job.expiryDate) > new Date());

// /** Whitelists fields and strips markup, so nothing unexpected from upstream reaches the browser. */
// const toPublicJob = (raw) => {
//   const employer = raw.employer && typeof raw.employer === 'object' ? raw.employer : {};
//   const id = String(raw._id);
//   return {
//     id,
//     title: clean(raw.jobTitle),
//     company: { name: clean(employer.companyName) || 'Confidential employer', logo: httpsUrl(employer.avatar) },
//     jobFunction: clean(raw.jobFunction),
//     industry: clean(raw.industry),
//     workType: WORK_TYPES[norm(raw.workType)],
//     location: { state: clean(raw.state), city: clean(raw.city), localGovernment: clean(raw.localGovernment) },
//     salary: { currency: clean(raw.currency), range: clean(raw.salary) },
//     openings: clean(raw.numberOfOpenings),
//     isBoosted: Boolean(raw.isBoosted),
//     boostPlan: raw.boost?.plan ?? null,
//     likeCount: Number(raw.likeCount) || 0,
//     shareCount: Number(raw.shareCount) || 0,
//     createdAt: raw.createdAt,
//     expiryDate: raw.expiryDate,
//     // Detail fields. Present only when the source provides them.
//     summary: clean(raw.jobSummary),
//     description: cleanList(raw.jobDescription),
//     skills: cleanList(raw.jobSkills),
//     tags: cleanList(raw.jobTag),
//     minimumQualification: clean(raw.minimumQualification),
//     experienceLength: clean(raw.experienceLength),
//     jobLevel: clean(raw.jobLevel),
//     vacancyDuration: clean(raw.vacancyDuration),
//     requireCoverLetter: bool(raw.requireCoverLetter),
//     requiredDocumentUpload: bool(raw.requiredDocumentUpload),
//     virtualInterview: bool(raw.virtualInterview),
//     applyUrl: `${env.ejobs.webUrl}/jobs/${id}#apply`,
    
//   };
// };

// // ---- cache (stale copy is served if eJobs is briefly unreachable) ----
// let cache = { at: 0, raw: [], jobs: [] };
// let inflight = null;

// const fetchEverything = async () => {
//   const collected = [];
//   for (let page = 1; page <= MAX_PAGES; page += 1) {
//     const { data } = await client.get('/jobs/all', { params: { page } });
//     collected.push(...(Array.isArray(data?.jobs) ? data.jobs : []));
//     if (!data?.hasMore) break;
//   }
//   const seen = new Set();
//   const raw = collected.filter((job) => {
//     const key = String(job?._id);
//     if (!job?._id || seen.has(key)) return false;
//     seen.add(key);
//     return isEligible(job);
//   });
//   const jobs = raw
//     .map(toPublicJob)
//     .sort((a, b) => Number(b.isBoosted) - Number(a.isBoosted) || new Date(b.createdAt) - new Date(a.createdAt));
//   cache = { at: Date.now(), raw, jobs };
// };

// const load = async () => {
//   if (cache.at && Date.now() - cache.at < TTL_MS) return cache;
//   inflight ??= fetchEverything().finally(() => {
//     inflight = null;
//   });
//   try {
//     await inflight;
//   } catch (err) {
//     console.error('eJobs fetch failed:', err.message);
//     if (!cache.at) throw new ApiError(502, 'Jobs are temporarily unavailable. Please try again shortly.');
//   }
//   return cache;
// };

// export const searchJobs = async ({ q, workType, state, page, limit }) => {
//   const { jobs: all } = await load();

//   let jobs = all;
//   if (workType) jobs = jobs.filter((j) => j.workType === workType);
//   if (state) jobs = jobs.filter((j) => j.location.state.toLowerCase() === state.toLowerCase());
//   if (q) {
//     const needle = q.toLowerCase();
//     jobs = jobs.filter((j) =>
//       [j.title, j.company.name, j.industry, j.jobFunction, j.location.city, j.location.state]
//         .join(' ')
//         .toLowerCase()
//         .includes(needle),
//     );
//   }

//   const total = jobs.length;
//   const pages = Math.max(1, Math.ceil(total / limit));
//   const current = Math.min(page, pages);

//   return {
//     jobs: jobs.slice((current - 1) * limit, current * limit),
//     page: current,
//     pages,
//     total,
//     filters: {
//       states: [...new Set(all.map((j) => j.location.state).filter(Boolean))].sort(),
//       workTypes: Object.values(WORK_TYPES).map((label) => ({
//         label,
//         count: all.filter((j) => j.workType === label).length,
//       })),
//     },
//   };
// };

// const detailCache = new Map();

// export const getJob = async (id) => {
//   const { raw } = await load();
//   const base = raw.find((j) => String(j._id) === id);
//   if (!base) throw new ApiError(404, 'This job is no longer available');

//   const hit = detailCache.get(id);
//   if (hit && Date.now() - hit.at < TTL_MS) return hit.job;

//   let merged = base;
//   try {
//     const { data } = await client.get(env.ejobs.detailPath.replace(':id', id));
//     const detail = data?.job ?? data?.data ?? (data?._id ? data : null);
//     if (detail && typeof detail === 'object' && String(detail._id ?? id) === id) {
//       merged = {
//         ...base,
//         ...detail,
//         employer: detail.employer && typeof detail.employer === 'object' ? detail.employer : base.employer,
//       };
//     }
//   } catch {
//     // The detail endpoint is optional: fall back to the fields from the listing.
//   }

//   if (!isEligible(merged)) throw new ApiError(404, 'This job is no longer available');
//   const job = toPublicJob(merged);
//   if (detailCache.size > 500) detailCache.clear();
//   detailCache.set(id, { at: Date.now(), job });
//   return job;
// };




import axios from 'axios';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const TTL_MS = 5 * 60 * 1000;
const FAILED_DETAIL_TTL_MS = 30 * 1000; // retry soon if the detail call failed
const MAX_PAGES = 40;

/** The only work types shown to students, keyed by their normalised form. */
const WORK_TYPES = { parttime: 'Part-time', remote: 'Remote', internship: 'Internship', temporary: 'Temporary' };

const client = axios.create({ baseURL: env.ejobs.apiUrl, timeout: 15000 });

const norm = (v) => String(v ?? '').toLowerCase().replace(/[\s_-]+/g, '');
const clean = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const cleanList = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(clean).filter(Boolean);
const httpsUrl = (v) => (/^https:\/\//i.test(String(v ?? '')) ? String(v) : '');
const bool = (v) => (typeof v === 'boolean' ? v : undefined);
const num = (v) => Number(v) || 0;

/** Active + open for students + one of the four allowed work types. */
export const isEligible = (job) =>
  Boolean(WORK_TYPES[norm(job.workType)]) &&
  ['yes', 'true', 'y', '1'].includes(norm(job.openForStudents)) &&
  (!job.status || norm(job.status) === 'online') &&
  (!job.expiryDate || new Date(job.expiryDate) > new Date());

/**
 * Fields used by the job cards / listing. Whitelists fields and strips markup,
 * so nothing unexpected from upstream reaches the browser.
 */
const toListJob = (raw) => {
  const employer = raw.employer && typeof raw.employer === 'object' ? raw.employer : {};
  const id = String(raw._id);
  return {
    id,
    title: clean(raw.jobTitle),
    company: { name: clean(employer.companyName) || 'Confidential employer', logo: httpsUrl(employer.avatar) },
    jobFunction: clean(raw.jobFunction),
    industry: clean(raw.industry),
    workType: WORK_TYPES[norm(raw.workType)],
    location: { state: clean(raw.state), city: clean(raw.city), localGovernment: clean(raw.localGovernment) },
    salary: { currency: clean(raw.currency), range: clean(raw.salary) },
    openings: clean(raw.numberOfOpenings),
    isBoosted: Boolean(raw.isBoosted),
    boostPlan: raw.boost?.plan ?? null,
    likeCount: num(raw.likeCount),
    shareCount: num(raw.shareCount),
    createdAt: raw.createdAt,
    expiryDate: raw.expiryDate,
    applyUrl: `${env.ejobs.webUrl}/jobs/${id}#apply`,
  };
};

/**
 * Everything the job details page shows. Detail fields are present only when the
 * source provides them. Internal fields (payment, review, reports, targeting,
 * viewer/like/follower id lists) are deliberately never exposed.
 */
const toDetailJob = (raw) => ({
  ...toListJob(raw),
  summary: clean(raw.jobSummary),
  description: cleanList(raw.jobDescription),
  skills: cleanList(raw.jobSkills),
  tags: cleanList(raw.jobTag),
  minimumQualification: clean(raw.minimumQualification),
  experienceLength: clean(raw.experienceLength),
  jobLevel: clean(raw.jobLevel),
  vacancyDuration: clean(raw.vacancyDuration),
  jobDuration: clean(raw.jobDuration),
  contactEmail: clean(raw.contactMail), // remove this line if you don't want the employer email public
  interviewQuestions: cleanList(raw.interviewQuestionResponse),
  additionalInterviewQuestions: cleanList(raw.additionalInterviewQuestion),
  requireCoverLetter: bool(raw.requireCoverLetter),
  requiredDocumentUpload: bool(raw.requiredDocumentUpload),
  virtualInterview: bool(raw.virtualInterview),
  featuredJob: Boolean(raw.featuredJob),
  approvalDate: raw.approvalDate,
  applicants: num(raw.applicantCount),
  totalViews: num(raw.totalViews),
  followCount: num(raw.followCount),
  shareStats: Object.fromEntries(Object.entries(raw.shareStats || {}).map(([k, v]) => [k, num(v)])),
});

// ---- cache (stale copy is served if eJobs is briefly unreachable) ----
let cache = { at: 0, raw: [], jobs: [] };
let inflight = null;

const fetchEverything = async () => {
  const collected = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await client.get('/jobs/all', { params: { page } });
    collected.push(...(Array.isArray(data?.jobs) ? data.jobs : []));
    if (!data?.hasMore) break;
  }
  const seen = new Set();
  const raw = collected.filter((job) => {
    const key = String(job?._id);
    if (!job?._id || seen.has(key)) return false;
    seen.add(key);
    return isEligible(job);
  });
  const jobs = raw
    .map(toListJob)
    .sort((a, b) => Number(b.isBoosted) - Number(a.isBoosted) || new Date(b.createdAt) - new Date(a.createdAt));
  cache = { at: Date.now(), raw, jobs };
};

const load = async () => {
  if (cache.at && Date.now() - cache.at < TTL_MS) return cache;
  inflight ??= fetchEverything().finally(() => {
    inflight = null;
  });
  try {
    await inflight;
  } catch (err) {
    console.error('eJobs fetch failed:', err.message);
    if (!cache.at) throw new ApiError(502, 'Jobs are temporarily unavailable. Please try again shortly.');
  }
  return cache;
};

export const searchJobs = async ({ q, workType, state, page, limit }) => {
  const { jobs: all } = await load();

  let jobs = all;
  if (workType) jobs = jobs.filter((j) => j.workType === workType);
  if (state) jobs = jobs.filter((j) => j.location.state.toLowerCase() === state.toLowerCase());
  if (q) {
    const needle = q.toLowerCase();
    jobs = jobs.filter((j) =>
      [j.title, j.company.name, j.industry, j.jobFunction, j.location.city, j.location.state]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }

  const total = jobs.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, pages);

  return {
    jobs: jobs.slice((current - 1) * limit, current * limit),
    page: current,
    pages,
    total,
    filters: {
      states: [...new Set(all.map((j) => j.location.state).filter(Boolean))].sort(),
      workTypes: Object.values(WORK_TYPES).map((label) => ({
        label,
        count: all.filter((j) => j.workType === label).length,
      })),
    },
  };
};

const detailCache = new Map();

/** Pulls the job object out of whichever wrapper the detail endpoint uses. */
const extractDetail = (data) => {
  const candidates = [data?.job, data?.data?.job, data?.data, data];
  return candidates.find((c) => c && typeof c === 'object' && !Array.isArray(c) && c._id) ?? null;
};

export const getJob = async (id) => {
  const { raw } = await load();
  const base = raw.find((j) => String(j._id) === id);
  if (!base) throw new ApiError(404, 'This job is no longer available');

  const hit = detailCache.get(id);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.job;

  let merged = base;
  let detailLoaded = false;
  const path = env.ejobs.detailPath.replace(':id', encodeURIComponent(id));

  try {
    const { data } = await client.get(path);
    const detail = extractDetail(data);
    if (!detail) {
      console.error(`eJobs detail for ${id}: unexpected response shape from ${path}. Keys:`, Object.keys(data || {}));
    } else if (String(detail._id) !== id) {
      console.error(`eJobs detail for ${id}: returned a different job (${detail._id})`);
    } else {
      merged = {
        ...base,
        ...detail,
        employer: detail.employer && typeof detail.employer === 'object' ? detail.employer : base.employer,
      };
      detailLoaded = true;
    }
  } catch (err) {
    // Not fatal: fall back to the listing fields, but make the reason visible.
    console.error(`eJobs detail for ${id} failed (${path}):`, err.response?.status ?? '', err.message);
  }

  if (!isEligible(merged)) throw new ApiError(404, 'This job is no longer available');

  const job = toDetailJob(merged);
  if (detailCache.size > 500) detailCache.clear();
  // A listing-only fallback is cached briefly so a temporary failure heals quickly.
  detailCache.set(id, { at: Date.now(), job, ttl: detailLoaded ? TTL_MS : FAILED_DETAIL_TTL_MS });
  return job;
};