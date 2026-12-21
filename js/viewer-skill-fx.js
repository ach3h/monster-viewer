/*!
 * Wasteland Monster Viewer - patch-gg/pixelfx (MIT) Skill VFX Preview Plugin
 * Covers all 139 monsters (c000-c138) across batch_01..batch_14.
 */
(function () {
  "use strict";
  if (window.__VIEWER_SKILL_FX_INIT) return;
  window.__VIEWER_SKILL_FX_INIT = true;

  var PALS = {"fire":["#3b0c06","#8c1e0c","#d94e14","#ff8e24","#ffd94a","#fff9d6"],"bluefire":["#0a1538","#16367a","#2674c8","#4ec8f5","#b8f4ff","#ffffff"],"lightning":["#14103a","#332a8a","#5c68e0","#8ec4ff","#d9f4ff","#ffffff"],"redvolt":["#360812","#8a1228","#e02c44","#ff7a66","#ffd2a6","#ffffff"],"ice":["#0b2238","#184e78","#2e96c8","#74d8f5","#ccf4ff","#ffffff"],"water":["#082038","#104c78","#2288b8","#5ecae8","#c2f2ff","#ffffff"],"acid":["#10260c","#265c18","#50a822","#9be632","#dcff8a","#f8ffe0"],"shadow":["#12081c","#34144c","#6c248c","#a848d4","#e0a2ff","#fff0ff"],"gold":["#3a2008","#884e10","#d48c1c","#ffd038","#fff09c","#ffffff"],"steel":["#1c2028","#424a58","#788498","#b4c2d8","#e2ecfa","#ffffff"],"steam":["#2c2624","#5c524c","#988c82","#cec4ba","#f0eae4","#ffffff"],"holy":["#3c2408","#966014","#e8a828","#ffe066","#fff6b8","#ffffff"]};
  var MONS = {"c100":{"n":"火焰环","ka":"Fire Magic Ⅲ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c101":{"n":"烟囱烈焰","ka":"Fire Magic Ⅳ","fx":"fire/flame-pillar","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.48,"t":"L"},"c102":{"n":"火山喷发","ka":"Fire Magic Ⅴ","fx":"fire/fire-ring","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.48,"t":"L"},"c103":{"n":"炭火冲撞","ka":"4-Hit Attack","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.54,"t":"XL"},"c104":{"n":"幽灵暗爆","ka":"Dodge UP","fx":"shadow/dark-explosion","af":"shadow/dark-explosion","df":"arcane/blink-out","dn":"幽影闪避","ef":"shadow/dark-explosion","p":"bluefire","s":0.42,"t":"S"},"c105":{"n":"液压暴拳","ka":"Counter","fx":"melee/hammer-smash","af":"impacts/crit-hit","df":"impacts/parry","dn":"活塞反击","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c106":{"n":"天雷降临","ka":"Lightning Magic Ⅳ","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","p":"lightning","s":0.44,"t":"M"},"c107":{"n":"高压水炮","ka":"3-Hit Attack","fx":"water/water-jet","af":"water/splash","df":"","dn":"","ef":"explosions/small-explosion","p":"water","s":0.46,"t":"M"},"c108":{"n":"铁管旋风","ka":"Full Reflect","fx":"melee/spin-slash","af":"melee/heavy-cleave","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c109":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c110":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c111":{"n":"狂犬利爪","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/double-slash","df":"arcane/blink-out","dn":"敏捷闪避","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c112":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c113":{"n":"狂乱连击","ka":"3-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c114":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c115":{"n":"震荡波","ka":"Area Attack Ⅱ","fx":"scifi/emp-blast","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c116":{"n":"狂乱连击","ka":"4-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c117":{"n":"雷鸣声波","ka":"Lightning Magic Ⅳ","fx":"lightning/thunderclap","af":"scifi/emp-blast","df":"","dn":"","ef":"explosions/plasma-explosion","p":"gold","s":0.44,"t":"M"},"c118":{"n":"狂乱连击","ka":"5-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c119":{"n":"圣光修复","ka":"Heal Maddy","fx":"holy/heal-aoe","af":"explosions/plasma-explosion","df":"","dn":"","ef":"explosions/small-explosion","p":"holy","s":0.44,"t":"M"},"c120":{"n":"铁砧重锤","ka":"Counter","fx":"melee/hammer-smash","af":"melee/heavy-cleave","df":"impacts/parry","dn":"铁砧反击","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c121":{"n":"提灯电弧","ka":"Half Reflect","fx":"lightning/zap-hit","af":"lightning/zap-hit","df":"impacts/shield-block","dn":"提灯半反","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c122":{"n":"灼热铁钳","ka":"Fire Magic Ⅳ","fx":"fire/fireball","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c123":{"n":"焊弧雷击","ka":"Lightning Magic Ⅳ","fx":"lightning/lightning-strike","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/plasma-explosion","p":"lightning","s":0.44,"t":"M"},"c124":{"n":"惊吓强光","ka":"(none)","fx":"scifi/emp-blast","af":"lightning/zap-hit","df":"arcane/blink-out","dn":"闪光脱身","ef":"explosions/small-explosion","p":"gold","s":0.42,"t":"S"},"c125":{"n":"废土重击","ka":"(基础攻击)","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.4,"t":"S"},"c126":{"n":"铁板突刺","ka":"(废土特化)","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"impacts/shield-block","dn":"钢板格挡","ef":"explosions/small-explosion","p":"steel","s":0.42,"t":"S"},"c127":{"n":"铁牙撕咬","ka":"(废土特化)","fx":"melee/claw-swipe","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/smoke-bomb","p":"gold","s":0.46,"t":"L"},"c128":{"n":"铁门重斩","ka":"(废土特化)","fx":"melee/heavy-cleave","af":"melee/sword-slash","df":"impacts/shield-block","dn":"铁盾格挡","ef":"explosions/small-explosion","p":"steel","s":0.48,"t":"L"},"c129":{"n":"齿轮秘能","ka":"(none)","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"scifi/force-field","dn":"齿轮力场","ef":"explosions/plasma-explosion","p":"gold","s":0.48,"t":"L"},"c130":{"n":"废土重击","ka":"(基础攻击)","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.48,"t":"L"},"c131":{"n":"冰霜号令","ka":"Ice Magic Ⅱ","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/plasma-explosion","p":"ice","s":0.48,"t":"L"},"c132":{"n":"电磁广播","ka":"Area Attack Ⅲ","fx":"scifi/emp-blast","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/plasma-explosion","p":"acid","s":0.5,"t":"L"},"c133":{"n":"路牌二连斩","ka":"Perfect Dodge","fx":"melee/double-slash","af":"melee/sword-slash","df":"arcane/blink-out","dn":"完美闪避","ef":"explosions/small-explosion","p":"gold","s":0.48,"t":"L"},"c134":{"n":"暗影反制","ka":"Full Reflect","fx":"shadow/dark-explosion","af":"melee/claw-swipe","df":"scifi/force-field","dn":"暗影全反","ef":"shadow/dark-explosion","p":"shadow","s":0.48,"t":"L"},"c135":{"n":"履带重炮","ka":"4-Hit Attack","fx":"fire/fireball","af":"explosions/small-explosion","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.48,"t":"L"},"c136":{"n":"雷霆王座","ka":"Lightning Magic Ⅲ","fx":"lightning/thunderclap","af":"lightning/lightning-strike","df":"","dn":"","ef":"explosions/plasma-explosion","p":"redvolt","s":0.56,"t":"XL"},"c137":{"n":"锅炉熔瀑","ka":"Fire Magic Ⅴ","fx":"fire/flame-pillar","af":"fire/fire-ring","df":"","dn":"","ef":"explosions/big-explosion","p":"bluefire","s":0.56,"t":"XL"},"c138":{"n":"惊喜星爆","ka":"Area Attack Ⅲ","fx":"explosions/plasma-explosion","af":"holy/heal-aoe","df":"","dn":"","ef":"explosions/plasma-explosion","p":"holy","s":0.42,"t":"S"},"c000":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c001":{"n":"格挡反击","ka":"Parry","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c002":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c003":{"n":"电弧冲击","ka":"Lightning Magic Ⅰ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.4,"t":"S"},"c004":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c005":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c006":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.4,"t":"S"},"c007":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c008":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c009":{"n":"火焰环","ka":"Fire Magic Ⅰ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c010":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.44,"t":"M"},"c011":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c012":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.44,"t":"M"},"c013":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","p":"gold","s":0.48,"t":"L"},"c014":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"steel","s":0.54,"t":"XL"},"c015":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c016":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c017":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c018":{"n":"格挡反击","ka":"Parry","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c019":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c020":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.4,"t":"S"},"c021":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c022":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c023":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c024":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c025":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c026":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/big-explosion","p":"steel","s":0.48,"t":"L"},"c027":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"steel","s":0.54,"t":"XL"},"c028":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c029":{"n":"狂乱连击","ka":"3-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.4,"t":"S"},"c030":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.4,"t":"S"},"c031":{"n":"格挡反击","ka":"Parry","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c032":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c033":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c034":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c035":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c036":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c037":{"n":"电弧冲击","ka":"Lightning Magic Ⅰ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.44,"t":"M"},"c038":{"n":"火焰环","ka":"Fire Magic Ⅰ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c039":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.44,"t":"M"},"c040":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c041":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"steel","s":0.48,"t":"L"},"c042":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/big-explosion","p":"gold","s":0.48,"t":"L"},"c043":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","p":"gold","s":0.54,"t":"XL"},"c044":{"n":"熔炉吐息","ka":"Fire Magic Ⅲ","fx":"fire/fire-breath","af":"fire/flame-pillar","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.54,"t":"XL"},"c045":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c046":{"n":"格挡反击","ka":"Parry","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c047":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.4,"t":"S"},"c048":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c049":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c050":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c051":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c052":{"n":"重劈直击","ka":"Direct Attack Ⅰ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c053":{"n":"寒冰尖刺","ka":"Ice Magic Ⅰ","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","p":"ice","s":0.44,"t":"M"},"c054":{"n":"火焰环","ka":"Fire Magic Ⅰ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c055":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c056":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c057":{"n":"全反射力场","ka":"Full Reflect","fx":"scifi/force-field","af":"explosions/plasma-explosion","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","p":"bluefire","s":0.44,"t":"M"},"c058":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"steel","s":0.48,"t":"L"},"c059":{"n":"狂乱连击","ka":"3-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.48,"t":"L"},"c060":{"n":"毒牙暴击","ka":"Critical UP","fx":"nature/acid-splash","af":"impacts/crit-hit","df":"","dn":"","ef":"shadow/dark-explosion","p":"acid","s":0.54,"t":"XL"},"c061":{"n":"幻影突袭","ka":"Dodge UP","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c062":{"n":"寒冰尖刺","ka":"Ice Magic Ⅰ","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","p":"ice","s":0.4,"t":"S"},"c063":{"n":"寒冰尖刺","ka":"Ice Magic Ⅰ","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","p":"ice","s":0.4,"t":"S"},"c064":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c065":{"n":"寒冰尖刺","ka":"Ice Magic Ⅰ","fx":"ice/ice-spikes","af":"ice/frost-nova","df":"","dn":"","ef":"explosions/small-explosion","p":"ice","s":0.4,"t":"S"},"c066":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c067":{"n":"电弧冲击","ka":"Lightning Magic Ⅰ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.44,"t":"M"},"c068":{"n":"铁盾反震","ka":"Half Reflect","fx":"impacts/shield-block","af":"melee/heavy-cleave","df":"impacts/shield-block","dn":"半反射盾","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c069":{"n":"格挡反击","ka":"Counter","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.44,"t":"M"},"c070":{"n":"天雷降临","ka":"Lightning Magic Ⅲ","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","p":"lightning","s":0.44,"t":"M"},"c071":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.44,"t":"M"},"c072":{"n":"冰霜新星","ka":"Ice Magic Ⅲ","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/big-explosion","p":"ice","s":0.48,"t":"L"},"c073":{"n":"白钢雷暴","ka":"Area Attack Ⅱ","fx":"lightning/chain-lightning","af":"melee/spin-slash","df":"","dn":"","ef":"explosions/plasma-explosion","p":"steel","s":0.54,"t":"XL"},"c074":{"n":"格挡反击","ka":"Parry","fx":"melee/hammer-smash","af":"melee/sword-slash","df":"impacts/parry","dn":"招架反击","ef":"explosions/small-explosion","p":"gold","s":0.4,"t":"S"},"c075":{"n":"蒸汽烟爆","ka":"Perfect Dodge","fx":"explosions/smoke-bomb","af":"fire/fire-breath","df":"arcane/blink-out","dn":"蒸汽闪避","ef":"explosions/small-explosion","p":"steam","s":0.42,"t":"S"},"c076":{"n":"要害暴击","ka":"Critical UP","fx":"impacts/crit-hit","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"redvolt","s":0.4,"t":"S"},"c077":{"n":"全反射力场","ka":"Full Reflect","fx":"scifi/force-field","af":"explosions/plasma-explosion","df":"scifi/force-field","dn":"全反射盾","ef":"explosions/small-explosion","p":"bluefire","s":0.4,"t":"S"},"c078":{"n":"电弧冲击","ka":"Lightning Magic Ⅱ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.4,"t":"S"},"c079":{"n":"冰霜新星","ka":"Ice Magic Ⅱ","fx":"ice/frost-nova","af":"ice/ice-spikes","df":"","dn":"","ef":"explosions/small-explosion","p":"ice","s":0.4,"t":"S"},"c080":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c081":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c082":{"n":"电弧冲击","ka":"Lightning Magic Ⅱ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.4,"t":"S"},"c083":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"},"c084":{"n":"天雷降临","ka":"Lightning Magic Ⅲ","fx":"lightning/lightning-strike","af":"lightning/thunderclap","df":"","dn":"","ef":"explosions/plasma-explosion","p":"lightning","s":0.44,"t":"M"},"c085":{"n":"骨镰连斩","ka":"4-Hit Attack","fx":"melee/double-slash","af":"nature/acid-splash","df":"","dn":"","ef":"explosions/small-explosion","p":"acid","s":0.44,"t":"M"},"c086":{"n":"重劈直击","ka":"Direct Attack Ⅱ","fx":"melee/heavy-cleave","af":"melee/hammer-smash","df":"","dn":"","ef":"explosions/big-explosion","p":"gold","s":0.48,"t":"L"},"c087":{"n":"震荡波","ka":"Area Attack Ⅱ","fx":"scifi/emp-blast","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/big-explosion","p":"gold","s":0.48,"t":"L"},"c088":{"n":"烈焰柱","ka":"Fire Magic Ⅳ","fx":"fire/flame-pillar","af":"fire/fireball","df":"","dn":"","ef":"explosions/big-explosion","p":"fire","s":0.54,"t":"XL"},"c089":{"n":"火焰环","ka":"Fire Magic Ⅰ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.4,"t":"S"},"c090":{"n":"幻影突袭","ka":"Perfect Dodge","fx":"melee/claw-swipe","af":"melee/sword-slash","df":"arcane/blink-out","dn":"瞬步闪避","ef":"explosions/small-explosion","p":"acid","s":0.4,"t":"S"},"c091":{"n":"二连斩","ka":"2-Hit Attack","fx":"melee/double-slash","af":"melee/sword-slash","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.4,"t":"S"},"c092":{"n":"电弧冲击","ka":"Lightning Magic Ⅱ","fx":"lightning/chain-lightning","af":"lightning/zap-hit","df":"","dn":"","ef":"explosions/small-explosion","p":"lightning","s":0.4,"t":"S"},"c093":{"n":"铁钩反杀","ka":"Counter","fx":"melee/sword-slash","af":"impacts/crit-hit","df":"impacts/parry","dn":"铁钩反击","ef":"explosions/small-explosion","p":"redvolt","s":0.42,"t":"S"},"c094":{"n":"火焰环","ka":"Fire Magic Ⅱ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.4,"t":"S"},"c095":{"n":"火焰环","ka":"Fire Magic Ⅰ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.4,"t":"S"},"c096":{"n":"狂乱连击","ka":"3-Hit Attack","fx":"melee/double-slash","af":"melee/claw-swipe","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c097":{"n":"火焰环","ka":"Fire Magic Ⅱ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c098":{"n":"火焰环","ka":"Fire Magic Ⅲ","fx":"fire/fire-ring","af":"fire/fire-breath","df":"","dn":"","ef":"explosions/small-explosion","p":"fire","s":0.44,"t":"M"},"c099":{"n":"旋风范围斩","ka":"Area Attack Ⅰ","fx":"melee/spin-slash","af":"impacts/ground-slam","df":"","dn":"","ef":"explosions/small-explosion","p":"steel","s":0.44,"t":"M"}};
  var COLS = {
    fire: "#ff9a3c", bluefire: "#5cd8ff", lightning: "#9ec8ff", redvolt: "#ff6e7a",
    ice: "#7ee8ff", water: "#5ed2f0", acid: "#a8f048", shadow: "#d88cff",
    gold: "#ffd84a", steel: "#cfe0f5", steam: "#e8dfd6", holy: "#fff08a"
  };

  var cache = new Map();
  var active = [];
  var autoLink = true;
  var curCid = null;
  var lastModeText = "";
  var bakeBudget = 3;
  var bakedCount = 0;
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
  }
  syncCanvas();

  function mkC(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function getCache(fxId, palKey) {
    var key = fxId + "|" + (palKey || "");
    var e = cache.get(key);
    if (e) return e;
    var P = window.PIXELFX;
    if (!P || !P.FX[fxId]) return null;
    var mod = P.FX[fxId], meta = mod.meta || {};
    var sz = meta.size || [128, 128], ori = meta.origin || [sz[0] / 2, sz[1] / 2];
    var dur = Math.min(meta.duration || 1.2, meta.loop ? 1.25 : 2.1);
    var fps = 15, total = Math.max(5, Math.ceil(dur * fps));
    var opts = { x: ori[0], y: ori[1], seed: 1 };
    if (palKey && PALS[palKey] && meta.options && Array.isArray(meta.options.palette)) {
      opts.palette = PALS[palKey];
    }
    e = {
      key: key, fxId: fxId, mod: mod,
      w: sz[0], h: sz[1], ox: ori[0], oy: ori[1],
      fps: fps, dur: dur, total: total, frames: [],
      fxInst: P.createFx(mod, opts),
      fbuf: P.createFrame(sz[0], sz[1]),
      rgba: new Uint8ClampedArray(sz[0] * sz[1] * 4),
      next: 0, done: false
    };
    cache.set(key, e);
    return e;
  }

  function getFrame(e, idx) {
    var ti = idx < 0 ? 0 : idx >= e.total ? e.total - 1 : idx;
    if (ti < e.frames.length) return e.frames[ti];
    var P = window.PIXELFX;
    while (e.next <= ti && !e.done && bakeBudget > 0) {
      bakeBudget--;
      e.fxInst.update(1 / e.fps);
      P.clearFrame(e.fbuf);
      e.fxInst.draw(e.fbuf);
      P.composite(e.fbuf, e.rgba, null);
      var c = mkC(e.w, e.h), g = c.getContext("2d");
      var img = g.createImageData(e.w, e.h);
      img.data.set(e.rgba);
      g.putImageData(img, 0, 0);
      e.frames.push(c);
      e.next++;
      bakedCount++;
      if (e.next >= e.total) { e.done = true; e.fxInst = null; e.fbuf = null; e.rgba = null; }
    }
    return e.frames.length ? e.frames[Math.min(ti, e.frames.length - 1)] : null;
  }

  function getZoomFactor() {
    var z = document.getElementById("zoom");
    return z ? Math.max(0.5, Math.min(2.5, parseFloat(z.value) || 1)) : 1;
  }

  function isShowcase() {
    var btn = document.getElementById("showcase");
    return !!(btn && btn.classList.contains("on"));
  }

  function detectCid() {
    var onCard = document.querySelector("#cards .card.on");
    if (onCard) {
      var m = onCard.textContent.match(/\bc\d{3}\b/);
      if (m) return m[0];
    }
    var first = document.querySelector("#cards .card");
    if (first) {
      var m2 = first.textContent.match(/\bc\d{3}\b/);
      if (m2) return m2[0];
    }
    return "c000";
  }

  function getSkillInfo(cid) {
    return MONS[cid] || { n: "废土重击", ka: "", fx: "melee/sword-slash", af: "impacts/crit-hit", df: "", dn: "", ef: "explosions/small-explosion", p: "fire", s: 0.45, t: "M" };
  }

  function triggerFx(kind) {
    syncCanvas();
    var w = fxCv.width, h = fxCv.height;
    if (!w || !h) return;
    if (isShowcase()) {
      // Showcase mode: fire 3 representative monster skills across the platform
      var cards = Array.prototype.slice.call(document.querySelectorAll("#cards .card"));
      var picks = cards.slice(0, Math.min(4, cards.length));
      picks.forEach(function (card, idx) {
        var m = card.textContent.match(/\bc\d{3}\b/);
        var sk = getSkillInfo(m ? m[0] : "c000");
        var fxId = kind === "atk" ? sk.af : kind === "die" ? sk.ef : (kind === "def" && sk.df ? sk.df : sk.fx);
        var e = getCache(fxId, sk.p);
        if (!e) return;
        playedCount++;
        var rx = 0.25 + (idx / Math.max(1, picks.length - 1)) * 0.5;
        var ry = 0.54 + (idx % 2 ? 0.08 : -0.04);
        active.push({ e: e, t: -idx * 0.12, dur: e.dur, rx: rx, ry: ry, sc: sk.s * 1.15, lbl: sk.n, col: COLS[sk.p] || "#ffd21a" });
      });
      return;
    }
    var cid = detectCid();
    var sk = getSkillInfo(cid);
    var fxId = sk.fx, lbl = sk.n;
    if (kind === "atk") { fxId = sk.af; lbl = sk.n + " · 普攻"; }
    else if (kind === "def" && sk.df) { fxId = sk.df; lbl = sk.dn || "反制触发"; }
    else if (kind === "die") { fxId = sk.ef; lbl = "解体爆破"; }
    var e = getCache(fxId, sk.p);
    if (!e) return;
    if (active.length >= 6) active.shift();
    playedCount++;
    // Scale proportionally to viewer canvas resolution (~160-320 logical px)
    var baseScale = Math.max(0.55, Math.min(1.6, (Math.min(w, h) / 180) * sk.s * 1.65));
    active.push({
      e: e, t: 0, dur: e.dur,
      rx: 0.5, ry: 0.60,
      sc: baseScale,
      lbl: lbl,
      col: COLS[sk.p] || "#ffd21a"
    });
  }

  // Inject UI section into <aside> right before "视角切换"
  var style = document.createElement("style");
  style.textContent =
    ".sfx-box{background:rgba(16,11,8,.65);border:1px solid #4a2c1a;border-radius:3px;padding:7px 8px;margin-top:4px}" +
    ".sfx-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px}" +
    ".sfx-name{font-weight:bold;font-size:13px;color:#ffd21a}" +
    ".sfx-ka{font-size:10px;color:#c9b8a3;background:#2f251e;border:1px solid #5a4230;border-radius:2px;padding:1px 5px}" +
    ".sfx-id{font-size:10px;color:#9c8b7a;font-family:ui-monospace,monospace;margin-bottom:6px;word-break:break-all}" +
    ".sfx-btns{display:flex;flex-wrap:wrap;gap:5px}" +
    ".sfx-btns button{flex:1 1 auto;font-size:12px}" +
    ".sfx-cast{background:linear-gradient(#b8481a,#7a260c)!important;border-color:#ff9e4a!important;color:#fff5d6!important;font-weight:bold}";
  document.head.appendChild(style);

  var h3 = document.createElement("h3");
  h3.innerHTML = '技能特效（pixelfx · <kbd>F</kbd>）';
  var box = document.createElement("div");
  box.className = "sfx-box";
  box.id = "skillFxPanel";
  box.innerHTML =
    '<div class="sfx-top"><span class="sfx-name" id="sfxName">--</span><span class="sfx-ka" id="sfxKa">--</span></div>' +
    '<div class="sfx-id" id="sfxId">patch-gg/pixelfx</div>' +
    '<div class="sfx-btns">' +
      '<button id="sfxCast" class="sfx-cast">✨ 释放技能 [F]</button>' +
      '<button id="sfxAtk">⚔ 普攻</button>' +
      '<button id="sfxDef" style="display:none">🛡 反制</button>' +
      '<button id="sfxDie">💥 爆破</button>' +
    '</div>' +
    '<label class="chk" style="margin-top:6px"><input type="checkbox" id="sfxAuto" checked> 切「攻击/击退/死亡」自动播特效</label>';

  // Insert before the 视角切换 h3 if found, else append to aside
  var targetH3 = null;
  var h3s = aside.querySelectorAll("h3");
  for (var i = 0; i < h3s.length; i++) {
    if (h3s[i].textContent.indexOf("视角") !== -1) { targetH3 = h3s[i]; break; }
  }
  if (targetH3) {
    aside.insertBefore(h3, targetH3);
    aside.insertBefore(box, targetH3);
  } else {
    aside.appendChild(h3);
    aside.appendChild(box);
  }

  var elName = document.getElementById("sfxName");
  var elKa = document.getElementById("sfxKa");
  var elId = document.getElementById("sfxId");
  var btnCast = document.getElementById("sfxCast");
  var btnAtk = document.getElementById("sfxAtk");
  var btnDef = document.getElementById("sfxDef");
  var btnDie = document.getElementById("sfxDie");
  var chkAuto = document.getElementById("sfxAuto");

  btnCast.addEventListener("click", function () { triggerFx("sig"); });
  btnAtk.addEventListener("click", function () { triggerFx("atk"); });
  btnDef.addEventListener("click", function () { triggerFx("def"); });
  btnDie.addEventListener("click", function () { triggerFx("die"); });
  chkAuto.addEventListener("change", function () { autoLink = chkAuto.checked; });

  window.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      triggerFx("sig");
    }
  });

  function updatePanelForMonster(cid) {
    var sk = getSkillInfo(cid);
    elName.textContent = "✨ " + sk.n;
    elName.style.color = COLS[sk.p] || "#ffd21a";
    elKa.textContent = sk.ka || "废土特化";
    elId.textContent = "主技: " + sk.fx + (sk.df ? " · 反制: " + sk.df : "");
    if (sk.df) {
      btnDef.style.display = "";
      btnDef.textContent = "🛡 " + (sk.dn || "反制");
    } else {
      btnDef.style.display = "none";
    }
  }

  // Watch action button clicks for auto-trigger
  var modesEl = document.getElementById("modes");
  if (modesEl) {
    modesEl.addEventListener("click", function (e) {
      if (!autoLink) return;
      var btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      var txt = btn.textContent || "";
      if (txt.indexOf("攻击") !== -1) triggerFx("sig");
      else if (txt.indexOf("击退") !== -1) {
        var sk = getSkillInfo(detectCid());
        triggerFx(sk.df ? "def" : "atk");
      } else if (txt.indexOf("死亡") !== -1) triggerFx("die");
    });
  }
  var replayBtn = document.getElementById("replay");
  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      if (!autoLink) return;
      var onMode = document.querySelector("#modes button.on");
      var txt = onMode ? onMode.textContent : "";
      if (txt.indexOf("攻击") !== -1) triggerFx("sig");
      else if (txt.indexOf("死亡") !== -1) triggerFx("die");
    });
  }

  // Main overlay render loop
  var lastT = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    syncCanvas();

    var cid = detectCid();
    if (cid !== curCid) {
      curCid = cid;
      updatePanelForMonster(cid);
    }

    // Detect keyboard action switch (Z/C)
    var onMode = document.querySelector("#modes button.on");
    var mTxt = onMode ? onMode.textContent : "";
    if (mTxt !== lastModeText) {
      var prev = lastModeText;
      lastModeText = mTxt;
      if (prev && autoLink) {
        if (mTxt.indexOf("攻击") !== -1) triggerFx("sig");
        else if (mTxt.indexOf("死亡") !== -1) triggerFx("die");
      }
    }

    fctx.clearRect(0, 0, fxCv.width, fxCv.height);
    if (active.length) {
      bakeBudget = 3;
      fctx.imageSmoothingEnabled = false;
      var zf = getZoomFactor();
      var w = fxCv.width, h = fxCv.height;
      var next = [];
      for (var i = 0; i < active.length; i++) {
        var v = active[i];
        v.t += dt;
        if (v.t < 0) { next.push(v); continue; }
        if (v.t >= v.dur) continue;
        next.push(v);
        var idx = Math.floor((v.t / v.dur) * v.e.total);
        var fr = getFrame(v.e, idx);
        if (!fr) continue;
        var sc = v.sc * (isShowcase() ? 1 : (0.7 + 0.3 * zf));
        var px = Math.round(w * v.rx), py = Math.round(h * v.ry);
        var fade = v.t > v.dur * 0.82 ? Math.max(0, 1 - (v.t - v.dur * 0.82) / (v.dur * 0.18)) : 1;
        fctx.globalAlpha = fade;
        fctx.drawImage(
          fr,
          Math.round(px - v.e.ox * sc),
          Math.round(py - v.e.oy * sc),
          Math.round(fr.width * sc),
          Math.round(fr.height * sc)
        );
        // Skill name floating banner above monster
        if (v.lbl && v.t < 1.35) {
          var la = v.t < 0.14 ? v.t / 0.14 : v.t > 1.0 ? Math.max(0, 1 - (v.t - 1.0) / 0.35) : 1;
          var ly = Math.max(16, Math.round(h * 0.20 - v.t * 10));
          fctx.globalAlpha = la;
          fctx.font = "bold 9px monospace,sans-serif";
          fctx.textAlign = "center";
          var tw = fctx.measureText(v.lbl).width + 8;
          fctx.fillStyle = "rgba(16,10,6,0.82)";
          fctx.fillRect(Math.round(px - tw / 2), ly - 9, Math.round(tw), 12);
          fctx.fillStyle = v.col;
          fctx.fillText(v.lbl, px, ly);
        }
      }
      active = next;
      fctx.globalAlpha = 1;
      fctx.textAlign = "start";
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.__VIEWER_FX_API = {
    trigger: triggerFx,
    getCid: detectCid,
    getSkill: function () { return getSkillInfo(detectCid()); },
    getStats: function () { return { cid: curCid, active: active.length, baked: bakedCount, played: playedCount, totalMapped: Object.keys(MONS).length }; }
  };
})();
