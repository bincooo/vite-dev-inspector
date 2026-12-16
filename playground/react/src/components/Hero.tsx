import Glyph from './Glyph';

export default function Hero({ height = '320px' }: { height?: string }) {
  const dev = import.meta.env.DEV;

  // 使用插件自己的开关，不复制审查逻辑。
  function inspect() {
    (
      document.querySelector('.__vdi-gear-btn') as HTMLButtonElement | null
    )?.click();
  }

  return (
    <section
      className="hero"
      style={{ '--hero-height': height } as React.CSSProperties}
      aria-labelledby="designer-title"
    >
      <div className="hero-eyebrow">
        React 19
        <span> / </span>
        Playground
      </div>
      <h1 id="designer-title" className="hero-title">
        页面设计器
      </h1>
      <p className="hero-desc">
        直接在页面上选取组件，
        <span>实时编辑 React 源码。</span>
      </p>
      {dev ? (
        <div className="hero-actions">
          <button type="button" className="launch" onClick={inspect}>
            <Glyph name="inspect" />
            开启审查
          </button>
          <span className="shortcut" aria-label="快捷键 Alt + Shift + I">
            <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>I</kbd>
          </span>
          <span className="inspect-status">
            <Glyph name="inspect" />
            审查中
            <kbd>Esc</kbd> 退出
          </span>
        </div>
      ) : (
        <a className="launch" href="#components">
          浏览组件示例 ↓
        </a>
      )}
    </section>
  );
}
