/** CDN 构造器同步返回扩展脚本的完整 URL；下载由浏览器负责。 */
export type CdnBuilder = (pkg: string, version: string) => string;

let cdnBuilder: CdnBuilder | undefined = (pkg, version) =>
  `//cdn.jsdelivr.net/npm/${pkg}@${version}/dist/expand.iife.js`;

/** 默认使用 jsDelivr；显式传 undefined 清空。 */
export function setCdnBuilder(builder: CdnBuilder | undefined): void {
  cdnBuilder = builder;
}

export function getCdnBuilder(): CdnBuilder | undefined {
  return cdnBuilder;
}

export function buildCdnUrl(pkg: string, version: string): string {
  if (!cdnBuilder) {
    throw new Error(
      '[vdi] cdn builder 未注册；请通过 setCdnBuilder 设置构造器',
    );
  }
  return cdnBuilder(pkg, version);
}
