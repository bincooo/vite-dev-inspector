/**
 * @vite-dev-inspector/shared/node — Node 侧工具（原 @vite-dev-inspector/utils）。
 *
 * 单独成 entry：paths.ts 依赖 node:fs / node:path / node:url，
 * 根入口 shared/index.js 会被 overlay 的浏览器 IIFE 直接引用，
 * 绝不能把 Node 内置模块带进浏览器产物。
 */
export * from './node/cdn';
export * from './node/paths';
