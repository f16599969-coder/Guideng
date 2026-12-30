// Build-time localization. Use the whole line whenever a label also
// appears inside a sentence. Longer matches take priority.
const copy = {}
copy['mechanism.js'] = `
新月|Crescent
金乌|Sun
船锚|Anchor
飞燕|Swallow
白鲸|Whale
北星|Polaris
远帆|Sail
双鱼|Twin Fish
重启机芯|Wind the Clockwork
三重星盘|The Star Dial
接续铜轨|Restore Power
回应雾号|Answer the Ferry
校定航线|Plot a Course
驶过风眼|Through the Storm
系上归缆|Secure the Lines
平安靠岸|Safe in Harbor
`

copy['journal.js'] = `
一弯清辉，悬在西山。|A sliver of light above the western hills.
如钩|hook
晨雾里，东边升起一轮火。|A ball of fire rises in the eastern mist.
日出|dawn
两只铁爪，牢牢钩住海床。|Two iron claws grip the seabed.
沉铁|iron
檐下的旧巢，等回了剪刀尾。|A forked tail returns to the nest under the eaves.
剪尾|fork
背脊一弓，喷起两道水柱。|An arching back, two plumes of spray.
喷水|spout
众星绕它，它却守在正北。|It holds true north as the stars wheel round.
正北|north
风把桅杆上的白布吹鼓了。|White cloth swells in the wind on the mast.
借风|wind
两条银鳞，一去一回。|Two silver streaks swim past each other.
成双|pair
交班|Watch
今夜，留一盏灯|Leave a Light On
十一月十七日　廿三时三刻|17 November · 23:45
雾压下来时，码头的钟停了。请替我守到末班船进港。|The pier clock stopped when the fog rolled in. Keep watch for me until the last ferry comes in.
小满搭的是这一班，捎了封信给你。她若迟了，别关灯。|Xiaoman’s aboard with a letter for you. Keep the light on, even if she’s late.
接班手续|Taking Watch
星盘|Dial
把海上的事记下来|What I Saw at Sea
交班附记　·　星盘|Watch notes · Star dial
我每夜挑三件看见的东西，刻在转盘上。认出图案，就知道盘该怎么开了。|Each night I engrave three things I’ve seen on the dial. Name them and you can open it.
认准表盖十二点的红石，三个记号都要转到它脚下。|Line up all three symbols under the ruby at twelve o’clock.
夜班见闻|Night Sightings
铜轨|Power
断在最后一尺|The Last Foot of Wire
修理记录　·　十七号机|Repair log · Unit 17
雷击烧断了两路灯线。铜轨可以旋转，须一节咬一节，少一段都不成。|Lightning burnt out both lamp circuits. Turn the copper tracks until every piece connects.
上一班换过电珠了。灯要是不亮，先查铜轨。|The last keeper changed the bulbs. If they stay dark, check the tracks first.
配电简图|Circuit Diagram
灯语|Signals
隔着雾，也能说话|A Voice in the Fog
抄录　·　外港呼号|Outer harbor · Signal codes
船上的一组灯语闪四次。找出相同的来电，照右栏的五闪回给它。|Match the ferry’s four flashes on the left. Send the five flashes opposite as your reply.
实心圆是短闪，横杠是长闪。可以把选中的一行夹在仪器旁。|A dot is short. A dash is long. Pin a row beside the instrument for reference.
船岸对照表|Call and Reply
潮路|Tides
水下有两道石脊|Two Sunken Ridges
引航须知　·　试船|Pilot’s notes · Trial run
水尺不足二米时，走浅潮道。水尺达到二米，再看海水是涨是退。|Below two meters, take the shallow route. At two meters or more, check if the tide is rising or falling.
航路仪里先试一次。它认得四枚浮标，亮错了可以重来。|Test your course on the four buoys here first. If you signal the wrong one, try again.
潮位与航路|Tidal Routes
归缆|Lines
留一寸余地|A Little Slack
十七栈桥　·　系泊|Pier 17 · Mooring
船贴上栈桥，先把两端的绳挂好。绞盘别一口气拧到底，浪会把船带开。|Once alongside, secure both lines. Work the winch in short pulls. The waves will tug her away.
缆索绷得太紧，离合器会打滑。松一松，等下一次浪。|Too much tension and the clutch slips. Let go and wait for the next wave.
靠泊次序|Tying Up
 米　| m ·␣
涨潮 ↑|Rising ↑
退潮 ↓|Falling ↓
外|Outer
中|Middle
内|Inner
浅潮|Shallow
退潮|Falling
涨潮|Rising
夜班<br>已接|ON<br>WATCH
雾岬港 · 灯塔值班室|Mistcape Harbor · Watch Room
壹|I
贰|II
叁|III
黄铜钥匙顺转两圈。|Turn the brass key clockwise twice.
翻到「星盘」，校准图记。|Open the Dial tab. Align the symbols.
接通两路铜轨，等船来电。|Wire both lamps. Wait for the ferry’s call.
钥匙就在仪器正面。<br>若是棘轮咬得紧，点它也行。|The key is on the front.<br>If it sticks, tap it instead.
marks[i]+'环'|marks[i]
便笺已夹好|Clues pinned
夹下三条线索|Pin all three clues
左侧一枚是电源，右侧两枚是灯。<br>从发亮的端头向外接，十六个转子都应亮起。|Power on the left, two lamps on the right.<br>Work out from the live end. All 16 tiles must light up.
已收来电　|Call received ·␣
待收|waiting
船上来电|Ferry call
岸上回电|Your reply
轻点一行，夹到仪器旁。回电仍须亲手操作。|Tap a row to pin it. Send the reply yourself.
今夜水尺　|Tide gauge ·␣
选出一条合适的航路，夹在仪器旁。|Tap a route to pin it beside the instrument.
等渡船横靠十七栈桥。|Wait for the ferry to reach Pier 17.
将两根缆绳系在两端的铜桩上。|Tie both lines to the brass bollards.
按住绞盘收缆，在红区前松手。|Hold the winch. Release before the red zone.
右页原有两行字，被雨淋花了。<br>隐约还能认出几个字……<br><br>「也有人在等你。」|Rain has blurred two lines of ink.<br>A few words are just legible…<br><br>“Someone’s waiting for you, too.”
电源|Power
'旋转接通',396,346,40|'Turn to join',396,346,34
灯室|Lamps
回电　|Reply ·␣
雾岬港旧版画|An old print of Mistcape Harbor
鲸尾与飞燕|Whale flukes and a swallow in flight
机芯和电珠|Clockwork and bulbs
灯塔顶的聚光透镜|The lens at the top of the lighthouse
礁门和航标|Reef Gate and its beacons
系泊缆绳|Mooring lines
、|,␣
`

