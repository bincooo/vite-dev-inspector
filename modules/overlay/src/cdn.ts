/** 复用正在加载或已成功加载的脚本。失败时清除记录，允许下次打开编辑器重试。 */
const scripts = new Map<string, Promise<void>>();

export function loadScriptOnce(src: string): Promise<void> {
  const existing = scripts.get(src);
  if (existing) return existing;
  const pending = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      scripts.delete(src);
      reject(new Error('Failed to load ' + src));
    };
    document.head.appendChild(script);
  });
  scripts.set(src, pending);
  return pending;
}
