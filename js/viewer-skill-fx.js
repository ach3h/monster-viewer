/* 3D Voxel Sprite-Stacking Skill VFX Preview for all 14 Monster Viewers (strict palette_D 20 colors) */
(function () {
  "use strict";
  if (window.__VIEWER_FX_LOADED) return;
  window.__VIEWER_FX_LOADED = true;

  var FX_COLS = { fire: "#ff9a3c", lightning: "#7ee0ff", ice: "#8cf0ff", water: "#5cd8ff", explosions: "#ff9a3c", melee: "#d4e8ff", impacts: "#ffd84a", scifi: "#6ce5ff", arcane: "#d88cff", nature: "#9ef538", shadow: "#d88cff", holy: "#fff08a" };
  function fxCol(fxId) { var k = (fxId || "").split("/")[0]; return FX_COLS[k] || "#ffd84a"; }
  var MONS = {"c100":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c101":{"n":"烟囱烈焰","fx":"fire/flame-pillar","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c102":{"n":"火山喷发","fx":"fire/fire-ring","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c103":{"n":"炭火冲撞","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c104":{"n":"幽灵暗爆","fx":"shadow/dark-explosion","af":"shadow/dark-explosion","df":"arcane/blink-out","dn":"幽影闪避","ef":"shadow/dark-explosion","sc":0.42,"tier":"S"},"c105":{"n":"液压暴拳","fx":"melee/hammer-smash","af":"impacts/crit-hit","df":"impacts/parry","dn":"活塞反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c106":{"n":"天雷降临","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.44,"tier":"M"},"c107":{"n":"高压水炮","fx":"water/water-jet","af":"water/splash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.46,"tier":"M"},"c108":{"n":"铁管旋风","fx":"melee/spin-slash","af":"melee/heavy-cleave","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c109":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c110":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c111":{"n":"狂犬利爪","fx":"melee/claw-swipe","af":"melee/double-slash","df":"arcane/blink-out","dn":"敏捷闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c112":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c113":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c114":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c115":{"n":"震荡波","fx":"scifi/emp-blast","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c116":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c117":{"n":"雷鸣声波","fx":"lightning/thunderclap","af":"scifi/emp-blast","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.44,"tier":"M"},"c118":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c119":{"n":"圣光修复","fx":"holy/heal-aoe","af":"explosions/plasma-explosion","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c120":{"n":"铁砧重锤","fx":"melee/hammer-smash","af":"melee/heavy-cleave","df":"impacts/parry","dn":"铁砧反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c121":{"n":"提灯电弧","fx":"lightning/zap-hit","af":"lightning/zap-hit","df":"impacts/shield-block","dn":"提灯半反","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c122":{"n":"灼热铁钳","fx":"fire/fireball","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c123":{"n":"焊弧雷击","fx":"lightning/lightning-strike","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.44,"tier":"M"},"c124":{"n":"惊吓强光","fx":"scifi/emp-blast","af":"lightning/zap-hit","df":"arcane/blink-out","dn":"闪光脱身","ef":"explosions/small-explosion","sc":0.42,"tier":"S"},"c125":{"n":"废土重击","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c126":{"n":"铁板突刺","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"impacts/shield-block","dn":"钢板格挡","ef":"explosions/small-explosion","sc":0.42,"tier":"S"},"c127":{"n":"铁牙撕咬","fx":"melee/claw-swipe","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/smoke-bomb","sc":0.46,"tier":"L"},"c128":{"n":"铁门重斩","fx":"melee/heavy-cleave","af":"melee/sword-slash","df":"impacts/shield-block","dn":"铁盾格挡","ef":"explosions/small-explosion","sc":0.48,"tier":"L"},"c129":{"n":"齿轮秘能","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"scifi/force-field","dn":"齿轮力场","ef":"explosions/plasma-explosion","sc":0.48,"tier":"L"},"c130":{"n":"废土重击","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c131":{"n":"冰霜号令","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.48,"tier":"L"},"c132":{"n":"电磁广播","fx":"scifi/emp-blast","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.5,"tier":"L"},"c133":{"n":"路牌二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"arcane/blink-out","dn":"完美闪避","ef":"explosions/small-explosion","sc":0.48,"tier":"L"},"c134":{"n":"暗影反制","fx":"shadow/dark-explosion","af":"melee/claw-swipe","df":"scifi/force-field","dn":"暗影全反","ef":"shadow/dark-explosion","sc":0.48,"tier":"L"},"c135":{"n":"履带重炮","fx":"fire/fireball","af":"explosions/small-explosion","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c136":{"n":"雷霆王座","fx":"lightning/thunderclap","af":"lightning/lightning-strike","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.56,"tier":"XL"},"c137":{"n":"锅炉熔瀑","fx":"fire/flame-pillar","af":"fire/fire-ring","df":"","dn":"","ef":"explosions/big-explosion","sc":0.56,"tier":"XL"},"c138":{"n":"惊喜星爆","fx":"explosions/plasma-explosion","af":"holy/heal-aoe","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.42,"tier":"S"},"c000":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c001":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c002":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c003":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c004":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c005":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c006":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c007":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c008":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c009":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c010":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c011":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c012":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c013":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c014":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c015":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c016":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c017":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c018":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c019":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c020":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c021":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c022":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c023":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c024":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c025":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c026":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c027":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c028":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c029":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c030":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c031":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c032":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c033":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c034":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c035":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c036":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c037":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c038":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c039":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c040":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c041":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c042":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c043":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c044":{"n":"熔炉吐息","fx":"fire/fire-breath","af":"fire/flame-pillar","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c045":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c046":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c047":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c048":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c049":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c050":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c051":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c052":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c053":{"n":"寒冰尖刺","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c054":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c055":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c056":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c057":{"n":"全反射力场","fx":"scifi/force-field","af":"explosions/plasma-explosion","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c058":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c059":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c060":{"n":"毒牙暴击","fx":"nature/acid-splash","af":"impacts/crit-hit","df":"","dn":"","ef":"shadow/dark-explosion","sc":0.54,"tier":"XL"},"c061":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c062":{"n":"寒冰尖刺","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c063":{"n":"寒冰尖刺","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c064":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c065":{"n":"寒冰尖刺","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c066":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c067":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c068":{"n":"铁盾反震","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c069":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c070":{"n":"天雷降临","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.44,"tier":"M"},"c071":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c072":{"n":"冰霜新星","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c073":{"n":"白钢雷暴","fx":"lightning/chain-lightning","af":"melee/spin-slash","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.54,"tier":"XL"},"c074":{"n":"格挡反击","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c075":{"n":"蒸汽烟爆","fx":"explosions/smoke-bomb","af":"fire/fire-breath","df":"arcane/blink-out","dn":"蒸汽闪避","ef":"explosions/small-explosion","sc":0.42,"tier":"S"},"c076":{"n":"要害暴击","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c077":{"n":"全反射力场","fx":"scifi/force-field","af":"explosions/plasma-explosion","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c078":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c079":{"n":"冰霜新星","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c080":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c081":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c082":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c083":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c084":{"n":"天雷降临","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","sc":0.44,"tier":"M"},"c085":{"n":"骨镰连斩","fx":"melee/double-slash","af":"nature/acid-splash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c086":{"n":"重劈直击","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c087":{"n":"震荡波","fx":"scifi/emp-blast","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","sc":0.48,"tier":"L"},"c088":{"n":"烈焰柱","fx":"fire/flame-pillar","af":"fire/fireball","df":"","dn":"","ef":"explosions/big-explosion","sc":0.54,"tier":"XL"},"c089":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c090":{"n":"幻影突袭","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c091":{"n":"二连斩","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c092":{"n":"电弧冲击","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c093":{"n":"铁钩反杀","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"impacts/parry","dn":"铁钩反击","ef":"explosions/small-explosion","sc":0.42,"tier":"S"},"c094":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c095":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.4,"tier":"S"},"c096":{"n":"狂乱连击","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c097":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c098":{"n":"火焰环","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"},"c099":{"n":"旋风范围斩","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","sc":0.44,"tier":"M"}};

  var models = {};
  var ready = false;
  var active = [];
  var autoLink = true;
  var curCid = null;
  var lastMode = "";
  var playedCount = 0;

  var view = document.getElementById("view");
  var baseCv = document.getElementById("cv");
  var aside = document.querySelector("aside");
  if (!view || !baseCv || !aside) return;

  // Create overlay canvas matching #cv's exact 1:1 integer pixel scaling
  var fxCv = document.createElement("canvas");
  fxCv.id = "fxCv";
  fxCv.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;z-index:3;";
  view.appendChild(fxCv);
  var fctx = fxCv.getContext("2d");

  function syncCanvas() {
    var w = baseCv.width | 0, h = baseCv.height | 0;
    if (w > 0 && h > 0) {
      if (fxCv.width !== w || fxCv.height !== h) {
        fxCv.width = w;
        fxCv.height = h;
      }
      if (baseCv.style.width && fxCv.style.width !== baseCv.style.width) fxCv.style.width = baseCv.style.width;
      if (baseCv.style.height && fxCv.style.height !== baseCv.style.height) fxCv.style.height = baseCv.style.height;
    }
    fctx.imageSmoothingEnabled = false;
  }
  syncCanvas();

  function mkC(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  // Decode all 32 3D voxel slice strip sheets asynchronously
  (function initVfx() {
    var B = window.VOXEL_VFX;
    if (!B || !B.VFX) return;
    var entries = Object.keys(B.VFX);
    var left = entries.length;
    entries.forEach(function (fxId) {
      var meta = B.VFX[fxId];
      var im = new Image();
      im.onload = function () {
        var w = meta.w, h = meta.h, n = meta.n, nf = meta.frames, SW = w * n;
        var frames = [];
        var tmp = mkC(SW, h), tg = tmp.getContext("2d");
        for (var f = 0; f < nf; f++) {
          var c = mkC(SW, h), g = c.getContext("2d");
          g.drawImage(im, 0, f * h, SW, h, 0, 0, SW, h);
          tg.clearRect(0, 0, SW, h);
          tg.drawImage(c, 0, 0);
          var d = tg.getImageData(0, 0, SW, h).data;
          var empty = new Uint8Array(n);
          var top = 0;
          for (var z = 0; z < n; z++) {
            var any = 0;
            for (var y = 0; y < h && !any; y++) {
              for (var x = 0; x < w; x++) {
                if (d[(y * SW + z * w + x) * 4 + 3] > 127) { any = 1; break; }
              }
            }
            empty[z] = any ? 0 : 1;
            if (any) top = z;
          }
          // Pre-build dark silhouette strip for crisp pedestal shadow
          var sh = mkC(SW, h), sg = sh.getContext("2d");
          sg.drawImage(c, 0, 0);
          sg.globalCompositeOperation = "source-in";
          sg.fillStyle = "rgba(20,13,10,0.42)";
          sg.fillRect(0, 0, SW, h);
          frames.push({ c: c, sh: sh, w: w, h: h, n: n, top: top, empty: empty });
        }
        models[fxId] = {
          id: fxId, zh: meta.zh, w: w, h: h, n: n,
          fps: meta.fps || 11, shadow: !!meta.shadow,
          frames: frames, dur: (nf / (meta.fps || 11)) * 1.35
        };
        left--;
        if (left <= 0) {
          ready = true;
          updateUiForMonster();
        }
      };
      im.src = "data:image/png;base64," + meta.b64;
    });
  })();

  function detectCid() {
    var desc = document.getElementById("desc");
    if (desc) {
      var m = (desc.textContent || "").match(/c\d{3}/);
      if (m) return m[0];
    }
    var onCard = document.querySelector(".card.on");
    if (onCard) {
      var m2 = (onCard.textContent || "").match(/c\d{3}/);
      if (m2) return m2[0];
    }
    var first = document.querySelector(".card");
    if (first) {
      var m3 = (first.textContent || "").match(/c\d{3}/);
      if (m3) return m3[0];
    }
    return "c001";
  }

  function getSkillInfo(cid) {
    return MONS[cid] || {
      n: "废土重击", fx: "melee/heavy-cleave", af: "melee/sword-slash",
      df: "", dn: "", ef: "explosions/small-explosion", sc: 0.48, tier: "M"
    };
  }

  function isShowcase() {
    var V = window.__viewer;
    if (V && V.S) return !!V.S.showcase;
    var btn = document.getElementById("showcase");
    return !!(btn && btn.classList.contains("on"));
  }

  // Inject right-sidebar controls
  var sec = document.createElement("div");
  sec.className = "sec";
  sec.id = "vfxSec";
  sec.innerHTML =
    '<h3>体素技能特效（3D · 32种）</h3>' +
    '<div id="vfxMeta" style="font-size:11px;color:#c8c4b8;margin-bottom:6px;line-height:1.45">加载 3D 体素切片中…</div>' +
    '<div class="g2" style="gap:5px;margin-bottom:5px">' +
      '<button id="vfxCast" class="on" style="font-weight:700">✨ 释放技能 [F]</button>' +
      '<button id="vfxAtk">⚔ 普攻</button>' +
    '</div>' +
    '<div class="g2" style="gap:5px;margin-bottom:6px">' +
      '<button id="vfxDef" style="display:none">🛡 反制</button>' +
      '<button id="vfxDie">💥 爆破</button>' +
    '</div>' +
    '<label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#9a9a98;cursor:pointer">' +
      '<input type="checkbox" id="vfxLink" checked> 动作联动（切攻击/受击/死亡自动触发）' +
    '</label>';

  var modesEl = document.getElementById("modes");
  var targetSec = modesEl ? modesEl.closest(".sec") : null;
  if (targetSec && targetSec.parentNode) {
    targetSec.parentNode.insertBefore(sec, targetSec.nextSibling);
  } else {
    aside.appendChild(sec);
  }

  var elMeta = document.getElementById("vfxMeta");
  var elCast = document.getElementById("vfxCast");
  var elAtk = document.getElementById("vfxAtk");
  var elDef = document.getElementById("vfxDef");
  var elDie = document.getElementById("vfxDie");
  var elLink = document.getElementById("vfxLink");

  function updateUiForMonster() {
    var cid = detectCid();
    curCid = cid;
    var sk = getSkillInfo(cid);
    var mdl = models[sk.fx];
    var vfxZh = mdl ? mdl.zh : sk.fx;
    elMeta.innerHTML =
      '招牌：<b style="color:" + fxCol(sk.fx) + "">' + sk.n + '</b> <span style="color:#8a6a4a">[' + vfxZh + ']</span><br>' +
      '<span style="font-size:10px;color:#9a9a98">3D 切片：' + sk.fx + ' · 随镜头 360° 旋转/俯仰</span>';
    if (sk.df) {
      elDef.style.display = "";
      elDef.textContent = "🛡 " + (sk.dn || "反制");
    } else {
      elDef.style.display = "none";
    }
  }

  function spawnOne(fxId, lbl, ox, oy, oz, scaleMul, delay) {
    var mdl = models[fxId];
    if (!mdl) return false;
    active.push({
      mdl: mdl,
      t: -(delay || 0),
      dur: mdl.dur,
      ox: ox || 0,
      oy: oy || 0,
      oz: oz || 0,
      sc: scaleMul || 1.0,
      lbl: lbl || "", col: fxCol(fxId)
    });
    playedCount++;
    return true;
  }

  function triggerFx(kind) {
    if (!ready) return false;
    var cid = detectCid();
    var sk = getSkillInfo(cid);
    var scBase = sk.tier === "XL" ? 1.55 : sk.tier === "L" ? 1.38 : sk.tier === "S" ? 1.08 : 1.24;

    if (isShowcase()) {
      // Showcase mode: stagger 5 voxel VFX across the pedestal
      var pts = [[-22, -16], [22, -16], [0, 0], [-20, 18], [20, 18]];
      var ids = [sk.fx, sk.af, "explosions/big-explosion", "lightning/thunderclap", "ice/frost-nova"];
      for (var i = 0; i < pts.length; i++) {
        spawnOne(ids[i], i === 2 ? sk.n : "", pts[i][0], pts[i][1], 0, 0.95, i * 0.1);
      }
      return true;
    }

    if (kind === "atk") {
      return spawnOne(sk.af, "普攻", 0, 8, 2, scBase * 0.95, 0);
    } else if (kind === "def" && sk.df) {
      return spawnOne(sk.df, sk.dn || "反制", 0, 0, 0, scBase * 1.05, 0);
    } else if (kind === "die") {
      return spawnOne(sk.ef, "爆破", 0, 0, 0, scBase * 1.15, 0);
    } else {
      var isFront = /slash|cleave|swipe|breath|water-jet|fireball|shield-block|flame-pillar|ice-spikes|lightning-strike/.test(sk.fx);
      return spawnOne(sk.fx, sk.n, 0, isFront ? 10 : 0, 0, scBase * 1.05, 0);
    }
  }

  elCast.addEventListener("click", function () { triggerFx("sig"); });
  elAtk.addEventListener("click", function () { triggerFx("atk"); });
  elDef.addEventListener("click", function () { triggerFx("def"); });
  elDie.addEventListener("click", function () { triggerFx("die"); });
  elLink.addEventListener("change", function () { autoLink = !!elLink.checked; });

  window.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "f" || e.key === "F") {
      triggerFx("sig");
    }
  });

  // Compute exact viewer camera projection matching viewer.html render()
  function getViewerCam(w, h) {
    var V = window.__viewer;
    var S = V && V.S ? V.S : { yaw: 35, elev: 28, zoom: 1, fit: 64, explode: 0, showcase: false };
    var yaw = (S.yaw || 0) * Math.PI / 180;
    var elev = (S.elev || 28) * Math.PI / 180;
    var cY = Math.cos(yaw), sY = Math.sin(yaw);
    var sE = Math.sin(elev), cE = Math.cos(elev);
    var fitW = S.fit || (S.showcase ? 115 : 54);
    var fitH = S.showcase ? 42 : 44;
    var extH = fitH * (1 + (S.explode || 0)) * cE + fitW * sE * 0.9 + 6;
    var extW = fitW * 1.05;
    var s = Math.min(h * 0.86 / extH, w * 0.9 / extW) * (S.zoom || 1);
    var zc = (S.showcase ? 14 : 18) * (1 + (S.explode || 0));
    var cx = w * 0.5;
    var cy = h * 0.5 + zc * cE * s;
    return { yaw: yaw, cY: cY, sY: sY, sE: sE, cE: cE, s: s, cx: cx, cy: cy };
  }

  // Draw one 3D voxel Sprite-Stacking frame with exact 360 yaw, elevation pitch, zoom, and ground shadow
  function drawVoxelFrame(ctx, fr, cam, wx, wy, wz, k, shadow) {
    var rx = wx * cam.cY - wy * cam.sY;
    var ry = wx * cam.sY + wy * cam.cY;
    var X0 = cam.cx + rx * cam.s;
    var Yg = cam.cy + ry * cam.s * cam.sE;
    var Sk = cam.s * k;
    var a = Sk * cam.cY, b = Sk * cam.sE * cam.sY, c = -Sk * cam.sY, d = Sk * cam.sE * cam.cY;
    var hw = fr.w * 0.5, hh = fr.h * 0.5;
    var ox = -a * hw - c * hh, oy = -b * hw - d * hh;
    var zs = cam.s * cam.cE;
    var zstep = k * zs;
    var copies = zstep > 1.05 ? Math.min(5, Math.ceil(zstep - 0.05)) : 1;

    // Ground shadow projected on pedestal
    if (shadow) {
      ctx.setTransform(a, b, c, d, X0 + ox + 1.5 * cam.s, Yg + oy + 0.8 * cam.s);
      ctx.drawImage(fr.sh, 0, 0, fr.w, fr.h, 0, 0, fr.w, fr.h);
    }

    // Authentic layer-by-layer Sprite-Stacking from bottom z=0 to top
    for (var z = 0; z <= fr.top; z++) {
      if (fr.empty[z]) continue;
      for (var j = 0; j < copies; j++) {
        var zz = wz + (z + j / copies) * k;
        ctx.setTransform(a, b, c, d, X0 + ox, Yg + oy - zz * zs);
        ctx.drawImage(fr.c, z * fr.w, 0, fr.w, fr.h, 0, 0, fr.w, fr.h);
      }
    }
    return { x: X0, y: Yg - (wz + fr.top * k) * zs };
  }

  var lastT = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    syncCanvas();

    var cid = detectCid();
    if (cid !== curCid) { active.length = 0; updateUiForMonster(); }

    // Action auto-link
    var V = window.__viewer;
    var curMode = (V && V.S && V.S.mode) ? V.S.mode : "";
    if (curMode && curMode !== lastMode) {
      lastMode = curMode;
      if (autoLink && ready) {
        if (curMode === "attack") triggerFx("sig");
        else if (curMode === "hit") triggerFx(getSkillInfo(cid).df ? "def" : "atk");
        else if (curMode === "death") triggerFx("die");
      }
    }

    var w = fxCv.width, h = fxCv.height;
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, w, h);

    if (active.length) {
      var cam = getViewerCam(w, h);
      var next = [];
      for (var i = 0; i < active.length; i++) {
        var v = active[i];
        v.t += dt;
        if (v.t < 0) { next.push(v); continue; }
        if (v.t >= v.dur) continue;
        next.push(v);
        var nf = v.mdl.frames.length;
        var fi = Math.min(nf - 1, Math.floor((v.t / v.dur) * nf));
        var fr = v.mdl.frames[fi];
        var topPt = drawVoxelFrame(fctx, fr, cam, v.ox, v.oy, v.oz, v.sc, v.mdl.shadow);

        // Crisp palette_D floating skill banner
        if (v.lbl && v.t < v.dur * 0.92) {
          var la = v.t < 0.12 ? v.t / 0.12 : (v.t > v.dur * 0.68 ? Math.max(0, 1 - (v.t - v.dur * 0.68) / (v.dur * 0.24)) : 1);
          fctx.setTransform(1, 0, 0, 1, 0, 0);
          fctx.globalAlpha = la;
          fctx.font = "bold 9px monospace,sans-serif";
          fctx.textAlign = "center";
          var ly = Math.max(16, Math.round(topPt.y - 8 - v.t * 8));
          var lx = Math.round(topPt.x);
          var tw = fctx.measureText(v.lbl).width + 10;
          fctx.fillStyle = "rgba(20,13,10,0.86)";
          fctx.fillRect(Math.round(lx - tw / 2), ly - 9, Math.round(tw), 12);
          fctx.strokeStyle = v.col || "#ffd84a";
          fctx.lineWidth = 1;
          fctx.strokeRect(Math.round(lx - tw / 2) + 0.5, ly - 8.5, Math.round(tw) - 1, 11);
          fctx.fillStyle = v.col || "#ffd84a";
          fctx.fillText(v.lbl, lx, ly);
          fctx.globalAlpha = 1;
        }
      }
      active = next;
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.textAlign = "start";
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.__VIEWER_FX_API = {
    trigger: triggerFx,
    getCid: detectCid,
    getSkill: function () { return getSkillInfo(detectCid()); },
    getStats: function () {
      return {
        cid: curCid, ready: ready, active: active.length,
        played: playedCount, totalMapped: Object.keys(MONS).length,
        fxModels: Object.keys(models).length, palette: "full-elemental-3d"
      };
    }
  };
})();