copy['chartroom.js'] = `
tide+detail|tide+' '+detail
鲸背湾|Whaleback Bay
中水道|Midchannel
青磷滩|Blue Shoal
水浅，湾里有顺流。|Low water. A fair current in the bay.
湾内避风，绕行稍慢。|A longer, sheltered route around the bay.
水浅，滩头顶流。|Low water. A head current at the shoal.
涨潮，滩头顺流。|The rising tide carries you over the shoal.
退潮，滩头水急。|A strong ebb runs over the shoal.
港务局常用的引航水道。|The harbor pilots’ usual route.
离灯后船能多滑一段。留意外礁边的鲸息。|The ferry coasts farther in the dark. Look for a whale spout off Outer Reef.
船尾会泛蓝。红灯要多照半秒，转绿即回照。|The wake glows blue. Hold each red light half a second longer. Return to the cabin on green.
依次照亮三座航标，帮白鹭号穿过礁门。|Light three beacons in turn to guide Egret through Reef Gate.
 米| m
`

copy['rescue.js'] = `
外礁|Outer Reef
长堤|Breakwater
窄门|Narrows
一|once
两|twice
三|three times
白鹭号看见光了|Egret sees your light
应灯|Echo␣
下，再照回船舱|, then light the cabin
已回应，照回白鹭号| answered. Light Egret again
这盏不对，找每组闪|Wrong light. Look for red flashing␣
下的红灯| per group
红灯分组闪烁，照住每组闪|Hold on the red light that flashes␣
下的那一盏| per group
拖动光束，跟住白鹭号的暖色船舱|Drag the beam to follow Egret’s amber cabin
已驶入避风水道。|You’ve reached sheltered waters.
把光圈移到橙色船舱上。拖着它跟船走，移开后渡船会减速。|Drag the circle over the orange cabin. Follow the ferry or she’ll slow down.
把光圈移到标出的红灯上，等它变成常亮的绿灯。|Keep the circle on the marked red light until it turns steady green.
船灯回应了|Egret answered
岸灯两闪|Two flashes ashore
已过礁门|Clear of Reef Gate
　·　每组闪'+words[m.flashes[target]]+'下'| · flashes '+words[m.flashes[target]]
找到白鹭号|Find Egret
穿过礁门|Cross Reef Gate
跟住白鹭号|Follow Egret
白鹭号正驶向十七栈桥|Egret is bound for Pier 17
等船上的灯亮起来|Wait for the cabin light
船已接管航向。点船回灯，或稍等自动回应。|She’s steering now. Tap her to signal back or wait for the automatic reply.
照住对应的红灯，直到它转绿|Hold on the matching red light until it turns green
点按船舱，把灯光留在船上|Tap the cabin and keep it lit
光束偏了，重新照准船舱|Off target. Aim for the cabin again
按住拖动光束，跟着船走|Drag the beam to follow the ferry
'向'+names[pending.i]+'应灯'|'Echo to '+names[pending.i]
'还差'+words[gap]+'下，随后照回船舱'|gap+' left, then light the cabin'
`

