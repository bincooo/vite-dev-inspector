import Logo from './Logo';
import NavBar from './NavBar';

const navItems = [
  { label: '在线演示', href: '#top', current: true },
  { label: '使用文档', href: 'https://bincooo.github.io/vite-dev-inspector' },
  {
    label: 'GitHub',
    href: 'https://github.com/bincooo/vite-dev-inspector',
    github: true,
  },
];

export default function Header({
  fixed = false,
  theme: _theme = 'light',
}: {
  fixed?: boolean;
  theme?: string;
}) {
  return (
    <header className={`header${fixed ? ' fixed' : ''}`}>
      <div className="page-width header-inner">
        <Logo size="large" href="/" />
        <NavBar mode="horizontal" items={navItems} />
      </div>
    </header>
  );
}
