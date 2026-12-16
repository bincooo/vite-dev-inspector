import './index.css';
import { usageCode, installCode } from './data/pluginCode';
import { features, steps, interactions } from './data/content';
import { codeBlock, faqHtml } from './render';
export { esc } from './render';

const onlineDemos = [
  { name: 'vue', url: 'https://1i0k2-loc.hf.space/' },
  { name: 'react', url: 'https://1i0k2-mcp.hf.space/' },
  { name: 'uniapp', url: 'https://1i0k2-iloc.hf.space/' },
];

const root = document.getElementById('root')!;
root.innerHTML = `
<div class="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
  <nav class="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-slate-100">
    <div class="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-200 text-white text-lg">👁</div>
        <span class="font-bold text-lg text-slate-800">Vue Dev <span class="text-emerald-500">Inspector</span></span>
        <span class="hidden sm:inline-flex items-center px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full border border-emerald-100">AST + pnpm</span>
      </div>
      <div class="hidden md:flex items-center gap-8 text-sm text-slate-500">
        <a href="#features" class="hover:text-slate-800">特性</a><a href="#online-demos" class="hover:text-slate-800">在线体验</a><a href="#guide" class="hover:text-slate-800">使用指南</a>
      </div>
      <a href="#guide" class="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 shadow-md shadow-emerald-200">快速开始 →</a>
    </div>
  </nav>

  <section class="relative pt-20 pb-24 overflow-hidden">
    <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-to-br from-emerald-100/40 via-teal-50/30 to-transparent rounded-full blur-3xl -z-10"></div>
    <div class="max-w-4xl mx-auto px-6 text-center">
      <div class="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-xs font-medium rounded-full mb-6 border border-emerald-100">✨ 基于 AST · pnpm Monorepo · Vite Plugin</div>
      <h1 class="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight mb-6">基于 <span class="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">AST 遍历</span> 精确定位<br/>Vue 组件源码</h1>
      <p class="text-lg text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">通过 <code class="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono text-slate-700">@vue/compiler-sfc</code> 解析 AST，<code class="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono text-slate-700">overlay</code> 子工程独立编译审查 UI，pnpm monorepo 多包架构，可视化编辑属性 / 插入 / 删除。</p>
      <div class="flex flex-wrap items-center justify-center gap-4 mb-12">
        <a href="#guide" class="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white font-medium rounded-xl hover:bg-emerald-600 shadow-lg shadow-emerald-200">⚡ 快速开始</a>
        <a href="https://github.com/bincooo/vite-dev-inspector" class="flex items-center gap-2 px-6 py-3 bg-white text-slate-700 font-medium rounded-xl border border-slate-200 hover:shadow-md">📂 查看 Monorepo 源码</a>
      </div>
      <div class="inline-flex items-center gap-3 bg-slate-900 rounded-xl px-5 py-3 shadow-2xl"><span class="text-slate-400">$</span><code class="text-sm text-slate-300 font-mono">pnpm add -D <span class="text-emerald-400">@vite-dev-inspector/core</span></code></div>
    </div>
  </section>

  <section class="py-16 bg-slate-50/50">
    <div class="max-w-5xl mx-auto px-6">
      <div class="text-center mb-10"><h2 class="text-2xl font-bold text-slate-900 mb-2">AST 编译管线</h2></div>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        ${steps
          .map(
            ([title, description, colors], index) => `
          <div class="relative p-5 rounded-xl border ${colors}">
            <div class="absolute -top-3 left-4 bg-white px-2 py-0.5 rounded-full text-xs font-bold text-slate-400 border border-slate-200">Step ${index + 1}</div>
            <h3 class="font-semibold text-slate-800 text-sm mb-1.5 mt-1">${title}</h3>
            <p class="text-xs text-slate-500 leading-relaxed">${description}</p>
            ${index < steps.length - 1 ? '<span class="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 text-slate-300 z-10">→</span>' : ''}
          </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>

  <section id="features" class="py-20">
    <div class="max-w-6xl mx-auto px-6">
      <div class="text-center mb-14"><h2 class="text-3xl font-bold text-slate-900 mb-3">核心特性</h2><p class="text-slate-500">基于 AST 的编译时分析，pnpm monorepo 多包架构</p></div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${features.map((f) => `<div class="p-6 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 hover:shadow-lg transition-all"><div class="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br ${f.gradient} shadow-lg text-2xl">${f.icon}</div><h3 class="text-lg font-semibold text-slate-800 mb-2">${f.title}</h3><p class="text-sm text-slate-500 leading-relaxed">${f.desc}</p></div>`).join('')}
      </div>
    </div>
  </section>

  <section id="demo" class="py-20 bg-gradient-to-b from-slate-50 to-white">
    <div class="max-w-4xl mx-auto px-6">
      <div class="text-center mb-12">
        <div class="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-medium rounded-full mb-4 border border-emerald-100">👁 审查模式说明</div>
        <h2 class="text-3xl font-bold text-slate-900 mb-3">交互能力一览</h2>
        <p class="text-slate-500 max-w-lg mx-auto">开启审查模式后，鼠标悬停可查看标签名，右键可编辑属性、插入组件或删除元素</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${interactions
          .map(
            ([title, description]) => `
          <div class="p-5 rounded-xl bg-white border border-slate-100 hover:border-slate-200 hover:shadow-md transition-all">
            <h3 class="font-semibold text-slate-800 text-sm mb-2">${title}</h3>
            <p class="text-xs text-slate-500 leading-relaxed">${description}</p>
          </div>`,
          )
          .join('')}
      </div>
      <div class="mt-8 p-5 bg-amber-50 rounded-xl border border-amber-100">
        <p class="text-sm text-amber-700 leading-relaxed">💡 <strong>触发方式：</strong>点击右下角的小猫或按快捷键 <kbd class="px-2 py-1 bg-white rounded border border-amber-200 text-xs font-mono">Alt+Shift+I</kbd> 开启审查。选中后按住 Ctrl 拖动可移动元素，按 Esc 逐级退出。</p>
      </div>
    </div>
  </section>

  <section id="online-demos" class="py-20 bg-slate-50/50">
    <div class="max-w-6xl mx-auto px-6">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-bold text-slate-900 mb-3">在线体验</h2>
        <p class="text-slate-500">直接在文档中体验，也可以在新窗口打开。</p>
      </div>
      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5">
          <div role="tablist" aria-label="选择在线体验" class="flex gap-5">
            ${onlineDemos
              .map(
                ({ name }, index) =>
                  `<button type="button" role="tab" id="demo-tab-${index}" aria-controls="demo-panel-${index}" aria-selected="${index === 0}" tabindex="${index === 0 ? '0' : '-1'}" data-demo-tab="${index}" class="border-b-2 px-1 py-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${index === 0 ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}">${name}</button>`,
              )
              .join('')}
          </div>
          <a id="demo-open" href="${onlineDemos[0].url}" target="_blank" rel="noopener noreferrer" class="py-3 text-sm font-medium text-emerald-600 hover:text-emerald-700">在新窗口打开 ↗</a>
        </div>
        ${onlineDemos
          .map(
            ({ name, url }, index) => `
          <div role="tabpanel" id="demo-panel-${index}" aria-labelledby="demo-tab-${index}"${index === 0 ? '' : ' hidden'}>
            <iframe ${index === 0 ? `src="${url}"` : `data-src="${url}"`} title="${name} 在线体验" loading="lazy" class="block w-full h-[620px] max-sm:h-[520px] border-0 bg-white"></iframe>
          </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>

  <section id="guide" class="py-20 bg-gradient-to-b from-white to-slate-50">
    <div class="max-w-4xl mx-auto px-6">
      <div class="text-center mb-14"><div class="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-600 text-xs font-medium rounded-full mb-4 border border-teal-100">⚡ 快速开始</div><h2 class="text-3xl font-bold text-slate-900 mb-3">三步接入</h2></div>
      <div class="max-w-2xl mx-auto space-y-8">
        <div><div class="flex items-center gap-3 mb-3"><div class="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-emerald-200">1</div><h4 class="font-semibold text-slate-800">安装依赖</h4></div>${codeBlock(installCode, 'Terminal')}</div>
        <div><div class="flex items-center gap-3 mb-3"><div class="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-emerald-200">2</div><h4 class="font-semibold text-slate-800">配置 Vite 插件</h4></div>${codeBlock(usageCode, 'vite.config.ts')}</div>
        <div><div class="flex items-center gap-3 mb-3"><div class="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-emerald-200">3</div><h4 class="font-semibold text-slate-800">启动开发服务器</h4></div>
          <div class="flex flex-wrap gap-2 mt-3"><kbd class="px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 font-mono shadow-sm">Alt</kbd><span class="text-slate-400 self-center">+</span><kbd class="px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 font-mono shadow-sm">Shift</kbd><span class="text-slate-400 self-center">+</span><kbd class="px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-600 font-mono shadow-sm">I</kbd><span class="text-sm text-slate-400 self-center ml-2">开启/关闭审查模式</span></div>
        </div>
      </div>
    </div>
  </section>

  <section id="faq" class="py-20 bg-gradient-to-b from-slate-50 to-white">
    <div class="max-w-3xl mx-auto px-6">
      <div class="text-center mb-12"><h2 class="text-3xl font-bold text-slate-900 mb-3">常见问题</h2></div>
      <div class="space-y-3" id="faq-list">
        ${faqHtml()}
      </div>
    </div>
  </section>

  <section class="py-20"><div class="max-w-4xl mx-auto px-6"><div class="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-10 md:p-14 text-center text-white relative overflow-hidden"><div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3"></div><div class="relative z-10"><h2 class="text-3xl md:text-4xl font-bold mb-4">AST 级别的精确审查</h2><p class="text-emerald-100 max-w-lg mx-auto mb-8 leading-relaxed">pnpm monorepo 多包管理，编译器 AST 精确遍历每个节点。</p></div></div></div></section>

  <footer class="py-10 border-t border-slate-100"><div class="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4"><div class="flex items-center gap-2"><div class="w-7 h-7 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-sm">👁</div><span class="text-sm font-semibold text-slate-700">Vite Dev Inspector</span><span class="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-100 font-bold">AST + pnpm</span></div><p class="text-xs text-slate-400">基于 @vue/compiler-sfc AST 遍历 · pnpm monorepo · 零生产影响</p><div class="flex items-center gap-4 text-xs text-slate-400"><span>MIT License</span><span>·</span><span>Vue 3</span><span>·</span><span>Vite 5+</span></div></div></footer>
</div>`;

const faq = document.getElementById('faq-list')!;
faq.addEventListener('click', (event) => {
  const button =
    event.target instanceof Element &&
    event.target.closest<HTMLButtonElement>('button[data-faq]');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') === 'true';
  faq.innerHTML = faqHtml(open ? null : Number(button.dataset.faq));
});

const demoTabs = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-demo-tab]'),
);
const demoPanels = Array.from(
  document.querySelectorAll<HTMLElement>(
    '[role="tabpanel"][id^="demo-panel-"]',
  ),
);
const demoOpen = document.getElementById('demo-open') as HTMLAnchorElement;
function selectDemo(index: number) {
  demoTabs.forEach((tab, i) => {
    const selected = i === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    tab.classList.toggle('border-emerald-500', selected);
    tab.classList.toggle('text-emerald-600', selected);
    tab.classList.toggle('border-transparent', !selected);
    tab.classList.toggle('text-slate-500', !selected);
    tab.classList.toggle('hover:text-slate-800', !selected);
    demoPanels[i].hidden = !selected;
  });
  const frame = demoPanels[index].querySelector('iframe');
  if (frame?.dataset.src) {
    frame.src = frame.dataset.src;
    delete frame.dataset.src;
  }
  demoOpen.href = onlineDemos[index].url;
}
demoTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectDemo(index));
  tab.addEventListener('keydown', (event) => {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % demoTabs.length;
    else if (event.key === 'ArrowLeft')
      next = (index + demoTabs.length - 1) % demoTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = demoTabs.length - 1;
    else return;
    event.preventDefault();
    selectDemo(next);
    demoTabs[next].focus();
  });
});
