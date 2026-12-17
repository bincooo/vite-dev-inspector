/* global fetch, console */
/** 直接验证构建产物，覆盖 tsup 打包、Vite 钩子、物料和服务端间的边界。 */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import ts from 'typescript';
import { URL } from 'node:url';
import inspector, {
  buildCfgJson,
  createScanStore,
  DEFAULT_OPTIONS,
  loadOverlayScript,
} from '../modules/platform/vue/dist/index.js';
import inspectorUni from '../modules/platform/uni/dist/index.js';
import inspectorReact from '../modules/platform/react/dist/index.js';
import antdv from '../material/antdv/dist/index.js';
import antdReact from '../material/antd/dist/index.js';
import elementPlus from '../material/element-plus/dist/index.js';
import {
  getJsxChildText,
  updateJsxChildText,
} from '../modules/client/dist/index.js';
import uview from '../material/uview/dist/index.js';

const page = '<html><body><div id="app"></div></body></html>';
const source =
  '<script setup>const x = 1</script>\n<template>\n  <div title="示例"></div>\n</template>\n';
const items = (catalog) => catalog.groups.flatMap((group) => group.items);

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'vdi-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'Demo.vue');
  writeFileSync(file, source);
  return { root, file };
}

test('物料支持全局注册、按需引入、嵌套标签和独立的属性选项', () => {
  const global = items(antdv());
  const local = items(antdv(true));
  // hump 同时接受对象形式，与布尔简写等价。
  assert.deepEqual(items(antdv({ hump: true })), local);
  assert.deepEqual(items(antdv({ hump: false })), global);
  assert.equal(global.length, 84);
  assert.equal(local.length, global.length);
  assert.equal(items(uview()).length, 79);
  assert.ok(global.every((item) => item.tag.startsWith('a-') && !item.imports));
  for (const name of ['DateRangePicker', 'TextArea', 'QRCode']) {
    assert.ok(local.some((item) => item.tag === name));
  }
  const group = local.find((item) => item.tag === 'RadioGroup');
  assert.deepEqual(group.imports, [
    "import { RadioGroup, Radio } from 'antdv-next';",
  ]);
  assert.match(group.snippet, /^<RadioGroup><Radio .*<\/Radio><\/RadioGroup>$/);
  global[0].attrs[0].options.pop();
  assert.notDeepEqual(global[0].attrs, items(antdv())[0].attrs);
});

test('hump 参数统一控制导包形式：antd 补 import、uview 转 PascalCase', () => {
  const plain = items(antdReact());
  const hump = items(antdReact({ hump: true }));
  assert.equal(hump.length, plain.length);
  // antd 标签本就是 PascalCase，hump 只改导包：单引号、去重、短名（Typography.Text → Typography）。
  const card = hump.find((item) => item.tag === 'Card');
  assert.deepEqual(card.imports, ["import { Card } from 'antd';"]);
  const badge = hump.find((item) => item.tag === 'Badge');
  assert.deepEqual(badge.imports, ["import { Badge, Button } from 'antd';"]);
  const typography = hump.find((item) => item.tag === 'Typography.Text');
  assert.deepEqual(typography.imports, ["import { Typography } from 'antd';"]);
  assert.ok(
    hump.every(
      (item) => item.tag === plain.find((p) => p.tag === item.tag).tag,
    ),
  );

  // uview 默认走 easycom 不带 import；hump 时 u-* 转 PascalCase 并指向 uview-pro。
  const uGlobal = items(uview());
  const uLocal = items(uview({ hump: true }));
  assert.equal(uLocal.length, uGlobal.length);
  const uTagged = uGlobal.filter((item) => item.tag.startsWith('u-'));
  assert.ok(uTagged.every((item) => !item.imports));
  assert.ok(
    uLocal
      .filter((item) => item.tag !== 'uni-view')
      .every((item) => item.imports?.length === 1 && !item.tag.includes('-')),
  );
  const uButton = uLocal.find((item) => item.tag === 'UButton');
  assert.deepEqual(uButton.imports, ["import { UButton } from 'uview-pro';"]);
  assert.match(uButton.snippet, /^<UButton[^>]*>/);

  // uni-app 内置标签（uni-view）不参与改名与导包。
  const uniView = uLocal.find((item) => item.tag === 'uni-view');
  assert.equal(uniView.imports, undefined);
  assert.equal(uniView.snippet, '<uni-view>块级布局</uni-view>');
});

