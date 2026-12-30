// Names painted on the actual watch room equipment, hull and pier.
const signs = {
  '白   鷺   號': 'E G R E T', '霧 岬 港　·　017': 'MISTCAPE  ·  017',
  '白  鷺  號': 'E G R E T', '十 七 棧 橋': 'PIER  17',
  '霧   岬   水   道      海   圖': 'MISTCAPE   CHANNELS',
  '霧 岬 航 標 局': 'PILOTAGE', '霧   岬   港': 'MISTCAPE',
  '东 岛　 雾 岬 港': 'EAST ISLE    MISTCAPE',
  '霧  岬  港   ·   十  七': 'MISTCAPE   ·   17',
  '霧 岬   ·   幹 線': 'MAIN CIRCUIT', '航 标 值 班 簿': 'LOGBOOK',
  '北': 'N', '东': 'E', '南': 'S', '西': 'W',
  '鲸影': 'Whale', '尾鳍挂水': 'Fluke runoff', '雾柱': 'Spout', '浮沫': 'Foam',
  '座头鲸 · 石榴缺口': 'Humpback with notched fluke',
  '白鹭 · 舷边沫': 'Egret wake', '潮岩 · 玄武岩和铁质碎屑': 'Tidal basalt and ferric debris'
}
export default function localize(source, file) {
  if (!/^(eider|engrave|ferry|humpback|instrument|jetty|locker|relay|room|rorqual-(release|form|water)|shelf-(spray|stone))\.js$/.test(file)) return source
  return source.replace(/'([^'\n]+)'/g, (literal, name) => Object.hasOwn(signs,name) ? JSON.stringify(signs[name]) : literal)
}
