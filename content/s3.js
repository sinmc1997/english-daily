export default `
# s3-low-pipe | 3 | read | work | 條喉點解低咗？ | 交樓前三個禮拜，經理撞到個頭
W handover | 交樓、移交
W plant room | 機房
W helmet | 安全帽
W control panel | 控制箱
W halfway | 一半
W steel beam | 鋼樑
W shared album | 共用相簿
P
S Three weeks before the handover, our project was on track. | 交樓前三個禮拜，我哋個項目跟到進度。
S The model was finished, the ceilings were closed, and everyone was in a good mood. | 模型做完，天花封好，個個心情都好好。
S Then Karen, our project manager, walked into the plant room on level five and hit her head on a pipe. | 跟住我哋嘅項目經理 Karen 行入五樓機房，個頭撞到條喉。
P
S She was fine, because she was wearing a helmet, but the pipe was a real problem. | 佢冇事，因為戴咗安全帽，但條喉就真係有問題。
S In the model, it was 2.3 metres above the floor. | 喺模型入面，條喉離地 2.3 米。
S On site, it was only 1.9. | 喺現場，得 1.9 米。
S "How bad is it?" she asked me on the phone. | 佢喺電話問我：「有幾嚴重？」
S "It's clashing with the control panel as well," I said. "The panel door only opens halfway." | 我話：「條喉仲撞埋個控制箱，箱門只可以開到一半。」
P
S At first, the plumber and I blamed each other. | 一開始，我同水喉師傅互相怪對方。
S He said that he had no space, and I said that the model was correct. | 佢話唔夠位，我話個模型冇錯。
S In fact, we were both right. | 其實我哋兩個都啱。
S A steel beam was added at the last minute, so he had to run the pipe under it. | 最後關頭加咗條鋼樑，所以佢要將條喉行喺樑底。
S Nobody told the design team. | 冇人通知設計團隊。
P
S We had two options. | 我哋有兩個選擇。
S Moving the pipe would take four days, but moving the panel would take only one, and it was cheaper as well. | 郁條喉要四日，但係郁個控制箱只要一日，仲平啲。
S However, we needed the electrical engineer to agree, and he was on holiday. | 不過要電機工程師同意先得，而佢放緊假。
S On Thursday, I was still waiting for his reply. | 到星期四，我仲等緊佢覆。
S I stopped sending emails and called his office, and his colleague checked the drawings and said yes within an hour. | 我冇再傳電郵，直接打去佢公司，佢同事睇完圖，一個鐘內就話得。
P
S We finished on time, but the most useful change was a small one. | 我哋準時完成，但最有用嘅改變其實好細。
S We started a shared album for the whole site. | 我哋為成個地盤開咗個共用相簿。
S If anyone moves something, even by fifty millimetres, they add a photo before they go home. | 有人郁過任何嘢，就算只係五十毫米，都要放張相先收工。
S It isn't clever technology, but it was worth doing. | 呢個唔係咩高科技，但係值得做。
S Karen hasn't hit her head since. | 之後 Karen 再冇撞過個頭。
Q 條喉喺現場同模型差幾多？ | 低咗 0.4 米 | 低咗 1.9 米 | 高咗 0.4 米 => it was only 1.9
Q 點解話水喉師傅同「我」都啱？ | 臨時加咗鋼樑，但冇人通知設計團隊 | 兩個人睇緊唔同樓層嘅圖 | 個模型同條喉其實冇分別 => A steel beam was added
Q 最後佢哋點樣等到批准？ | 直接打去工程師公司，由佢同事批 | 等工程師放完假返嚟 | 再傳多幾封電郵 => called his office
Q 而家有人喺地盤郁過嘢，要做咩？ | 收工前放張相入共用相簿 | 即日打俾 Karen | 自己改個模型 => they add a photo
K l3-weekly-progress:1 | on track
K l3-report-clash:0 | clashing with
K l3-report-clash:1 | How bad is it?
K l3-report-clash:3 | as well
K l3-weekly-progress:2 | I was still waiting for
K l3-recommend:2 | worth doing

# s3-morning-briefing | 3 | listen | work | 星期一開工簡報 | 𨋢壞咗、大風要嚟，今日點安排
V A | Helen | 地盤經理 | f
V B | Sam | 新嚟嘅管工 | m
W goods lift | 載貨𨋢
W crane | 吊機
W scaffolding | 棚架
W tin | 罐
W client | 客戶
P
S A: Morning, everyone. Let's keep this short, because I want the roof work finished before the rain comes. | 各位早晨。講快啲，因為我想落雨之前做完天面嘅嘢。
S A: First, the good news. Levels one to six are done, so we're on track for the end of the month. | 先講好消息。一至六樓做完，所以月尾完成冇問題。
S A: The bad news is that the goods lift isn't working again. It stopped twice on Saturday. | 壞消息係部載貨𨋢又壞咗，星期六停咗兩次。
S B: Have you tried calling the lift company? | 你有冇試過打俾升降機公司？
S A: Yes, last night. Someone's coming at eleven. If it can't be fixed today, we'll bring in a small crane tomorrow. | 有，琴晚打咗，十一點有人嚟。如果今日整唔好，聽日我哋會搵部細吊機嚟。
S B: So what should we do this morning? | 咁今朝我哋應該點做？
S A: Don't carry anything heavy up the stairs. Just use the materials that are already on your floor. | 唔好行樓梯搬重嘢，用住你嗰層已經有嘅材料先。
Q 今朝工人應該點做？ | 用住自己嗰層已有嘅材料 | 行樓梯搬材料上去 | 等部𨋢整好先開工 => already on your floor
Q 如果部𨋢今日整唔好會點？ | 聽日搵部細吊機嚟 | 月尾先再整 | 換另一間升降機公司 => bring in a small crane
P
S A: Next, the weather. The wind will get stronger after two, so the scaffolding on the north side closes at one. | 跟住講天氣。兩點後風會大咗，所以北面棚架一點就閂。
S B: Does that mean we can't paint the outside wall today? | 即係今日唔可以油外牆？
S A: You can paint until half past twelve. Then bring everything down, and the empty tins as well. | 可以油到十二點半，之後將所有嘢拎落嚟，空罐都要。
S B: What about the east side? | 東面呢？
S A: The east side stays open, but talk to me before you go up. | 東面照開，但上去之前同我講聲。
Q 北面棚架幾點閂？ | 一點 | 兩點 | 十二點半 => closes at one
Q 想上東面棚架要點？ | 上之前同 Helen 講聲 | 等到兩點後 | 今日唔可以上 => talk to me before
P
S A: Last thing. On Friday, somebody left a door open on level four, and a visitor walked across a wet floor. | 最後一樣。星期五有人喺四樓冇閂門，有個訪客行咗過未乾嘅地面。
S A: He didn't fall, but his shoes were ruined, and I had to explain it to the client. | 佢冇跌親，但對鞋冇咗，我仲要同客戶解釋。
S B: Sorry, I think that was my team. We put up a sign, but it fell over. | 對唔住，我諗係我隊人。我哋有放牌，但係跌咗。
S A: Thanks for telling me, Sam. When something goes wrong, tell me early, and then we can fix it. | 多謝你話我知，Sam。出咗事就早啲話我知，咁我哋先可以補救。
S B: I'll get two bigger signs today, and I'll lock the door as well. | 我今日會攞兩個大啲嘅牌，仲會鎖埋道門。
S A: Perfect. If there are no more questions, drink plenty of water, and let's get started. | 好。冇其他問題嘅話，記得飲多啲水，開工啦。
Q 四樓出咗咩事？ | 有訪客行過未乾嘅地面，對鞋冇咗 | 有訪客跌親 | 有人偷咗個牌 => his shoes were ruined
Q Helen 點解多謝 Sam？ | 佢主動講返係自己隊人 | 佢買咗新牌返嚟 | 佢同客戶解釋咗 => Thanks for telling me
K l3-weekly-progress:1 | on track
K l3-room-problem:0 | isn't working
K l3-room-problem:1 | Have you tried calling
K l3-room-problem:3 | If it can't be fixed
K l3-report-clash:3 | as well
`;
