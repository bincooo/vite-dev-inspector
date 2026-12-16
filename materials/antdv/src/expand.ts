/** 随物料库注入的浏览器扩展。host 就绪前的订阅由 shared/browser 排队。 */
import { onInspect, onSelect } from '@vite-dev-inspector/shared/browser';

onInspect(() => {
  window.console.log('[antdv-demo] enter inspect mode');
});

onSelect((event) => {
  window.console.log(
    '[antdv-demo] select',
    event.target?.tagName,
    event.source,
  );
});
