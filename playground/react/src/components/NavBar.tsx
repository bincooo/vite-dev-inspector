import Glyph from './Glyph';

interface NavItem {
  label: string;
  href: string;
  current?: boolean;
  github?: boolean;
}

export default function NavBar({
  mode = 'horizontal',
  items = [],
}: {
  mode?: string;
  items?: NavItem[];
}) {
  return (
    <nav className={`navbar ${mode}`} aria-label="主导航">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={item.current ? 'page' : undefined}
          target={item.current ? undefined : '_blank'}
          rel="noopener noreferrer"
          className={`nav-link${item.github ? ' nav-github' : ''}`}
          aria-label={item.label}
        >
          {item.github && (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="currentColor"
            >
              <path d="M12 .7a11.57 11.57 0 0 0-3.66 22.54c.58.1.79-.25.79-.56v-2.17c-3.22.7-3.9-1.36-3.9-1.36-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.28-5.27-5.72 0-1.26.45-2.3 1.19-3.1-.12-.3-.51-1.48.11-3.07 0 0 .98-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.64 1.59.24 2.77.12 3.07.74.8 1.19 1.84 1.19 3.1 0 4.45-2.71 5.42-5.29 5.71.42.36.79 1.07.79 2.16v3.18c0 .31.21.67.8.56A11.57 11.57 0 0 0 12 .7Z" />
            </svg>
          )}
          <span>{item.label}</span>
          {!item.current && !item.github && <Glyph name="external" />}
        </a>
      ))}
    </nav>
  );
}
