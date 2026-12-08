const FEMALE_NAME_HINTS = [
  'mrs', 'ms', 'miss', 'dr. shalini', 'dr. ananya', 'dr. divya',
  'dr. sunita', 'dr. neha', 'dr. meera', 'dr. lakshmi',
  'priya', 'pooja', 'sneha', 'neha', 'anita', 'sunita', 'kavita',
  'deepa', 'swati', 'sarah', 'mary', 'meera', 'lakshmi', 'emily',
  'jessica', 'maria', 'elizabeth', 'rachel', 'lisa', 'laura', 'anna'
];

/** Resolve the best local or uploaded portrait photo for a doctor or staff profile. */
export const getDoctorPhoto = (doc) => {
  if (!doc) return '/doctor_male_default.jpg';
  const name = (doc.name || doc.fullName || '').toLowerCase();

  if (
    doc.image &&
    (doc.image.startsWith('data:image/') ||
      doc.image.startsWith('blob:') ||
      (!doc.image.includes('unsplash.com') && !doc.image.startsWith('http')))
  ) {
    if (doc.image === '/doctor_default.jpg') {
      return doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
    }
    return doc.image;
  }

  if (name.includes('shalini') || name.includes('sharma')) return '/doctor_shalini_sharma.jpg';
  if (name.includes('rajesh') || name.includes('malhotra')) return '/doctor_rajesh_malhotra.jpg';
  if (name.includes('ananya') || name.includes('sen')) return '/doctor_ananya_sen.jpg';
  if (name.includes('amit') || name.includes('verma')) return '/doctor_amit_verma.jpg';
  if (name.includes('divya') || name.includes('patel')) return '/doctor_divya_patel.jpg';
  if (name.includes('sanjay') || name.includes('gupta')) return '/doctor_sanjay_gupta.jpg';

  if (doc.gender === 'Female') return '/doctor_female_default.jpg';
  if (doc.gender === 'Male') return '/doctor_male_default.jpg';

  return FEMALE_NAME_HINTS.some((h) => name.includes(h))
    ? '/doctor_female_default.jpg'
    : '/doctor_male_default.jpg';
};