test('Element Plus 物料：el-* 全局标签、PascalCase 按需导入与独立属性选项', () => {
  const global = items(elementPlus());
  const local = items(elementPlus(true));
  assert.equal(global.length, local.length);
  assert.ok(global.length >= 80);
  assert.equal(elementPlus().name, 'element-plus');
  assert.ok(
    global.every((item) => item.tag.startsWith('el-') && !item.imports),
  );
  assert.ok(local.every((item) => !item.tag.includes('-') && item.imports));

  // 嵌套子组件一起转 PascalCase，并按出现顺序去重成一条 import。
  const select = local.find((item) => item.tag === 'ElSelect');
  assert.deepEqual(select.imports, [
    "import { ElSelect, ElOption } from 'element-plus';",
  ]);
  assert.match(
    select.snippet,
    /^<ElSelect[^>]*>\s*<ElOption[^>]*\/>\s*<\/ElSelect>$/,
  );
  const button = local.find((item) => item.tag === 'ElButton');
  assert.deepEqual(button.imports, [
    "import { ElButton } from 'element-plus';",
  ]);

  // 属性表按库语义独立构造，互不共享可变数组。
  const buttonAttrs = items(elementPlus()).find(
    (item) => item.tag === 'el-button',
  ).attrs;
  assert.ok(
    buttonAttrs.some(
      (attr) => attr.name === 'type' && attr.options.includes('text'),
    ),
  );
  buttonAttrs[0].options.pop();
  assert.notDeepEqual(
    buttonAttrs,
    items(elementPlus()).find((item) => item.tag === 'el-button').attrs,
  );

  // 序列化进页面配置时按 entry 收口，expand 不进 cfg。
  const config = JSON.parse(
    buildCfgJson({ ...DEFAULT_OPTIONS, plugins: [elementPlus()] }, ['.']),
  );
  assert.equal(config.componentEntries[0].name, 'element-plus');
  assert.equal(config.componentEntries[0].expand, undefined);
  assert.ok(config.componentEntries[0].groups.length >= 6);
});

