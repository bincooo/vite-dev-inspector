import { faqs } from './data/content';

/** Escape HTML */
export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ──────── Code block renderer ──────── */
export function codeBlock(code: string, title?: string): string {
  const lines = code.split('\n');
  const numbered = lines
    .map(
      (l, i) =>
        `<div class="flex"><span class="select-none text-slate-600 w-8 text-right mr-4 text-xs leading-relaxed flex-shrink-0">${i + 1}</span><span>${esc(l)}</span></div>`,
    )
    .join('');
  return `<div class="rounded-xl overflow-hidden border border-slate-700/50 bg-[#1e1e2e] shadow-2xl">
    ${title ? `<div class="flex items-center gap-2 px-4 py-3 bg-[#181825] border-b border-slate-700/50"><div class="flex gap-1.5"><div class="w-3 h-3 rounded-full bg-red-500/80"></div><div class="w-3 h-3 rounded-full bg-yellow-500/80"></div><div class="w-3 h-3 rounded-full bg-green-500/80"></div></div><span class="text-xs text-slate-400 ml-2 font-mono">${esc(title)}</span></div>` : ''}
    <pre class="p-4 overflow-x-auto text-sm leading-relaxed text-slate-300 font-mono">${numbered}</pre>
  </div>`;
}

/** 初次渲染和切换问题使用同一份模板。 */
export function faqHtml(open: number | null = null) {
  return faqs
    .map(({ q, a }, i) => {
      const expanded = open === i;
      return `<div class="bg-white rounded-xl border border-slate-100 overflow-hidden hover:border-slate-200 transition-colors">
      <button data-faq="${i}" aria-expanded="${expanded}" class="w-full flex items-center justify-between p-5 text-left">
        <span class="text-sm font-medium text-slate-700 pr-4">${esc(q)}</span>
        <span class="text-slate-400 flex-shrink-0">${expanded ? '▾' : '▸'}</span>
      </button>
      ${expanded ? `<div class="px-5 pb-5 -mt-1"><p class="text-sm text-slate-500 leading-relaxed">${esc(a)}</p></div>` : ''}
    </div>`;
    })
    .join('');
}
