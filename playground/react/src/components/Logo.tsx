export default function Logo({
  size: _size = 'medium',
  href = '/',
}: {
  size?: string;
  href?: string;
}) {
  return (
    <a href={href} className="logo">
      <svg className="logo-icon" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="13" height="13" rx="3.2" fill="#10b981" />
        <rect x="17" y="1" width="13" height="13" rx="3.2" fill="#3794f6" />
        <rect x="1" y="17" width="13" height="13" rx="3.2" fill="#39c7ae" />
        <path
          d="M17 17l14 5.4-6.1 2.2-2.3 6.3Z"
          fill="currentColor"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
      </svg>
      <span className="logo-text">Vite Dev Inspector</span>
    </a>
  );
}
