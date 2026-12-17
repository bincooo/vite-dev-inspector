import { describe, it, expect } from 'vitest';
import { parse as parseSFC } from '@vue/compiler-sfc';
import { getElementProps, editElementProps } from '../src/editor';
import { locate } from './locate';

/** 用 buildSFC 包裹一行内容，包在 <template> 块的第 2 行。 */
function buildSFC(body: string): string {
  return `<template>\n  ${body}\n</template>`;
}

describe('getElementProps / directive key extraction', () => {
  it('preserves :src arg on v-bind', () => {
    const sfc = buildSFC('<img :src="url" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: ':src', value: 'url' }]);
  });

  it('preserves v-bind:src long form (no canonicalization to :src)', () => {
    const sfc = buildSFC('<img v-bind:src="url" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-bind:src', value: 'url' }]);
  });

  it('preserves v-on:click long form (no canonicalization to @click)', () => {
    const sfc = buildSFC('<button v-on:click="onClick" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-on:click', value: 'onClick' }]);
  });

  it('preserves @click arg on v-on', () => {
    const sfc = buildSFC('<button @click="onClick" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: '@click', value: 'onClick' }]);
  });

  it('preserves :code arg on custom v-access:code directive (the bug)', () => {
    const sfc = buildSFC('<div v-access:code="value" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-access:code', value: 'value' }]);
  });

  it('preserves modifier on v-on', () => {
    const sfc = buildSFC('<button @click.prevent="onClick" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: '@click.prevent', value: 'onClick' }]);
  });

  it('preserves modifier on v-bind', () => {
    const sfc = buildSFC('<input :value.sync="name" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: ':value.sync', value: 'name' }]);
  });

  it('preserves dynamic arg with brackets on v-bind', () => {
    const sfc = buildSFC('<div :[key]="value" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: ':[key]', value: 'value' }]);
  });

  it('preserves dynamic arg + modifier on v-on', () => {
    const sfc = buildSFC('<div @[event].once="onEvent" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: '@[event].once', value: 'onEvent' }]);
  });

  it('preserves modifier on custom directive', () => {
    const sfc = buildSFC('<div v-access:code.readonly="value" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([
      { key: 'v-access:code.readonly', value: 'value' },
    ]);
  });

  it('preserves named slot v-slot:foo', () => {
    const sfc = buildSFC('<Comp><template v-slot:foo="props" /></Comp>');
    const { line, col } = locate(sfc, 'template');
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-slot:foo', value: 'props' }]);
  });

  it('preserves #foo shorthand as #foo (raw form)', () => {
    const sfc = buildSFC('<Comp><template #foo="props" /></Comp>');
    const { line, col } = locate(sfc, 'template');
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: '#foo', value: 'props' }]);
  });

  it('preserves plain custom directive with no arg', () => {
    const sfc = buildSFC('<div v-my-dir="value" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-my-dir', value: 'value' }]);
  });

  it('preserves v-bind (no arg) as long form v-bind', () => {
    const sfc = buildSFC('<a-button v-bind="gridOptions" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-bind', value: 'gridOptions' }]);
  });

  it('preserves v-on (no arg) as long form v-on', () => {
    const sfc = buildSFC('<a-button v-on="gridEvents" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-on', value: 'gridEvents' }]);
  });

  it('mixes v-bind/v-on long form with :src shorthand on same element', () => {
    const sfc = buildSFC(
      '<a-button v-bind="opts" v-on="events" :src="url" @click="onClick">x</a-button>',
    );
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([
      { key: 'v-bind', value: 'opts' },
      { key: 'v-on', value: 'events' },
      { key: ':src', value: 'url' },
      { key: '@click', value: 'onClick' },
    ]);
  });

  it('preserves v-if expression', () => {
    const sfc = buildSFC('<div v-if="show" />');
    const { line, col } = locate(sfc);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-if', value: 'show' }]);
  });

  it('preserves v-else (no value)', () => {
    const sfc = buildSFC('<div v-if="a" /><div v-else />');
    const { line, col } = locate(sfc, 'div', 2);
    const result = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result.props).toEqual([{ key: 'v-else', value: '' }]);
  });
});

describe('editElementProps round-trip preserves directive key', () => {
  it('round-trip v-access:code unchanged', () => {
    const sfc = buildSFC('<div v-access:code="value" />');
    const { line, col } = locate(sfc);
    const props = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    const out = editElementProps(
      { source: sfc, file: 'Foo.vue', line, col },
      props,
    );
    const props2 = getElementProps({
      source: out,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    expect(props2).toEqual([{ key: 'v-access:code', value: 'value' }]);
  });

  it('round-trip :[key].sync unchanged', () => {
    const sfc = buildSFC('<div :[key].sync="value" />');
    const { line, col } = locate(sfc);
    const props = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    const out = editElementProps(
      { source: sfc, file: 'Foo.vue', line, col },
      props,
    );
    const props2 = getElementProps({
      source: out,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    expect(props2).toEqual([{ key: ':[key].sync', value: 'value' }]);
  });

  it('round-trip @click.prevent unchanged', () => {
    const sfc = buildSFC('<button @click.prevent="onClick" />');
    const { line, col } = locate(sfc);
    const props = getElementProps({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    const out = editElementProps(
      { source: sfc, file: 'Foo.vue', line, col },
      props,
    );
    const props2 = getElementProps({
      source: out,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!.props;
    expect(props2).toEqual([{ key: '@click.prevent', value: 'onClick' }]);
  });
});

/**
 * 属性值含引号时的写入端 clamp 策略（见 attr-value-quote-escape change）：
 * 不含 `"` → 双引号；含 `"` 不含 `'` → 单引号；两者都含 → 双引号 + `&quot;`。
 * 通过 editElementProps 产出验证写盘形态，并做往返保真断言。
 */
describe('editElementProps quote clamp on value with quotes', () => {
  it('value without double quote -> wrapped in double quotes', () => {
    const sfc = buildSFC('<a-select :options="getDictOptions(\'wms\')" />');
    const { line, col } = locate(sfc);
    const out = editElementProps({ source: sfc, file: 'Foo.vue', line, col }, [
      { key: ':options', value: "getDictOptions('wms')" },
    ]);
    expect(out).toContain(':options="getDictOptions(\'wms\')"');
  });

  it('value with double quote but no single quote -> wrapped in single quotes', () => {
    const value = 'getDictOptions("wms_stock_in_order_status")';
    const sfc = buildSFC('<a-select :options="x" />');
    const { line, col } = locate(sfc);
    const out = editElementProps({ source: sfc, file: 'Foo.vue', line, col }, [
      { key: ':options', value },
    ]);
    expect(out).toContain(`:options='${value}'`);
  });

  it('value with both double and single quote -> double quotes + &quot;', () => {
    const value = 'fn("a",\'b\')';
    const sfc = buildSFC('<a-select :options="x" />');
    const { line, col } = locate(sfc);
    const out = editElementProps({ source: sfc, file: 'Foo.vue', line, col }, [
      { key: ':options', value },
    ]);
    // 双引号包裹，仅转义内部 `"` 为 `&quot;`；单引号原样保留（spec 第三档）
    expect(out).toContain(':options="fn(&quot;a&quot;,\'b\')"');
    // 写盘后模板仍可被 Vue 编译器解析，不抛 SyntaxError（往返合法）
    expect(() => parseSFC(out, { filename: 'Foo.vue' })).not.toThrow();
  });
});
