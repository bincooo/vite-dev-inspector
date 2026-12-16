import Glyph from './Glyph';

/** 指南卡片（非 antd Card）：单击选中 / 双击编辑 / 右键操作。 */
export default function Card({
  title,
  icon = 'select',
  shadow = 'none',
  desc = '',
}: {
  title: string;
  icon?: string;
  shadow?: string;
  desc?: string;
}) {
  return (
    <article className={`card${shadow ? ` shadow-${shadow}` : ''}`}>
      <span className="card-icon">
        {['select', 'edit', 'menu'].includes(icon) ? (
          <Glyph name={icon} />
        ) : (
          icon
        )}
      </span>
      <h3 className="card-title">{title}</h3>
      {desc && <p className="card-desc">{desc}</p>}
    </article>
  );
}
