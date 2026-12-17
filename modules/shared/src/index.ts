export * from './options';
export * from './componentConfig';
export * from './hump';
export * from './material';
export * from './mcp';
export * from './extensibility';
export * from './editor-types';
// 保持原入口；插件、服务端和 overlay 共用的编解码另有 ./source-ref 子路径。
export {
  SOURCE_REF_RE,
  SOURCE_CLASS_PREFIX,
  encodeSourceClass,
  decodeSourceClass,
  type SourceRef,
} from './source-ref';
// host-bridge（浏览器运行时：window 轮询 / installHost 队列）不在此导出 --
// node 侧（core/client/uni）只消费常量与类型，不应加载 window 相关代码。
// 浏览器侧（overlay / antdv expand）从 `@vdi/shared/browser` 子路径取。
