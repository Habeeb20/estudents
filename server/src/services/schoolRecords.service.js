import ApiError from '../utils/ApiError.js';

/**
 * No public API lists the students of Nigerian schools, because that data sits with each school.
 * This adapter calls a provider you configure and expects:
 *   GET {SCHOOL_RECORDS_API_URL}?name=...&institution=...  ->  { results: [{ fullName, matricNumber, institution, department, level }] }
 * Until one is configured, admins confirm the school manually from the uploaded documents.
 */
export async function searchSchoolRecords({ name, institution }) {
  const url = process.env.SCHOOL_RECORDS_API_URL;
  if (!url) return { configured: false, results: [] };

  const params = new URLSearchParams({ name: name || '', institution: institution || '' });
  let response;
  try {
    response = await fetch(`${url}?${params}`, {
      headers: { Authorization: `Bearer ${process.env.SCHOOL_RECORDS_API_KEY || ''}` },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError(502, 'The school records service could not be reached.');
  }
  if (!response.ok) throw new ApiError(502, 'The school records service is unavailable right now.');

  const json = await response.json().catch(() => ({}));
  return {
    configured: true,
    results: (json.results || []).slice(0, 20).map((row) => ({
      fullName: row.fullName,
      matricNumber: row.matricNumber,
      institution: row.institution,
      department: row.department,
      level: row.level,
    })),
  };
}