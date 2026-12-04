/**
 * 仙界「天下」页：十道圣位、论道擂台、纪元天劫、八司工程、道统争锋、引路。
 * 联网时走服务器（POST /v1/xian/world），单机由残影兜底（engine/xianWorldLocal.js）。
 */
import { card } from './xianKit.js';

export default {
  tab: 'world',
  view() { return card('天下', '', '<p>正在修缮。</p>'); },
};