test('同一份 overlay 随两插件发布，扩展脚本与页面配置分开注入', () => {
  const entry = {
    name: '</script>',
    groups: [],
    expand: '//example.org/expand.js',
  };
  const config = buildCfgJson({ ...DEFAULT_OPTIONS, plugins: [entry] }, []);
  assert.ok(!config.includes('</script>'));
  assert.deepEqual(JSON.parse(config).componentEntries, [
    { name: entry.name, groups: [] },
  ]);
  const overlay = loadOverlayScript();
  for (const pkg of [
    'modules/overlay',
    'modules/platform/vue',
    'modules/platform/uni',
  ]) {
    const file = new URL(`../${pkg}/dist/overlay.iife.js`, import.meta.url);
    assert.ok(readFileSync(file, 'utf8') === overlay, `${pkg} 的 IIFE 未同步`);
  }
  assert.match(overlay, /__vdi-code-editor/);
  assert.doesNotMatch(overlay, /@import ['"]\.\/styles/);
  for (const plugin of [inspector, inspectorUni]) {
    const instance = plugin({ platform: 'h5', plugins: [entry] });
    instance.configResolved({ root: '.', command: 'serve' });
    const html = instance.transformIndexHtml(page);
    const start = html.indexOf(overlay);
    assert.ok(start > html.indexOf('window.__DEV_INSPECTOR_CFG__='));
    assert.ok(html.indexOf(`src="${entry.expand}"`) > start);
  }
});

test('插件工厂的 pluginName / meta 随注入脚本一起序列化', () => {
  function demoPlugin() {
    return { init() {} };
  }
  demoPlugin.pluginName = 'demo-plugin';
  demoPlugin.meta = {
    dependencies: ['vdi.foundation'],
    eventPrefix: 'demo',
    preferenceDeclaration: { size: { default: 'lg' } },
  };
  const instance = inspector({ plugins: [demoPlugin] });
  instance.configResolved({ root: '.', command: 'serve' });
  const html = instance.transformIndexHtml(page);
  assert.match(html, /__vdi_plugins__\.register/);
  assert.match(html, /demo-plugin/);
  // meta 是对象，必须一并 JSON 序列化挂到工厂上，页面侧才能按依赖拓扑初始化。
  assert.match(html, /vdi\.foundation/);
  assert.match(html, /preferenceDeclaration/);
  assert.match(html, /"eventPrefix":"demo"/);
});

test('各平台插件将独立平台标识注入 overlay 配置', () => {
  const plugins = [
    [inspector(), 'vue'],
    [inspectorUni({ platform: 'h5' }), 'uni'],
    [inspectorReact(), 'react'],
  ];
  for (const [plugin, platform] of plugins) {
    plugin.configResolved({ root: '.', command: 'serve' });
    const html = plugin.transformIndexHtml(
      '<html><head></head><body></body></html>',
    );
    const json = html.match(
      /window\.__DEV_INSPECTOR_CFG__=(\{[^\n]*\});<\/script>/,
    )?.[1];
    assert.ok(json, `配置缺失：${platform}`);
    assert.equal(JSON.parse(json).platform, platform);
  }
});

test('生产构建、禁用和非浏览器 uni 平台不挂载中间件或改写源码', () => {
  for (const [instance, command] of [
    [inspector(), 'build'],
    [inspectorUni(), 'build'],
    [inspector({ enabled: false }), 'serve'],
    [inspectorUni({ platform: 'mp-weixin' }), 'serve'],
  ]) {
    instance.configResolved({ root: tmpdir(), command });
    instance.configureServer({
      middlewares: { use: assert.fail },
      config: { logger: { info() {} } },
    });
    assert.equal(instance.transform(source, join(tmpdir(), 'Demo.vue')), null);
    assert.equal(instance.transformIndexHtml(page), page);
  }
});

test('uni 前置插件添加的包裹行不参与定位，原始标签仍指向磁盘坐标', (t) => {
  const { root, file } = fixture(t);
  const instance = inspectorUni({ platform: 'h5' });
  instance.configResolved({ root, command: 'serve' });
  const wrapped = source
    .replace('<template>', '<template>\n<global-ku-root>')
    .replace('</template>', '</global-ku-root>\n</template>');
  const { code } = instance.transform(wrapped, file);
  assert.ok(code.includes('<global-ku-root>'));
  assert.ok(code.includes('data-source-file="r0:Demo.vue:3:3"'));
});

/** 用流直接调用 Vite 中间件，不监听端口、不打开本机 IDE。 */
function api(instance) {
  let handler;
  instance.configureServer({
    middlewares: {
      use(fn) {
        handler = fn;
      },
    },
  });
  return async (route, payload) => {
    const req =
      payload instanceof Readable
        ? payload
        : Readable.from(payload === undefined ? [] : [JSON.stringify(payload)]);
    req.method = 'POST';
    req.url = '/__devInspectorApi__/' + route;
    const result = {};
    await handler(
      req,
      {
        setHeader() {},
        writeHead(status) {
          result.status = status;
        },
        end(body) {
          result.body = JSON.parse(body);
        },
      },
      assert.fail,
    );
    return result;
  };
}

test('请求分块落在中文字符中间时仍能解析文件名', async (t) => {
  const { root } = fixture(t);
  const instance = inspector();
  instance.configResolved({ root, command: 'serve' });
  const data = Buffer.from(JSON.stringify({ file: 'r0:示例.vue:3:3' }));
  const split = data.indexOf('示') + 1;
  const stream = Readable.from(
    [data.subarray(0, split), data.subarray(split)],
    { objectMode: false },
  );
  const result = await api(instance)('resolvePath', stream);
  assert.equal(result.status, 200);
  assert.equal(result.body.absolutePath, join(root, '示例.vue'));
});

test('从模板标记到服务端：多根定位、插入与 import 作为一次可撤销操作', async (t) => {
  const { root, file } = fixture(t);
  const catalog = antdv(true);
  const instance = inspector({
    projectRoots: ['./other', '.'],
    plugins: [catalog],
  });
  instance.configResolved({ root, command: 'serve' });
  const post = api(instance);
  const { code } = instance.transform(source, file);
  const ref = code.match(/data-source-file="([^"]+)"/)[1];
  assert.equal(ref, 'r1:Demo.vue:3:3');
  const at = { file: ref, line: 3, col: 3 };
  assert.equal((await post('getProps', at)).body.props[0].value, '示例');
  const { componentEntries } = (await post('getComponentConfig')).body;
  assert.equal('expand' in componentEntries[0], false);
  const { tag, snippet, imports } = items(componentEntries[0])[0];
  const edit = await post('insertComponent', {
    ...at,
    componentTag: tag,
    snippet,
    imports,
  });
  assert.equal(edit.status, 200);
  const updated = readFileSync(file, 'utf8');
  assert.ok(updated.includes(snippet));
  assert.ok(updated.includes(imports[0]));
  assert.equal((await post('getHistory')).body.canUndo, 1);
  await post('undo');
  assert.equal(readFileSync(file, 'utf8'), source);
  await post('redo');
  assert.equal(readFileSync(file, 'utf8'), updated);
});

test('MCP 端点：uuid 鉴权、initialize/tools/list/tools/call', async (t) => {
  const { root } = fixture(t);
  const instance = inspector({
    projectRoots: ['.'],
    mcpServer: { enabled: true, uuid: 'u-test-uuid' },
  });
  instance.configResolved({ root, command: 'serve' });
  const stack = [];
  instance.configureServer({
    middlewares: { use: (handler) => stack.push(handler) },
    config: { server: { port: 0, host: 'localhost' } },
  });
  assert.ok(stack.length >= 2, 'API 与 MCP 中间件均已挂载');
  const { createServer } = await import('node:http');
  const server = createServer((req, res) => {
    let i = 0;
    const next = () => {
      const handler = stack[i++];
      if (handler) handler(req, res, next);
      else {
        res.writeHead(404);
        res.end();
      }
    };
    next();
  });
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => server.close());
  const port = server.address().port;
  // 连接信息即鉴权：uuid 在路径里 /mcp/<uuid>。
  const url = `http://localhost:${port}/mcp/u-test-uuid`;
  const post = (body, target = url) =>
    fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  // 鉴权：路径即密钥——错 uuid 路径不路由（404），正确路径免 header。
  assert.equal(
    (
      await post(
        { jsonrpc: '2.0', id: 1, method: 'ping' },
        `http://localhost:${port}/mcp/wrong-uuid`,
      )
    ).status,
    404,
  );
  const init = await (
    await post({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26' },
    })
  ).json();
  assert.equal(init.result.serverInfo.name, 'vite-dev-inspector');
  const list = await (
    await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
  ).json();
  assert.equal(list.result.tools.length, 19);
  assert.ok(list.result.tools.some((tool) => tool.name === 'get_props'));
  const call = await (
    await post({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'get_selection', arguments: {} },
    })
  ).json();
  assert.ok(!call.result.isError, call.result.content?.[0]?.text);
  assert.ok(call.result.content[0].text.includes('selection'));
  const missing = await (
    await post({ jsonrpc: '2.0', id: 4, method: 'no_such_method' })
  ).json();
  assert.equal(missing.error.code, -32601);
});

