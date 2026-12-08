import { useState } from 'react';

import { initials } from '../../utils/format.js';

export default function CompanyLogo({ name, src, className = 'size-12 text-base' }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt={`${name} logo`} loading="lazy" onError={() => setFailed(true)} className={`${className} shrink-0 rounded-xl bg-white object-cover ring-1 ring-slate-200`} />
  ) : (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-xl bg-linear-to-br from-brand-500 to-brand-800 font-bold text-white`}>
      {initials(name)}
    </span>
  );
}
