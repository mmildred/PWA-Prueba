import React from 'react';

export const ProviderLogo = ({ logo, className = "w-10 h-10" }) => {
  const l = (logo || '').toLowerCase();

  if (l.includes('cfe')) {
    return (
      <div className={`${className} bg-emerald-600 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shadow-sm shadow-emerald-200 select-none`}>
        <span className="tracking-tighter">CFE</span>
      </div>
    );
  }

  if (l.includes('telmex')) {
    return (
      <div className={`${className} bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-sm shadow-blue-200 select-none`}>
        <span>TELMEX</span>
      </div>
    );
  }

  if (l.includes('telcel')) {
    return (
      <div className={`${className} bg-blue-700 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shadow-sm shadow-blue-300 select-none`}>
        <span className="text-[10px] tracking-tight">telcel</span>
      </div>
    );
  }

  if (l.includes('movistar') || l.includes('movi')) {
    return (
      <div className={`${className} bg-sky-500 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-sm shadow-sky-200 select-none`}>
        <span className="text-sm font-bold">M</span>
      </div>
    );
  }

  if (l.includes('att') || l.includes('at&t')) {
    return (
      <div className={`${className} bg-cyan-600 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-sm shadow-cyan-200 select-none`}>
        <span>AT&T</span>
      </div>
    );
  }

  if (l.includes('naturgy') || l.includes('gas')) {
    return (
      <div className={`${className} bg-amber-500 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-sm shadow-amber-200 select-none`}>
        <span>GAS</span>
      </div>
    );
  }

  if (l.includes('izzi')) {
    return (
      <div className={`${className} bg-rose-600 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-sm shadow-rose-200 select-none`}>
        <span>izzi</span>
      </div>
    );
  }

  if (l.includes('sky') || l.includes('vetv')) {
    return (
      <div className={`${className} bg-indigo-700 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-sm shadow-indigo-200 select-none`}>
        <span>SKY</span>
      </div>
    );
  }

  if (l.includes('agua') || l.includes('sacmex')) {
    return (
      <div className={`${className} bg-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-sm shadow-teal-200 select-none`}>
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
        </svg>
      </div>
    );
  }

  return (
    <div className={`${className} bg-slate-700 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-sm select-none`}>
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    </div>
  );
};
