/** 随物料库注入的浏览器扩展。host 就绪前的订阅由 shared/browser 排队。 */
import { onInspect, onSelect } from '@vdi/shared/browser';

onInspect(() => {
  window.console.log('[element-plus-demo] enter inspect mode');
});

onSelect((event) => {
  window.console.log(
    '[element-plus-demo] select',
    event.target?.tagName,
    event.source,
  );
});
