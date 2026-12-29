export default `
# l3-report-clash | 3 | work | 報告撞喉 | 講清楚邊度撞、撞幾多、你建議點 | Daniel | 結構工程師
D A: You said there's an issue on level three? | 你話三樓有問題？
D B: Yes, the main duct is clashing with a beam near grid C5. | 係，主風喉喺 C5 軸線附近撞咗條樑。
D A: How bad is it? | 有幾嚴重？
D B: It's about eighty millimetres into the beam. | 入咗條樑大約八十毫米。
D A: Can you lower the duct? | 可唔可以降低條風喉？
D B: We can, but then the ceiling has to come down as well. | 可以，但係天花都要跟住降。
Q 降低風喉會有咩後果？ | 天花都要降 | 要加大條樑 | 要改軸線
C be clashing with | 撞咗 | The pipe is clashing with the cable tray. | 條喉撞咗線槽。
C How bad is it? | 有幾嚴重？ | I heard there's a leak. How bad is it? | 聽講漏水，有幾嚴重？
C come down | 降低 | The price has to come down a little. | 個價要降少少。
C as well | 都、埋 | If we move this one, we have to move that one as well. | 郁呢個就要郁埋嗰個。
R Hi, you wanted to talk about level three? | 講咩撞咩、喺邊度 | clash*/hit*/conflict*/problem/issue => What's the issue? ;; duct/pipe/beam/tray => Which parts are we talking about? ;; near/grid/at/level/corridor/room/next to => Where exactly? | Yes, the main duct is clashing with a beam near grid C5.
R How bad is it? | 講撞入幾多 mm | #/millimet*/mm/centimet* => I need a number. | It's about eighty millimetres into the beam.
R Hmm. I can't move the beam. What do you suggest? | 提一個做法（降低、繞過、改細） | lower/go under/move/around/smaller/split/flat*/change/drop/below => What can you change on your side? | We could lower the duct and go under the beam.
R Would that cause any other problems? | 講後果：天花要跟住降 | ceiling/height/headroom => What about the ceiling? ;; lower/come down/down/drop/less/tight/low => What would happen to it? | Yes, the ceiling has to come down as well, by about a hundred.
T The architect won't accept a lower ceiling. Any other option? | 提第二個方法：將風喉改扁啲，或者繞路 | flat*/wider/split/two/around/another/route/move/smaller/thin* => Something else on your side? | We could make the duct flatter and wider, so it fits under the beam.

# l3-weekly-progress | 3 | work | 每週進度會 | 講做完咩、卡喺邊、下步點 | Karen | 項目經理
D A: Let's go around the table. How are you getting on? | 逐個講啦，你嗰邊進度點？
D B: We've finished levels one to five. | 一至五樓做完咗。
D A: Great. Are you on track for Friday? | 好，星期五交到嗎？
D B: Almost. We're still waiting for the plumbing drawings. | 差少少，我哋仲等緊水喉圖。
D A: Who's looking after that? | 邊個跟開？
D B: Peter's team. I'll chase them this afternoon. | Peter 嗰隊，我今個下晝追佢哋。
Q 佢哋等緊咩？ | 水喉圖 | 五樓嘅 model | Peter 批准
C How are you getting on? | 進度點、做成點？ | How are you getting on with the new software? | 新軟件用成點？
C on track | 跟到進度 | We're on track to finish by June. | 我哋跟到進度，六月做得完。
C I'm still waiting for ... | 我仲等緊…… | I'm still waiting for their reply. | 我仲等緊佢哋覆。
C I'll chase them. | 我會追佢哋 | They haven't paid yet. I'll chase them tomorrow. | 佢哋未畀錢，我聽日追。
R OK, your turn. How are you getting on? | 講做完咗啲咩 | finish*/done/complete*/completed => What have you finished so far? ;; level*/model/drawing*/floor*/part*/# => Which part exactly? | We've finished the model for levels one to five.
R Good. Are you on track for Friday? | 差少少，講卡喺邊 | almost/not/yes/nearly/think => So yes or no? ;; waiting/need/missing/havent/problem/delay* => Is anything slowing you down? | Almost, but we're still waiting for the plumbing drawings.
R Who's looking after that? | 講邊個跟，你會點做 | team/peter/he/she/they/consultant/contractor => Do we know who? ;; chase/call/email/ask/follow up/contact/remind => And what are you going to do about it? | Peter's team. I'll chase them this afternoon.
R What's next for you, then? | 講下個禮拜做咩 | next/then/start/will/going to/monday/after => What about next week? | Next week we're going to start on level six.
T If the drawings don't arrive by tomorrow, what's your plan? | 講後備計劃 | start/other/first/meanwhile/work on/use/skip/another/level* => We can't just wait, can we? | We'll work on the other floors first and come back to it later.

# l3-doctor | 3 | daily | 睇醫生 | 講病徵、幾耐、有冇敏感 | Dr Hall | 醫生
D A: So, what brings you in today? | 今日咩事嚟睇？
D B: I've had a sore throat for three days. | 我喉嚨痛咗三日。
D A: Any fever? | 有冇發燒？
D B: A little last night. I also feel tired all the time. | 琴晚有少少，成日都好攰。
D A: Are you allergic to anything? | 有冇對咩敏感？
D B: Not that I know of. | 據我所知冇。
Q 佢唔舒服咗幾耐？ | 三日 | 一晚 | 一個禮拜
C What brings you in today? | 今日咩事嚟？ | Good morning. What brings you in today? | 早晨，今日咩事嚟？
C I've had ... for ... | 我……咗（幾耐） | I've had this cough for two weeks. | 我咳咗兩個禮拜。
C all the time | 成日 | My phone rings all the time. | 我個電話成日響。
C Not that I know of. | 據我所知冇 | Is he married? Not that I know of. | 佢結咗婚？據我所知冇。
R Come in, have a seat. What brings you in today? | 講邊度唔舒服、幾耐 | sore/pain/hurt*/headache/cough*/fever/back/throat/stomach/ache/dizzy/sick => Where does it hurt? ;; for/since/days/week*/yesterday/# => How long have you had it? | I've had a pain in my lower back for a week.
R I see. When does it get worse? | 講咩時候嚴重啲 | when/after/sit*/night/morning/walk*/bend*/eat*/lift*/swallow*/work* => For example, when you sit or walk? | It gets worse when I sit for a long time.
R Are you taking any medicine? Any allergies? | 講有冇食藥、有冇敏感 | medicine/taking/pill*/nothing/painkiller*/no => Any medicine at the moment? ;; allerg*/not that i know/know of => And allergies? | I took a painkiller last night. No allergies that I know of.
R OK. Take this twice a day after meals. Any questions? | 問要食幾多日、可唔可以返工 | how long/how many/days/when => For how long, you mean? ;; work/exercise/drink/drive/sport*/gym => Anything about your daily life? | How many days should I take it? And can I go to work?
T It could be from your chair at work. What's it like? | 形容你張櫈同坐幾耐 | chair/hard/soft/old/low/high/comfortable => Is it a good chair? ;; hour*/#/all day/long => How long do you sit each day? | It's quite old and too low. I sit there for about nine hours a day.

# l3-recommend | 3 | social | 推介一套劇 | 講咩類型、點解正、唔劇透 | Sophie | 外國同事
D A: I need something new to watch. Any ideas? | 我想搵啲新嘢睇，有冇推介？
D B: Have you seen the one about the chess player? | 你有冇睇過講捉棋嗰套？
D A: No. What's it about? | 冇，講咩㗎？
D B: It's about a girl who's really good at chess but has a hard life. | 講一個好識捉棋但係好坎坷嘅女仔。
D A: Is it worth watching? | 值唔值得睇？
D B: Definitely. I couldn't stop watching. It's only seven episodes. | 一定值得，我停唔到手，得七集咋。
Q 點解話佢值得睇？ | 睇到停唔到手，又得七集 | 因為佢識捉棋 | 因為結局好開心
C What's it about? | 講咩㗎？ | I saw the title, but what's it about? | 我見到個名，但係講咩㗎？
C It's about someone who ... | 講一個……嘅人 | It's about a man who loses his memory. | 講一個失憶嘅男人。
C worth + 動詞ing | 值得…… | The museum is worth visiting. | 間博物館值得去。
C I couldn't stop + 動詞ing | 我忍唔住一直…… | It was so funny, I couldn't stop laughing. | 太好笑，我笑到停唔到。
R I'm so bored at night. Seen anything good lately? | 推介一套劇／戲／書 | seen/watch*/read/try/there/it/called/film/show/series/movie/book => A film? A series? | Have you seen the series about the chess player?
R No, I haven't. What's it about? | 用一兩句講個故事 | about/story/who/man/woman/girl/boy/people/family => What's the story? | It's about a girl who's really good at chess but has a hard life.
R Interesting. Why do you like it? | 講兩個原因 | because/love/like/really/good/funny/acting/story/couldnt/interesting/exciting => What's so good about it? ;; also/and/another/plus => Is that the only reason? | The acting is great, and the story is really exciting. I couldn't stop watching.
R Is it long? I don't have much time. | 講有幾長，值唔值得 | episode*/hour*/#/season*/short/long/minute* => How many episodes? ;; worth/finish/should/definitely/weekend => So should I start it? | It's only seven episodes. It's definitely worth watching.
T Hmm, I usually hate slow stories. Would I still like it? | 誠實咁答，畀個建議 | slow/fast/first/try/maybe/think/if/might/honest* => Be honest with me! | The first episode is a bit slow, but try two. If you don't like it, stop.

# l3-room-problem | 3 | travel | 酒店房有問題 | 投訴得嚟有禮貌，要到解決方法 | Nina | 酒店前台
D A: Front desk, how can I help? | 前台，有咩幫到你？
D B: Hi, I'm in room 806. The air conditioning isn't working. | 你好，我住 806，冷氣壞咗。
D A: I'm sorry about that. Have you tried turning it off and on? | 唔好意思，試過熄咗再開未？
D B: Yes, twice. It's still blowing warm air. | 試咗兩次，都係吹熱風。
D A: I'll send someone up in ten minutes. | 我十分鐘內派人上嚟。
D B: Thank you. If it can't be fixed, could I change rooms? | 多謝。如果整唔好，可唔可以轉房？
Q 如果整唔好，佢想點？ | 轉房 | 退錢 | 換酒店
C It isn't working. | 壞咗、用唔到 | The lift isn't working today. | 部𨋢今日壞咗。
C Have you tried + 動詞ing? | 有冇試過……？ | Have you tried restarting it? | 有冇試過重新開機？
C It's still + 動詞ing | 仲係…… | It's still raining outside. | 出面仲落緊雨。
C If it can't be fixed, ... | 如果整唔好…… | If it can't be fixed, I'll buy a new one. | 整唔好我就買過個新嘅。
R Front desk, how can I help you? | 講房號同咩壞咗 | room/# => Which room are you in? ;; working/broken/problem/hot/cold/leak*/noisy/smell*/isnt/doesnt => What's the problem? | Hi, I'm in room 806. The air conditioning isn't working.
R I'm sorry about that. Have you tried turning it off and on? | 話試過，仲係點 | tried/yes/twice/already => Could you try it now? ;; still/but/same/warm/not => And what happened? | Yes, I've tried twice. It's still blowing warm air.
R OK, I'll send someone up. | 問幾耐到，你之後要出去 | how long/when/what time/minutes/soon => It might take a while. ;; go out/leave/dinner/meeting/leaving/sleep/going => Will you be in the room? | How long will it take? I'm going out for dinner at seven.
R About fifteen minutes. | 問如果整唔好可唔可以轉房 | if => What if it takes longer? Any concerns? ;; change/another/different/move/new room => What would you like us to do then? | If it can't be fixed, could I move to another room?
T We only have a smaller room available tonight. | 接受，但係要求少少補償 | ok/fine/accept/take/alright/smaller => Would that be all right? ;; discount/refund/cheaper/breakfast/free/difference/upgrade => Is there anything else we can do? | That's fine, but could you give me a discount or free breakfast?
`;