test('componentScan：注释标签注册物料，缺必要参数 warn 排除', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'vdi-scan-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'components');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'Card.vue'),
    `/**
 * 该组件用于渲染客户信息卡片
 * @vdiImports import CustCard from './Card';
 * @vdiIcon i-ant-design:credit-card-outlined
 * @vdiTag CustCard
 * @vdiLabel 客户信息卡片
 * @vdiGroup 定制物料
 * @vdiParan text( 'title', '标题', { defaultValue: '标题' })
 * @vdiParan bool('bordered', '边框', 'true')
 * @vdiParan bool( 'hoverable', '悬浮效果')
 * @vdiParan text( 'size', '尺寸', { options: ['default', 'small'] })
 * @vdiParan event('@change', '值变化')
 * @vdiSnippet \\
 * <CustCard title="客户信息"> \\
 *      <p>客户... xxx</p>
 * </CustCard>
 */
<template><div /></template>
`,
  );
  writeFileSync(
    join(dir, 'Broken.vue'),
    `/**
 * @vdiTag Broken
 * @vdiSnippet <div/>
 */
<template><div /></template>
`,
  );
  writeFileSync(
    join(dir, 'Plain.vue'),
    `/** 普通文档注释，不含 @vdiTag。 */
<template><div /></template>
`,
  );
  const warns = [];
  const origWarn = console.warn;
  const origLog = console.log;
  console.warn = (...args) => warns.push(args.join(' '));
  console.log = () => {};
  let store;
  try {
    store = createScanStore(['./components'], root);
  } finally {
    console.warn = origWarn;
    console.log = origLog;
  }
  const groups = store.entry.groups;
  assert.equal(store.entry.name, '组件扫描');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].group, '定制物料');
  assert.equal(groups[0].items.length, 1);
  const item = groups[0].items[0];
  assert.equal(item.tag, 'CustCard');
  assert.equal(item.label, '客户信息卡片');
  assert.equal(item.icon, 'i-ant-design:credit-card-outlined');
  assert.deepEqual(item.imports, ["import CustCard from './Card';"]);
  assert.ok(item.snippet.startsWith('<CustCard title="客户信息">'));
  assert.ok(item.snippet.includes('</CustCard>'));
  assert.ok(!item.snippet.includes('\\'), '续行反斜杠不进入 snippet');
  const byName = Object.fromEntries(item.attrs.map((a) => [a.name, a]));
  assert.equal(byName.title.defaultValue, '标题');
  assert.equal(byName.bordered.defaultValue, 'true');
  assert.deepEqual(byName.bordered.options, ['true', 'false']);
  assert.ok(byName.bordered.setter.includes('BoolSetter'));
  assert.equal(byName.hoverable.defaultValue, undefined);
  assert.deepEqual(byName.size.options, ['default', 'small']);
  assert.equal(byName['@change'].group, '事件');
  assert.ok(
    warns.some((w) => w.includes('Broken.vue') && w.includes('缺少 @vdiLabel')),
    `缺必要参数应 warn：${warns.join(' | ')}`,
  );
  assert.ok(!JSON.stringify(groups).includes('Broken'));
  // refresh：改 label 后原地更新（持有方引用不变）。
  const before = store.entry;
  const cardPath = join(dir, 'Card.vue');
  writeFileSync(
    cardPath,
    readFileSync(cardPath, 'utf8').replace(
      '@vdiLabel 客户信息卡片',
      '@vdiLabel 客户卡',
    ),
  );
  console.log = () => {};
  try {
    store.refresh();
  } finally {
    console.log = origLog;
  }
  assert.equal(store.entry, before);
  assert.equal(before.groups[0].items[0].label, '客户卡');
});

test('componentScan 重叠目录去重并正确解析引号和逗号', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'vdi-scan-overlap-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'components', 'nested');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'Card.tsx');
  writeFileSync(
    file,
    String.raw`/**
 * @vdiTag Card
 * @vdiLabel 名称
 * @vdiParan text('title', '标题', { defaultValue: "say \"Hi\", yes", options: ['it\'s good', 'other'] })
 * @vdiParan event('onSave', '保存')
 * @vdiSnippet <Card />
 */`,
  );
  const store = createScanStore(
    ['components', 'components/nested', 'components'],
    root,
  );
  assert.equal(items(store.entry).length, 1);
  const attrs = items(store.entry)[0].attrs;
  assert.equal(
    attrs.find((attr) => attr.name === 'title').defaultValue,
    'say "Hi", yes',
  );
  assert.deepEqual(attrs.find((attr) => attr.name === 'title').options, [
    "it's good",
    'other',
  ]);
  assert.equal(attrs.find((attr) => attr.name === 'onSave').group, '事件');
  rmSync(file);
  store.refresh();
  assert.equal(items(store.entry).length, 0);
});