copy['north.js'] = `
听鲸　·　缓流|Whale song · Gentle
守夜　·　平潮|Night watch · Slack
追磷　·　急潮|Blue fire · Swift
外礁|Outer Reef
长堤|Breakwater
窄门|Narrows
 秒|s
应灯 |Echoes␣
已回灯|Signaled back
自动回灯|Auto reply
无误照与打滑|Clean run
误判 |Misses␣
打滑 |Slips␣
提示 |Hints␣
助力|Assist
三星夜航|Three stars
准时靠岸|On time
晚点靠岸|Late
继续|Resume
再航|Replay
出航|Sail
限 |Limit␣
准点时限|Time limit
暂无纪录|No record
回信|Letter
的回信与归航照| · Letter and homecoming photo
在回信里收好照片。再航会更换旧照，最高星级和最佳用时保留。|Save your photo from the letter before replaying. Your best score and time will stay.
只记录同星级下的最快航次。首航的存档与照片单独保留。|Ties go to the faster crossing. The story save and photo stay separate.
北光夜航|Northern Watch
雾岬港　 /　 外海引航|Mistcape Harbor / Pilotage
收到应灯，照回船舱| heard you. Light the cabin
应灯已过，继续跟船|Echo missed. Follow the ferry
应灯　|Echo␣
`

