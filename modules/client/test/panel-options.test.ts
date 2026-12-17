import { describe, expect, it } from 'vitest';
import { buildCfgJson } from '../src/pluginkit/config';
import {
  DEFAULT_OPTIONS,
  type InspectorOptions,
} from '../src/pluginkit/options';

/** 与 Vite 插件一致：DEFAULT_OPTIONS 覆盖用户配置后再序列化。 */
function cfg(overrides: InspectorOptions = {}) {
  const resolved = { ...DEFAULT_OPTIONS, ...overrides };
  return JSON.parse(buildCfgJson(resolved, ['/app']));
}

describe('面板默认显隐选项', () => {
  it('默认两者都显示，并随配置序列化进页面', () => {
    const config = cfg();
    expect(DEFAULT_OPTIONS.componentPanel).toBe(true);
    expect(DEFAULT_OPTIONS.propPanel).toBe(true);
    expect(config.componentPanel).toBe(true);
    expect(config.propPanel).toBe(true);
  });

  it('可分别关闭物料面板与属性面板', () => {
    expect(cfg({ componentPanel: false })).toMatchObject({
      componentPanel: false,
      propPanel: true,
    });
    expect(cfg({ componentPanel: false, propPanel: false })).toMatchObject({
      componentPanel: false,
      propPanel: false,
    });
  });

  it('关闭面板不影响其余配置与物料条目', () => {
    const config = cfg({
      propPanel: false,
      plugins: [{ name: 'demo', groups: [] }],
    });
    expect(config.toggleBtn).toBe(true);
    expect(config.attrName).toBe('data-source-file');
    expect(config.componentEntries).toEqual([{ name: 'demo', groups: [] }]);
  });
});