test('react 元信息注入：JSX 编译期打 data-source-file 与 inspector-tag', async () => {
  const { transformReactJsx } =
    await import('../modules/platform/react/dist/index.js');
  const args = {
    id: '/proj/src/App.tsx',
    rootIndex: 0,
    relativePath: 'src/App.tsx',
    attrName: 'data-source-file',
  };
  const jsx = [
    'export function App() {',
    '  const rest = { onClick() {} };',
    '  return (',
    '    <div className="app" {...rest}>',
    '      <Button type="primary">OK</Button>',
    '      <input value={x} />',
    '    </div>',
    '  );',
    '}',
  ].join('\n');
  const out = transformReactJsx({ ...args, code: jsx });
  assert.ok(out, '应产生变换');
  const { code, map } = out;
  // 原生元素：行 1-based、列 0-based 起始（与 Vue 版一致）。
  assert.match(code, /data-source-file="r0:src\/App\.tsx:4:4"/);
  // 标记在 spread 之后，不被 {...rest} 覆盖。
  assert.ok(
    code.indexOf('{...rest}') <
      code.indexOf('data-source-file="r0:src/App.tsx:4:4"'),
  );
  // 组件带 data-inspector-tag，位置为开标签起始。
  assert.match(
    code,
    /data-source-file="r0:src\/App\.tsx:5:6" data-inspector-tag="Button"/,
  );
  // 自闭合元素同样注入。
  assert.match(code, /r0:src\/App\.tsx:6:6/);
  assert.ok(map, '应携带 source map');
  // 已带标记：不重复注入。
  assert.equal(transformReactJsx({ ...args, code: out.code }), null);
  // 无 JSX 文件：不产生变换。
  assert.equal(transformReactJsx({ ...args, code: 'const a = 1;' }), null);
});

test('JSX 属性读写：字符串/表达式/布尔/spend 往返与写回形态', async () => {
  const { getElementProps, editElementProps } =
    await import('../modules/client/dist/index.js');
  const src = [
    'export function App() {',
    '  const rest = {};',
    '  return (',
    '    <div className="app" onClick={() => 1} disabled {...rest}>',
    '      <span title="hi">x</span>',
    '    </div>',
    '  );',
    '}',
  ].join('\n');
  const div = getElementProps({
    source: src,
    file: 'src/App.tsx',
    line: 4,
    col: 4,
  });
  assert.ok(div, 'div 应可定位');
  assert.equal(div.tag, 'div');
  assert.equal(div.selfClosing, false);
  const keys = div.props.map((p) => p.key);
  assert.deepEqual(keys, ['className', 'onClick', 'disabled', '{...rest}']);
  const byKey = Object.fromEntries(div.props.map((p) => [p.key, p.value]));
  assert.equal(byKey.className, 'app');
  assert.equal(byKey.onClick, '() => 1');
  assert.equal(div.props.find((p) => p.key === 'onClick').jsxExpression, true);
  assert.equal(byKey.disabled, '');
  // 子元素按自身坐标定位。
  const span = getElementProps({
    source: src,
    file: 'src/App.tsx',
    line: 5,
    col: 6,
  });
  assert.equal(span.tag, 'span');
  assert.deepEqual(span.props, [{ key: 'title', value: 'hi' }]);
  // 读→写→读 往返保真（spread 保留）。
  const out = editElementProps(
    { source: src, file: 'src/App.tsx', line: 4, col: 4 },
    div.props,
  );
  const again = getElementProps({
    source: out,
    file: 'src/App.tsx',
    line: 4,
    col: 4,
  });
  assert.deepEqual(again.props, div.props);
  assert.ok(out.includes('{...rest}'), 'spread 不得丢失');
  // 改值写回形态。
  const out2 = editElementProps(
    { source: src, file: 'src/App.tsx', line: 4, col: 4 },
    [
      { key: 'className', value: 'hero' },
      { key: 'onClick', value: '{handleClick}' },
      { key: 'disabled', value: '' },
      { key: 'title', value: 'a"b' },
    ],
  );
  assert.ok(out2.includes('className="hero"'));
  assert.ok(out2.includes('onClick={handleClick}'));
  assert.ok(out2.includes('disabled'));
  assert.ok(out2.includes("title='a\"b'"), '双引号值改单引号包裹');
  // 定位失败：读 null、写回原样。
  assert.equal(
    getElementProps({ source: src, file: 'src/App.tsx', line: 99, col: 1 }),
    null,
  );
  assert.equal(
    editElementProps(
      { source: src, file: 'src/App.tsx', line: 99, col: 1 },
      [],
    ),
    src,
  );
});

