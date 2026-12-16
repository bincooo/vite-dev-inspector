// overlay tsconfig 未引用 vite/client，这里声明随 IIFE 内联的本地样式和矢量图。
declare module '*.css?inline' {
  const css: string;
  export default css;
}

declare module '*.svg?raw' {
  const svg: string;
  export default svg;
}