copy['game.js'] = `
此处无法保存进度，请在关闭页面前完成航程。|Saving unavailable. Finish your crossing before closing this page.
　·　已记入海图| · Charted
收完四闪，再翻对照表|Wait for all four flashes before checking the table
回电中，稍候|Sending your reply…
北光夜航|Northern Watch
穿过雾岬　·　接管灯塔|Mistcape · Take the light
一端扣紧了|One line secured
过紧了，松手让拉力回落|Too tight. Release to ease the tension
系左缆|Tie left
系右缆|Tie right
按住收缆|Hold to winch
右缆系好|Right tied
左缆系好|Left tied
缆绳已稳|Lines secure
十七栈桥，放下跳板。|Pier 17, lower the gangway.
已收缆　100%|Hauled in 100%
等待落扣|Securing…
打滑，请松手|Slipping! Release
等待拉力回落|Easing tension
松开卸力|Release now
正在收缆|Hauling in
等白鹭号贴上栈桥，再系住两端的缆绳。|Wait for Egret to come alongside, then tie both lines.
点栈桥两侧的缆桩，或依次按下方的系缆键。|Tap both bollards on the pier or use the two Tie buttons below.
等两端缆圈都落到桩上，就能收缆。可以先按住绞盘。|Hold the winch. It will start once both loops catch.
按住绞盘收紧缆绳。指针逼近红区时松手，等拉力回落后再收。|Hold to haul in. Release near the red zone. Pull again as tension falls.
正在贴岸|Approaching
已收缆　|Hauled in␣
已系缆　|Tied␣
声音 关|Sound off
声音 开|Sound on
打开声音|Enable sound
关闭声音|Mute sound
今日航记|Daily report
继续今航|Resume daily
每日航次|Daily crossing
雾散了，渡船靠了岸。<br>还有一盏灯，在等你回家。|The fog has lifted. The ferry is in.<br>One light still waits for you at home.
大雾封港，灯塔熄灭。<br>还有一艘渡船，没能回来。|Fog seals the harbor. The light is out.<br>One last ferry is still at sea.
回望灯塔|Revisit the light
继续值班|Resume watch
接过夜班|Take the watch
本次进度只保留到关闭页面|Progress lasts until this page closes
白鹭号已于零点十七分靠岸|Egret docked at 00:17
已记录  ·  |Saved ·␣
返回航记|View report
回信与海图|Letter & chart
回到标题|Title screen
零点十七分　／　靠岸|00:17 / Docked
星夜抵港。|Home by starlight
灯亮了。|The light is on.
重航此路|Replay route
再值一夜|Another night
✦　换条水道|✦ Change route
 分 '|m '
 秒'|s'
state.moves+' 次操作'|'Moves '+state.moves
state.hints+' 次提示'|'Hints '+state.hints
航标误判 |Misses␣
 次　·　绞盘打滑 | · Slips␣
 次'|'
翻看回信|Read letter
拆开回信|Open letter
重听|Replay
● 短|● Short
▬ 长|▬ Long
清除|Clear
选水道|Route
发出引航信号|Signal
白鹭号|Egret
外环|Outer
中环|Middle
内环|Inner
回电　|Reply␣
来电　|Call␣
大雾中，白鹭号正等着灯塔。顺时针转动正面的黄铜钥匙，为机芯上弦。|Egret waits in the fog. Turn the brass key clockwise to wind the mechanism.
读值班簿的三条见闻。把对应图记转到红宝石正下方。|Read the three clues in the Logbook. Line up the symbols under the ruby.
转动方格，让电流从左侧流过全部铜轨，点亮右侧两盏灯。|Turn the tiles to connect every track from the left to both lamps on the right.
收船上四闪，翻值班簿查表。用短、长两键回复五闪。|Match four flashes in the Logbook. Reply with five using Short and Long.
按水尺查值班簿。依次点选浮标，等灯光对正后发信号。|Check the tide in the Logbook. Tap each buoy in order. Signal when the beam lines up.
棘轮　|Clicks␣
对正　|Aligned␣
已通电　|Live␣
正在接收…|Receiving…
已回复　|Sent␣
可以回电　0 / |Ready 0 /␣
已校定　|Set␣
机芯已启动|The clockwork is running
咔哒，锁闩退开了|Click. The latch is open
灯室有电了|Lamp power restored
白鹭号确认收到|Egret confirms
航线已确认，接管灯塔|Course set. Take the light
通过礁门|Clear of Reef Gate
缆绳收紧，放下跳板|Lines secure. Lower the gangway
接收结束后再回电|Wait for the call to end
回电不符，请核对值班簿|Wrong reply. Check the Logbook
水道 · |Route ·␣
试航完成|Course set
渡船航行中|Under way
灯塔转动中|Turning…
等光束对正浮标|Wait for the beam to reach the buoy
航标确认，渡船正在前进|Buoy confirmed. Egret is moving
航线不符，请核对浮标图案|Off course. Check the buoy symbols
按住约一秒半，松开一秒半。反复几次就能收紧。|Hold for 1.5 seconds, release for 1.5. Repeat until tight.
靠近后点下方两个系缆键，扣住前后端。|Once alongside, tap both Tie buttons below.
在圆环上沿顺时针拖动。也可以连续点八次钥匙。|Drag clockwise around the ring or tap the key eight times.
点转第 |Tap ring␣
 道圆环，让「| until␣
」来到十二点钟方向。| is at the top.
第 |Row␣
 行、第 |, column␣
 列的铜轨，再点 |. More taps needed —␣
 次。|.
应当回电　|Send␣
长|Long
短|Short
点击从左往右第 |Tap buoy␣
 个浮标「| from the left (
」，等光束到位再发信号。|). Wait for the beam, then signal.
渡船贴岸，扣好两端的缆绳|Alongside. Tie both lines
无法完成装配。请在开启硬件加速的新版浏览器中重试。|Couldn’t start the game. Try a recent browser with hardware acceleration enabled.
拖动时间轴定格，拖动画面取景。J 换机位，K 播放，L 换天光，F 清屏，点画面恢复，方向键微调，空格拍摄。|Drag the timeline to freeze a moment. Drag the view to frame it. J changes camera, K plays, L changes the sky. F hides controls. Tap to restore, arrows to fine-tune, Space to shoot.
拖动取景，滚轮或双指缩放。点倍率归正。出现绿色快门时拍照，错过可重看。|Drag to frame. Scroll or pinch to zoom. Tap the zoom level to reset. Shoot when the shutter turns green. Replay if you miss it.
已通过礁门，白鹭号正驶向栈桥。靠岸后系紧两端缆绳。|Egret is through Reef Gate and heading for the pier. Tie both lines when she comes alongside.
按住船舱跟船走。轮到红灯，找出闪数相符的一盏，照到转绿后，再照回船舱。|Follow the cabin. Find the red light with the right flash count. Hold on it until it turns green, then return to the cabin.
拖动空白处环看，滚轮或双指缩放。按 R 归位。|Drag empty space to look around. Scroll or pinch to zoom. Press R to center.
拖动空白处环看，滚轮或双指缩放。点击「归位」对正机关，翻开值班簿查线索。|Drag empty space to look around. Scroll or pinch to zoom. Tap Center to face the mechanism. Open the Logbook for clues.
出礁门后点船回灯，再拍归航照。靠岸后先系缆，再收绳。|Past Reef Gate, tap the ferry to signal back, then take your photo. Tie both lines before hauling in.
跟住船舱。照亮对应的红灯，转绿后按闪数点应灯，再照回船舱。出礁门后点船回灯。|Follow the cabin. Hold on the matching red light until green. Tap Echo once per flash. Return to the cabin. Past Reef Gate, tap the ferry to signal back.
重新开始会替换本次归航照和海图。|Restarting replaces the photo and chart from this crossing.
重新开始会重置当前航程。|Restarting resets this crossing.
本次进度只保留到关闭页面。| Progress lasts until this page closes.
进度自动保存在此设备。| Progress saves automatically on this device.
显示连接中断。正在重新装配。|Graphics connection lost. Rebuilding…
显示连接中断。进度已记录，恢复后将自动重新装配。|Graphics connection lost. Progress saved. The scene will reload when the connection returns.
接通值班室电源|Powering the watch room
正在检查灯镜与底片|Checking lenses and negatives
正在装配航路仪|Fitting the course plotter
装入星盘与铜轨|Fitting the dial and copper tracks
正在校准灯塔与镜面|Aligning the beam and mirrors
核对十七号航标|Checking beacon 17
`

export default function localize(source, file) {
  const text = copy[file]
  if (!text) return source
  const entries = text.trim().split(/\r?\n/).map(row => row.replaceAll('␣', ' ').split('|'))
  for (const [from, to] of entries.sort((a, b) => b[0].length - a[0].length)) {
    source = source.replaceAll(from, () => to)
  }
  return source.replaceAll('　／　', ' / ').replaceAll('　', ' ')
}