test('JSX/TSX 对象属性仅显示一层并自动补全表达式外层', async () => {
  const { getElementProps, editElementProps } =
    await import('../modules/client/dist/index.js');
  for (const ext of ['jsx', 'tsx']) {
    const file = `App.${ext}`;
    const source =
      'const App = () => <Card style={{ marginBottom: 5 }} config={{ nested: { n: 1 } }} onClick={handler} title="文字" text="{a: 1}" {...rest} />;';
    const col = source.indexOf('<Card');
    const props = getElementProps({
      source: source,
      file: file,
      line: 1,
      col: col,
    }).props;
    assert.deepEqual(
      props.map((p) => [p.key, p.value]),
      [
        ['style', '{ marginBottom: 5 }'],
        ['config', '{ nested: { n: 1 } }'],
        ['onClick', 'handler'],
        ['title', '文字'],
        ['text', '{a: 1}'],
        ['{...rest}', ''],
      ],
    );
    const untouched = editElementProps({ source, file, line: 1, col }, props);
    assert.ok(untouched.includes('style={{ marginBottom: 5 }}'));
    assert.ok(untouched.includes('config={{ nested: { n: 1 } }}'));
    assert.ok(untouched.includes('onClick={handler}'));
    assert.ok(untouched.includes('text="{a: 1}"'));
    assert.deepEqual(
      getElementProps({ source: untouched, file: file, line: 1, col: col })
        .props,
      props,
    );
    const changed = editElementProps({ source, file, line: 1, col }, [
      { key: 'style', value: '{ marginBottom: 6 }' },
      { key: 'data', value: '{ foo: { bar: 1 }, ...rest }' },
      { key: 'empty', value: '{}' },
      { key: 'single', value: '{foo}' },
      { key: 'wrapped', value: '{{ foo: 1 }}' },
      { key: 'onClick', value: '{otherHandler}' },
      { key: 'title', value: '文字' },
    ]);
    assert.ok(changed.includes('style={{ marginBottom: 6 }}'));
    assert.ok(changed.includes('data={{ foo: { bar: 1 }, ...rest }}'));
    assert.ok(changed.includes('empty={{}}'));
    assert.ok(changed.includes('single={{foo}}'));
    assert.ok(changed.includes('wrapped={{ foo: 1 }}'));
    assert.ok(changed.includes('onClick={otherHandler}'));
    assert.ok(changed.includes('title="文字"'));
    const roundtrip = getElementProps({
      source: changed,
      file: file,
      line: 1,
      col: col,
    }).props;
    assert.equal(
      roundtrip.find((p) => p.key === 'data').value,
      '{ foo: { bar: 1 }, ...rest }',
    );
    assert.equal(roundtrip.find((p) => p.key === 'single').value, '{foo}');
  }
});

test('JSX 表达式控件去除外层括号，修改后补回并保留字符串与布尔属性', async () => {
  const { getElementProps, editElementProps } =
    await import('../modules/client/dist/index.js');
  for (const ext of ['jsx', 'tsx']) {
    const file = `App.${ext}`;
    const src =
      'const App = () => <Button count={1} enabled={true} onClick={() => work()} config={{ x: 1 }} title="hello" disabled />;';
    const col = src.indexOf('<Button');
    const read = getElementProps({
      source: src,
      file: file,
      line: 1,
      col: col,
    }).props;
    assert.deepEqual(read, [
      { key: 'count', value: '1', jsxExpression: true },
      { key: 'enabled', value: 'true', jsxExpression: true },
      { key: 'onClick', value: '() => work()', jsxExpression: true },
      { key: 'config', value: '{ x: 1 }', jsxExpression: true },
      { key: 'title', value: 'hello' },
      { key: 'disabled', value: '' },
    ]);
    read[0].value = '2';
    read[2].value = 'handleClick';
    read[3].value = '{ x: 2 }';
    const result = editElementProps({ source: src, file, line: 1, col }, read);
    assert.ok(result.includes('count={2}'));
    assert.ok(result.includes('enabled={true}'));
    assert.ok(result.includes('onClick={handleClick}'));
    assert.ok(result.includes('config={{ x: 2 }}'));
    assert.ok(result.includes('title="hello"'));
    assert.ok(result.includes(' disabled'));
    assert.deepEqual(
      getElementProps({ source: result, file: file, line: 1, col: col }).props,
      read,
    );
    const withNew = editElementProps({ source: src, file, line: 1, col }, [
      { key: 'onBlur', value: '(e) => {}', jsxExpression: true },
    ]);
    assert.ok(withNew.includes('onBlur={(e) => {}}'));
    const bool = editElementProps({ source: src, file, line: 1, col }, [
      { key: 'bordered', value: 'true', jsxExpression: true },
      { key: 'hoverable', value: '', jsxExpression: true },
      { key: 'onChange', value: '(event) => { }', jsxExpression: true },
    ]);
    assert.ok(bool.includes('bordered={true}'));
    assert.ok(bool.includes(' hoverable'));
    assert.ok(!bool.includes('hoverable={}'));
    assert.ok(bool.includes('onChange={(event) => { }}'));
  }
});

test('antd React 物料：PascalCase 标签 + antd 具名导入', () => {
  const entry = antdReact();
  assert.equal(entry.name, 'antd');
  const items = entry.groups.flatMap((g) => g.items);
  assert.ok(items.length >= 20, `物料数量 ${items.length}`);
  assert.ok(
    entry.groups.every((g) => g.group.startsWith('antd/')),
    '分组带 antd/ 前缀',
  );
  const button = items.find((i) => i.tag === 'Button');
  assert.ok(button, '应含 Button');
  assert.equal(button.snippet.includes('<Button'), true);
  assert.deepEqual(button.imports, ['import { Button } from "antd"']);
  assert.ok(button.attrs.some((a) => a.name === 'onClick'));
  // React 事件 prop 默认值带花括号（写回约定）。
  const event = button.attrs.find((a) => a.name === 'onClick');
  assert.ok(event.defaultValue.startsWith('{'));
  // 所有物料都有 snippet 与 antd 导入。
  assert.ok(items.every((i) => i.snippet && i.imports?.length));
});

