// 仅使用本地路径，图标与所在控件共用颜色。
const paths: Record<string, string> = {
  inspect:
    'M9 3H4a1 1 0 0 0-1 1v5m12-6h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5M10 10l11 4.5-4.6 1.9-1.9 4.6Z',
  select:
    'M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3M10 10l11 4.3-4.7 2-2 4.7Z M16.3 16.3l5 5',
  edit: 'M3 6h4m4 0h10M7 6a2 2 0 1 1 4 0 2 2 0 0 1-4 0M3 12h10m4 0h4m-8 0a2 2 0 1 1 4 0 2 2 0 0 1-4 0M3 18h3m4 0h11m-15 0a2 2 0 1 1 4 0 2 2 0 0 1-4 0',
  menu: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 8h18M7 12h10M7 16h6',
  grid: 'M4 3h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 1-1Zm11 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1V4q0-1 1-1ZM4 14h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1Zm11 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1v-5q0-1 1-1Z',
  list: 'M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13',
  external: 'M5 19 19 5M6 5h13v13',
  top: 'M12 21V4M4 12l8-8 8 8',
  press:
    'M10 17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M7 9h5m0 3 9 4-3.6 1.4L16 21Zm5.4 5.4L21 21',
  form: 'M15 4h3q2 0 2 2v13q0 2-2 2H6q-2 0-2-2V6q0-2 2-2h3m0-2h6v4H9zM8 11h8m-8 5h5',
  tag: 'M3 5q0-2 2-2h7l9 9a2 2 0 0 1 0 2.8L14.8 21a2 2 0 0 1-2.8 0l-9-9ZM9.3 8A1.3 1.3 0 1 1 6.7 8a1.3 1.3 0 0 1 2.6 0Z',
  bell: 'M5.5 10a6.5 6.5 0 1 1 13 0c0 3.5 1 5 2 6.3q.5 1.2-1 1.2h-15q-1.5 0-1-1.2c1-1.3 2-2.8 2-6.3ZM12 2v1.5M10 21q2 2 4 0',
  card: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M6 14h7',
  carousel:
    'M8 4h8q2 0 2 2v12q0 2-2 2H8q-2 0-2-2V6q0-2 2-2ZM2 7v10m20-10v10M10 16h4',
  events: 'M2 12h5l3-8 4 16 3-8h5',
  modal: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18',
  drawer: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM13 4v16',
};

export default function Glyph({ name }: { name: string }) {
  return (
    <svg
      className="glyph"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
