/**
 * v9.9 世情随时间走：第一纪元的地区、宗门简介写着当年的人和朝廷。
 * - 宗门简介里点了名的掌事人一旦寿尽由传人接掌，或者到了第二纪元，就换成不点名的写法。
 * - 地区简介到第二纪元换成只写山川地势的版本，再补一句当世是谁说了算。
 */
import { worldYear } from './history.js';
import { currentEraRec, eraName, ERA_LEN } from './eras.js';

const REGION_LATER = {
  qingniu: '南泽临水的一座市镇。河湾渡口还在，镇外的灵田换过不知多少茬主人，青石老窑塌了又有人在旁边起新窑。',
  luoxia: '南泽的水运枢纽。临河的码头和城外圩田连着全境的水患，往下游是芦洲，旧河闸早已不是当年的样子，谁占着闸口，谁就收过路钱。',
  yaosen: '东岭的谷地。上游铜谷的矿脉还在往山里挖，下游七十二涧的清水养着药田。浊水一下来药苗就枯，上下游为这条水争了一纪又一纪。',
  guixu: '九峰相连的东岭群山，地脉在这里汇成一处，历代宗门都想在此立山门。主峰的护山大阵废了又修，修了又废。',
  beihuang: '雁门关以北，冻土深厚，关城和堡寨沿山而筑。关外朔川草滩是牧道，关内关外为互市和冬营起摩擦，换了几代人也没断。',
  zhongzhou: '中原腹地，河洛平原一望无际。前朝的国号早已湮没在史书里，旧都遗址上起过几座新城，又倒过几座。谁占着这片平原，谁就敢说自己是天下之主。',
  kunlun: '玉门关扼着西陲的咽喉，往西是沙州绿洲。十三大井仍是商道的命脉，守井的人换了一拨又一拨，沙盗还在暗处盯着井位。流沙下埋着不止一朝的废墟。',
  jiuxiao: '白驼以北是一片沙海。赤霞旧府的残殿埋在沙下，风大时露出一角。这是上古修士妄引天火地脉的地方，千里沃壤至今没有缓过来。',
};

const SECT_LATER = {
  taixuan: { leader: 'npc_siming', desc: '东岭大宗，以符阵立身。主峰护脉大阵年年要补，宗门向周边诸矿收税，也拿符器灵石结交当世的权柄，换开山采矿、招收弟子的特权。门规第一条：取矿必设阵涵养，不得竭泽而渔。' },
  qingyun: { desc: '观天测灵的旧门户。记天象，录灵气消长，造测灵罗盘，在大城和关隘设观测点。改朝换代几回，门里只问读数准不准。' },
  wanxiang: { desc: '受当世权柄供奉的修士，替掌权的人办事：验仓、查账、护送使节、勘验地脉。拿谁的俸禄，就守谁的规矩。' },
  hanshan: { leader: 'npc_qinglian', desc: '镇守雁门的边军，一代代传下来。饷银常缺，衣粮常短，外堡守不住就往关城收。修士在这里淬兵刃、修关符、护粮道，空谈没人听，能御寒杀敌才有人服。' },
  wanshou: { leader: 'npc_moheng', desc: '关外的部族联盟，控着朔川草滩和牧道，出良马与鹰。和边军互市，也为冬营与马道起冲突。首领由各部推举，一代一代换。' },
  jiguan: { leader: 'npc_xuanji', desc: '铜谷的炉坊，接军令打兵刃，也打民用铁器。煤价一涨，炉火就难保。炉子日夜不熄，坊里认手艺，不认出身。' },
  hehuan: { desc: '西陲的沙盗，控着几口井，收过路钱，跟商队谈季节通行，也劫不肯交钱的驼队。在沙里，谁握着水井谁说了算。' },
  youming: { leader: 'npc_xuesha', desc: '芦洲旧河闸上的水寇，收过路钱，寨里屯着粮。官军围剿之前，寨主总想先把过路钱谈下来；谈不下来，就在水下动手。' },
};

function laterEra(state) {
  return worldYear(state) > ERA_LEN;
}

export function regionDescFor(state, region) {
  if (!region) return '';
  if (!laterEra(state) || !REGION_LATER[region.id]) return region.desc;
  const rec = currentEraRec(state);
  const tail = rec?.names?.power ? `\n\n${eraName(rec.no)}，五域大事多半要看「${rec.names.power}」的脸色。` : '';
  return `${REGION_LATER[region.id]}${tail}`;
}

export function sectDescFor(state, sect) {
  if (!sect) return '';
  const later = SECT_LATER[sect.id];
  if (!later) return sect.desc;
  const leaderGone = later.leader && state?.npcStates?.[later.leader]?.agedOut;
  return laterEra(state) || leaderGone ? later.desc : sect.desc;
}

/** 第二纪元起，打脸这类固定台词里的「宁朝」「宁京」换成当世的朝代与京城。 */
export function eraSwap(state, text) {
  if (typeof text !== 'string' || !text || !laterEra(state)) return text;
  const power = currentEraRec(state)?.names?.power || '当朝';
  return text.replaceAll('宁京城', '京城').replaceAll('宁京', '京城').replaceAll('宁朝', power);
}

const SPEC_LATER = { zhongzhou: '河洛平原 · 前朝旧都 · 门阀庄园' };
export function regionSpecialtyFor(state, region) {
  if (!region) return '';
  return laterEra(state) && SPEC_LATER[region.id] ? SPEC_LATER[region.id] : region.specialty;
}