test('antd 目录对齐 antdv 物料并生成可解析的 JSX 和完整导入', async () => {
  const catalog = antdReact();
  const all = items(catalog);
  assert.equal(all.length, 86);
  assert.equal(new Set(all.map((item) => item.tag)).size, all.length);
  assert.deepEqual(
    catalog.groups.map((group) => group.group),
    [
      'antd/通用',
      'antd/布局',
      'antd/导航',
      'antd/表单',
      'antd/反馈',
      'antd/数据展示',
    ],
  );
  const aliases = {
    'a-typography-text': 'Typography.Text',
    'a-typography-title': 'Typography.Title',
    'a-typography-paragraph': 'Typography.Paragraph',
    'a-layout-sider': 'Layout.Sider',
    'a-space-compact': 'Space.Compact',
    'a-input-password': 'Input.Password',
    'a-radio-group': 'Radio.Group',
    'a-checkbox-group': 'Checkbox.Group',
    'a-range-picker': 'DatePicker.RangePicker',
    'a-textarea': 'Input.TextArea',
    'a-input-search': 'Input.Search',
    'a-form-item': 'Form.Item',
    'a-qrcode': 'QRCode',
    'a-splitter-panel': 'Splitter.Panel',
    'a-float-button-group': 'FloatButton.Group',
    'a-input-otp': 'Input.OTP',
    'a-checkable-tag': 'Tag.CheckableTag',
    'a-badge-ribbon': 'Badge.Ribbon',
    'a-avatar-group': 'Avatar.Group',
  };
  for (const item of items(antdv())) {
    const tag =
      aliases[item.tag] ??
      item.tag
        .slice(2)
        .split('-')
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join('');
    assert.ok(
      all.some((candidate) => candidate.tag === tag),
      `缺少 ${tag}`,
    );
  }
  const { insertJsxComponent, ensureJsxImports } =
    await import('../modules/client/dist/index.js');
  for (const item of all) {
    const src = 'export default function App() { return <main></main>; }';
    const input = insertJsxComponent(
      {
        source: src,
        file: 'fixture.tsx',
        line: 1,
        col: src.indexOf('<main>'),
      },
      item.tag,
      'inside',
      item.snippet,
    );
    assert.ok(input, `${item.tag} 插入失败`);
    const code = ensureJsxImports(input, item.imports);
    const ast = ts.createSourceFile(
      'fixture.tsx',
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    assert.deepEqual(
      ast.parseDiagnostics.map((d) => d.messageText),
      [],
      `${item.tag} JSX 无效`,
    );
    const imported = new Set();
    for (const statement of ast.statements) {
      if (
        ts.isImportDeclaration(statement) &&
        statement.moduleSpecifier.text === 'antd'
      ) {
        for (const element of statement.importClause?.namedBindings?.elements ??
          [])
          imported.add(element.name.text);
      }
    }
    for (const match of item.snippet.matchAll(/<([A-Z][\w]*)/g))
      assert.ok(imported.has(match[1]), `${item.tag} 缺少 ${match[1]} 导入`);
    assert.equal(
      new Set((item.attrs ?? []).map((attr) => attr.name)).size,
      item.attrs?.length ?? 0,
      `${item.tag} 属性重复`,
    );
    for (const attr of item.attrs ?? []) {
      assert.doesNotMatch(attr.name, /^[:@]|^v-model:/);
      if (attr.group === '事件') assert.match(attr.defaultValue, /^\{/);
    }
  }
  const modal = all.find((item) => item.tag === 'Modal');
  for (const name of [
    'open',
    'title',
    'centered',
    'maskClosable',
    'width',
    'onOk',
    'onCancel',
  ])
    assert.ok(
      modal.attrs.some((attr) => attr.name === name),
      `Modal 缺少 ${name}`,
    );
  const event = modal.attrs.find((attr) => attr.name === 'maskClosable');
  event.options.pop();
  assert.equal(
    items(antdReact())
      .find((item) => item.tag === 'Modal')
      .attrs.find((attr) => attr.name === 'maskClosable').options.length,
    2,
  );
});

test('antd 物料 JSX 与属性名兼容 React antd 类型', (t) => {
  const dir = mkdtempSync(join('playground', 'react', '.vdi-catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'catalog.tsx');
  const catalog = items(antdReact());
  const names = [
    ...new Set(
      catalog.flatMap((item) =>
        item.imports.flatMap(
          (entry) =>
            entry
              .match(/\{([^}]+)\}/)?.[1]
              .split(',')
              .map((name) => name.trim()) ?? [],
        ),
      ),
    ),
  ];
  const lines = [
    "import React from 'react';",
    `import { ${names.join(', ')} } from 'antd';`,
  ];
  for (const [index, item] of catalog.entries()) {
    lines.push(`const Component${index} = () => (${item.snippet});`);
    for (const [number, attr] of (item.attrs ?? []).entries())
      lines.push(
        `const attr${index}_${number}: keyof React.ComponentProps<typeof ${item.tag}> = ${JSON.stringify(attr.name)};`,
      );
  }
  writeFileSync(file, lines.join('\n'));
  const program = ts.createProgram([file], {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    esModuleInterop: true,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
  });
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    .map(
      (d) =>
        `${d.file?.getLineAndCharacterOfPosition(d.start).line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`,
    );
  assert.deepEqual(diagnostics, []);
});

test('JSX 插入：before/after/inside 与 antd import 合并', async () => {
  const { insertJsxComponent, ensureJsxImports } =
    await import('../modules/client/dist/index.js');
  const src = [
    'import { Button } from "antd";',
    'export function App() {',
    '  return (',
    '    <div className="app">',
    '      <span>目标</span>',
    '    </div>',
    '  );',
    '}',
  ].join('\n');
  // inside：开标签 `>` 之后
  const inside = insertJsxComponent(
    { source: src, file: 'src/App.tsx', line: 4, col: 4 },
    'Card',
    'inside',
    '<Card title="卡片">内容</Card>',
  );
  assert.ok(
    inside.includes(
      '<div className="app">\n    <Card title="卡片">内容</Card>',
    ),
    'inside 应插在开标签后',
  );
  // before：目标行行首
  const before = insertJsxComponent(
    { source: src, file: 'src/App.tsx', line: 5, col: 6 },
    'Tag',
    'before',
    '<Tag>标签</Tag>',
  );
  assert.ok(
    before.includes('      <Tag>标签</Tag>\n      <span>目标</span>'),
    'before 应在目标行前',
  );
  // after：元素结束后
  const after = insertJsxComponent(
    { source: src, file: 'src/App.tsx', line: 5, col: 6 },
    'Tag',
    'after',
    '<Tag>标签</Tag>',
  );
  assert.ok(
    after.includes('<span>目标</span>\n      <Tag>标签</Tag>'),
    'after 应在目标行后',
  );
  // 定位失败
  assert.equal(
    insertJsxComponent(
      { source: src, file: 'src/App.tsx', line: 99, col: 1 },
      'X',
    ),
    null,
  );
  // import 合并：已有 antd 具名导入 → 并入 Card
  const withCard = ensureJsxImports(inside, ['import { Card } from "antd"']);
  assert.ok(
    withCard.includes('{ Button, Card }'),
    `合并结果: ${withCard.split('\n')[0]}`,
  );
  assert.equal(
    withCard.split('\n').filter((l) => l.includes('from "antd"')).length,
    1,
  );
  // 新模块：无既有 import 的文件顶部新建
  const bare = 'export const x = 1;';
  const withNew = ensureJsxImports(bare, ['import { message } from "antd"']);
  assert.ok(withNew.includes('import { message } from "antd"'));
});

test('JSX 子节点：读取、整体替换与自闭合展开', () => {
  const src = [
    'export function App() {',
    '  return (',
    '    <div className="app">',
    '      <span>目标</span>',
    '      剩余文本',
    '    </div>',
    '  );',
    '}',
  ].join('\n');
  // 读取：children 位于开标签 > 之后到 < 之前
  const read = getJsxChildText({
    source: src,
    file: 'src/App.tsx',
    line: 3,
    col: 4,
  });
  assert.ok(read, '应定位到 div');
  assert.ok(
    read.content.includes('<span>目标</span>'),
    `content: ${JSON.stringify(read.content)}`,
  );
  assert.ok(read.content.includes('剩余文本'));
  // 整体替换
  const replaced = updateJsxChildText(
    { source: src, file: 'src/App.tsx', line: 3, col: 4 },
    '\n      <p>新的子节点</p>\n    ',
  );
  assert.ok(replaced.includes('<p>新的子节点</p>'));
  assert.ok(!replaced.includes('目标'), '旧子节点应被移除');
  assert.ok(replaced.includes('className="app"'), '开标签保留');
  // 替换后再读回一致
  const again = getJsxChildText({
    source: replaced,
    file: 'src/App.tsx',
    line: 3,
    col: 4,
  });
  assert.ok(again.content.includes('新的子节点'));
  // 自闭合：读为空、非空内容展开为配对标签
  const selfSrc = [
    'export function App() {',
    '  return <Btn size="lg" />;',
    '}',
  ].join('\n');
  const selfRead = getJsxChildText({
    source: selfSrc,
    file: 'src/App.tsx',
    line: 2,
    col: 10,
  });
  assert.ok(selfRead, '应定位到自闭合');
  assert.equal(selfRead.content, '');
  const expanded = updateJsxChildText(
    { source: selfSrc, file: 'src/App.tsx', line: 2, col: 10 },
    '\n  内容\n',
  );
  assert.ok(
    /<Btn size="lg"\s*>/.test(expanded),
    `展开: ${expanded.split('\n')[1]}`,
  );
  assert.ok(expanded.includes('</Btn>'));
  assert.ok(expanded.includes('内容'));
  const empty = 'const App = () => <div></div>';
  assert.equal(
    updateJsxChildText(
      { source: empty, file: 'App.tsx', line: 1, col: 18 },
      'hello',
    ),
    'const App = () => <div>hello</div>',
  );
  assert.equal(
    updateJsxChildText(
      { source: empty, file: 'App.tsx', line: 1, col: 18 },
      '',
    ),
    empty,
  );
  // 自闭合 + 空内容：原样
  assert.equal(
    updateJsxChildText(
      { source: selfSrc, file: 'src/App.tsx', line: 2, col: 10 },
      '',
    ),
    selfSrc,
  );
  // 定位失败
  assert.equal(
    getJsxChildText({ source: src, file: 'src/App.tsx', line: 99, col: 1 }),
    null,
  );
  assert.equal(
    updateJsxChildText(
      { source: src, file: 'src/App.tsx', line: 99, col: 1 },
      'x',
    ),
    null,
  );
});
