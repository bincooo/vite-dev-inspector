import Glyph from './Glyph';

export default function Footer({
  copyright = new Date().getFullYear(),
}: {
  copyright?: number | string;
}) {
  return (
    <footer className="footer">
      <div className="page-width footer-inner">
        <span>© {copyright} Vite Dev Inspector</span>
        <a href="#top">
          返回顶部
          <Glyph name="top" />
        </a>
      </div>
    </footer>
  );
}
