import { useState } from 'react';
import { BadgeCheck, GraduationCap, RotateCw, UserRound } from 'lucide-react';
import { APP_NAME } from '../config.js';
import { formatCardNumber, formatDate, formatValidThru } from '../utils/format.js';

/**
 * CR80 (credit-card ratio) student ID. Every size is in `cqw` (1% of the card's own width),
 * so the whole card scales perfectly from a phone to a desktop.
 */
export default function StudentIdCard({ data, preview = false }) {
  console.log(data)
  const [flipped, setFlipped] = useState(false);
  const number = preview ? null : data.cardNumber;

  return (
    <div className="w-full max-w-[480px]">
      <div className="[container-type:inline-size] [perspective:1400px]">
        <div
          className={`relative aspect-[1.586] w-full transition-transform duration-700 [transform-style:preserve-3d] ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          {/* FRONT */}
          <div className="absolute inset-0 overflow-hidden rounded-[4.5cqw] bg-linear-to-br from-brand-600 via-brand-800 to-brand-950 text-white shadow-2xl shadow-brand-900/30 [backface-visibility:hidden]">
            <div className="absolute -right-[10cqw] -top-[18cqw] size-[60cqw] rounded-full bg-brand-400/25 blur-2xl" />
            <div className="absolute -bottom-[24cqw] -left-[12cqw] size-[58cqw] rounded-full bg-accent-500/15 blur-2xl" />
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '3.2cqw 3.2cqw' }}
            />

            {/* header */}
            <div className="absolute inset-x-[5cqw] top-[4.5cqw] flex items-center justify-between">
              <div className="flex items-center gap-[1.8cqw]">
                <span className="grid size-[6.4cqw] place-items-center rounded-[1.6cqw] bg-white text-brand-700">
                  <GraduationCap className="size-[4cqw]" />
                </span>
                <span className="text-[length:3.6cqw] font-extrabold tracking-tight">{APP_NAME}</span>
              </div>
              <span className="rounded-full bg-accent-500 px-[2.4cqw] py-[0.7cqw] text-[length:2.3cqw] font-bold text-slate-900">
                Student ID
              </span>
            </div>

            {/* photo */}
            <div className="absolute left-[5cqw] top-[15cqw] aspect-[3/4] w-[25cqw] overflow-hidden rounded-[2.4cqw] bg-white/10 ring-[0.5cqw] ring-accent-400">
              { data?.profilePicture ? (
                <img src={data?.profilePicture} alt={`${data.fullName} verified portrait`} className="size-full object-cover" />
              ) : (
                <div className="grid size-full place-items-center text-white/50"><UserRound className="size-[12cqw]" /></div>
              )}
            </div>

            {/* details */}
            <div className="absolute left-[33.5cqw] right-[5cqw] top-[15cqw]">
              <p className="truncate text-[length:5.4cqw] font-extrabold leading-tight">{data.fullName}</p>
              <p className="mt-[0.6cqw] line-clamp-2 text-[length:2.8cqw] leading-snug text-brand-200">{data.institution || 'Institution not set'}</p>
              <dl className="mt-[2.6cqw] grid grid-cols-2 gap-x-[2cqw] gap-y-[1.8cqw]">
                <div>
                  <dt className="text-[length:2cqw] text-brand-300">Matric no.</dt>
                  <dd className="truncate text-[length:3cqw] font-semibold">{data.matricNumber || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[length:2cqw] text-brand-300">Level</dt>
                  <dd className="text-[length:3cqw] font-semibold">{data.level ? `${data.level} level` : '—'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[length:2cqw] text-brand-300">Department</dt>
                  <dd className="truncate text-[length:3cqw] font-semibold">{data.department || '—'}</dd>
                </div>
              </dl>
            </div>

            {/* footer */}
            <div className="absolute inset-x-[5cqw] bottom-[4.2cqw] flex items-end justify-between">
              <div>
                <p className="font-mono text-[length:4.4cqw] font-semibold tracking-[0.14em]">{formatCardNumber(number)}</p>
                <p className="mt-[0.6cqw] text-[length:2cqw] text-brand-300">
                  Valid thru <span className="font-semibold text-white">{formatValidThru(data.expiresAt)}</span>
                </p>
              </div>
              <div className="flex items-center gap-[1.4cqw] rounded-full bg-emerald-400/15 px-[2.2cqw] py-[1cqw] text-emerald-300 ring-1 ring-emerald-300/30">
                <BadgeCheck className="size-[3.2cqw]" />
                <span className="text-[length:2.2cqw] font-semibold">Face verified</span>
              </div>
            </div>

            {preview && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <span className="-rotate-12 text-[length:11cqw] font-black tracking-[0.25em] text-white/15">PREVIEW</span>
              </div>
            )}
          </div>

          {/* BACK */}
          <div className="absolute inset-0 overflow-hidden rounded-[4.5cqw] bg-slate-900 text-slate-200 shadow-2xl shadow-slate-900/30 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="absolute inset-x-0 top-[7cqw] h-[10cqw] bg-black" />
            <div className="absolute inset-x-[5cqw] top-[21cqw] flex items-center gap-[3cqw]">
              <div className="h-[8cqw] flex-1 rounded-[1cqw] bg-[repeating-linear-gradient(135deg,#e2e8f0,#e2e8f0_1.2cqw,#f8fafc_1.2cqw,#f8fafc_2.4cqw)]" />
              <div className="grid size-[10cqw] place-items-center rounded-full bg-[conic-gradient(from_0deg,#a5b4fc,#fcd34d,#6ee7b7,#f9a8d4,#a5b4fc)] opacity-90">
                <BadgeCheck className="size-[5cqw] text-slate-900/70" />
              </div>
            </div>
            <div className="absolute inset-x-[5cqw] top-[34cqw] space-y-[1.4cqw] text-[length:2.4cqw] leading-snug text-slate-400">
              <p>This card is the property of {APP_NAME} and is issued to the verified student named on the front. It is not transferable.</p>
              <p>The portrait is a live face capture matched to the holder’s profile photo at the time of issue.</p>
            </div>
            <div className="absolute inset-x-[5cqw] bottom-[4.5cqw] flex items-end justify-between text-[length:2.2cqw] text-slate-400">
              <span>Issued {formatDate(data.issuedAt)}</span>
              <span className="font-mono tracking-widest text-slate-300">{formatCardNumber(number)}</span>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={() => setFlipped((f) => !f)}
        className="mx-auto mt-5 flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 print:hidden"
      >
        <RotateCw className="size-4" />
        {flipped ? 'Show front' : 'Show back'}
      </button>
    </div>
  );
}
