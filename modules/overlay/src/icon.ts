/** 物料与自定义按钮共用的图标渲染：文本、内联 SVG、Iconify。 */
const iconify = /^i-([a-z0-9][a-z0-9-]*):([a-z0-9-]+)$/i;
const cache = new Map<string, string>();

function paintSvg(container: HTMLElement, svg: string) {
  container.innerHTML = svg;
  const element = container.firstElementChild;
  if (element?.tagName.toLowerCase() === 'svg') {
    element.setAttribute('width', '1em');
    element.setAttribute('height', '1em');
  }
}

export function renderIcon(
  container: HTMLElement,
  icon: string | undefined,
  fallback: string | SVGSVGElement,
): void {
  if (!icon) {
    container.replaceChildren(fallback);
    return;
  }
  if (icon.trim().startsWith('<svg')) {
    paintSvg(container, icon);
    return;
  }
  const match = iconify.exec(icon);
  if (!match) {
    container.textContent = icon;
    return;
  }
  const cached = cache.get(icon);
  if (cached) return paintSvg(container, cached);

  // 网络不可用时保留本地图标或文本。切换物料后只缓存，不再更新旧 DOM。
  container.replaceChildren(fallback);
  const [, prefix, name] = match;
  fetch(`https://api.iconify.design/${prefix}/${name}.svg`)
    .then((response) => (response.ok ? response.text() : null))
    .then((svg) => {
      if (!svg?.includes('<svg')) return;
      cache.set(icon, svg);
      if (container.isConnected) paintSvg(container, svg);
    })
    .catch(() => {
      /* 非必需资源，失败不阻塞编辑。 */
    });
}
