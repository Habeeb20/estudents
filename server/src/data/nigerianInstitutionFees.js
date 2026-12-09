// Approximate cost of ONE academic session (tuition plus compulsory charges), in naira.
// These are planning ranges from general market knowledge, not an official source. No public API
// publishes them, and real fees vary by school and course, so edit the numbers to suit you.
export const INSTITUTION_TYPES = [
  { id: 'federal-university', name: 'Federal university', group: 'University', min: 30000, max: 250000 },
  { id: 'state-university', name: 'State university', group: 'University', min: 80000, max: 500000 },
  { id: 'private-university', name: 'Private university', group: 'University', min: 450000, max: 4500000 },
  { id: 'federal-polytechnic', name: 'Federal polytechnic', group: 'Polytechnic', min: 30000, max: 150000 },
  { id: 'state-polytechnic', name: 'State polytechnic', group: 'Polytechnic', min: 50000, max: 250000 },
  { id: 'private-polytechnic', name: 'Private polytechnic', group: 'Polytechnic', min: 150000, max: 800000 },
  { id: 'federal-college-of-education', name: 'Federal college of education', group: 'College of education', min: 20000, max: 120000 },
  { id: 'state-college-of-education', name: 'State college of education', group: 'College of education', min: 30000, max: 200000 },
  { id: 'private-college-of-education', name: 'Private college of education', group: 'College of education', min: 100000, max: 500000 },
  { id: 'college-of-health', name: 'College / school of health sciences and nursing', group: 'Health', min: 100000, max: 600000 },
  { id: 'college-of-agriculture', name: 'College of agriculture', group: 'Agriculture', min: 30000, max: 200000 },
  { id: 'monotechnic-specialised', name: 'Monotechnic / specialised institution (aviation, maritime, mass comm...)', group: 'Specialised', min: 150000, max: 2000000 },
  { id: 'open-distance-learning', name: 'Open and distance learning', group: 'Open university', min: 30000, max: 200000 },
  { id: 'innovation-enterprise', name: 'Innovation / vocational enterprise institution', group: 'Enterprise', min: 100000, max: 600000 },
  { id: 'postgraduate-public', name: 'Postgraduate (public institution)', group: 'Postgraduate', min: 150000, max: 700000 },
  { id: 'postgraduate-private', name: 'Postgraduate (private institution)', group: 'Postgraduate', min: 600000, max: 3000000 },
];

export const getInstitutionType = (id) => INSTITUTION_TYPES.find((type) => type.id === id);
export const isInstitutionType = (id) => INSTITUTION_TYPES.some((type) => type.id === id);