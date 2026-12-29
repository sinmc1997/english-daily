export default `
# l2-running-late | 2 | work | 遲到要交代 | 講原因、講幾時到、請人先開始 | Amy | 項目經理
D A: Hi, we're about to start. Where are you? | 我哋準備開始喇，你喺邊？
D B: I'm so sorry, I'm running late. The train stopped. | 真係唔好意思，我遲咗。架車停咗。
D A: OK. How long will you be? | 好，仲要幾耐？
D B: I'll be there in about fifteen minutes. | 大約十五分鐘到。
D A: Should we wait for you? | 使唔使等你？
D B: No, please start without me. I'll catch up. | 唔使，你哋開始先，我會追返。
Q 佢想大家點做？ | 唔使等佢，開始先 | 等佢十五分鐘 | 改第二日開會
C I'm running late. | 我會遲到 | Sorry, I'm running late. The traffic is terrible. | 唔好意思，我會遲，塞車好嚴重。
C in about + 時間 | 大約……之後 | I'll call you back in about ten minutes. | 我大約十分鐘後覆你電話。
C Please start without me. | 你哋開始先，唔使等我 | I might be late, so please start without me. | 我可能遲，你哋開始先。
C catch up | 追返進度 | I missed the meeting. Can you help me catch up? | 我冇開到會，可唔可以同我講返？
R Hi, everyone's here. Where are you? | 道歉，話會遲到 | sorry/apolog* => Hello? Is everything OK? ;; late/delay* => Are you on your way? | I'm so sorry, Amy. I'm running late.
R Oh no. What happened? | 講原因（塞車、架車壞……） | traffic/train/bus/mtr/accident/alarm/rain/stopped/stuck/broke*/taxi => Did something happen? | There's a problem with the train. It stopped for ten minutes.
R I see. How long will you be? | 講大約幾耐到 | minute*/#/hour/soon => Can you give me a time? | I'll be there in about fifteen minutes.
R Do you want us to wait? | 請佢哋開始先，你會追返 | start/without/no/go ahead/begin => Should we start now? ;; catch up/read/notes/later => But you'll miss the first part. | No, please start without me. I'll catch up later.
T Actually, you're presenting first. What should we do? | 提議調轉次序，你第二個講 | second/later/after/change/switch/first/swap/last => So who goes first? | Could Ben go first? I can present after him.

# l2-latest-drawing | 2 | work | 攞最新圖則 | 問清楚版本，約定幾時收到 | Daniel | 則樓同事
D A: Hello, Daniel speaking. | 你好，我係 Daniel。
D B: Hi Daniel, I'm calling about the ceiling plan. | Daniel 你好，我打嚟係想講張天花圖。
D A: Sure, what do you need? | 好，你要啲咩？
D B: I have revision C. Is that the latest one? | 我手上係 C 版，係咪最新？
D A: No, there's a newer one. Revision D came out yesterday. | 唔係，有新版，D 版琴日出咗。
D B: Could you send it to me today? | 可唔可以今日傳俾我？
Q 最新係邊一版？ | D 版 | C 版 | B 版
C I'm calling about ... | 我打嚟係想講…… | I'm calling about the job you posted. | 我打嚟係想問你哋請人嗰份工。
C Is that the latest one? | 係咪最新嗰個？ | This file is from May. Is that the latest one? | 呢個檔係五月嘅，係咪最新？
C Could you send it to me ...? | 可唔可以傳俾我？ | Could you send it to me by email? | 可唔可以電郵俾我？
C came out | 出咗、發佈咗 | The new version came out last week. | 新版上個禮拜出咗。
R Hello, Daniel speaking. How can I help? | 講你係邊個，打嚟係講張圖 | im/i am/this is/{name} => Sorry, who's calling? ;; drawing*/plan*/layout => What is it about? | Hi Daniel, this is {name}. I'm calling about the ceiling plan.
R OK. Which version do you have? | 話你手上係 C 版，問係咪最新 | revision/version/c/see => Is it revision B or C? ;; latest/newest/new => Do you want to check anything? | I have revision C. Is that the latest one?
R No, revision D came out yesterday. | 請佢傳俾你 | send/email/share => Do you need a copy? | Oh, I see. Could you send it to me, please?
R Sure. When do you need it? | 講幾時要，再講多謝 | today/tomorrow/this/by/before/asap/soon/now/morning/afternoon => Today or tomorrow? ;; thank*/thanks => No problem at all. | By four o'clock today, if possible. Thanks a lot.
T I can send a PDF now, but the CAD file won't be ready until Friday. | 接受 PDF 先，CAD 之後要 | pdf/fine/ok/good => Is the PDF useful to you? ;; cad/friday/later/then => And the CAD file? | The PDF is fine for now. Please send the CAD file on Friday.

# l2-return-item | 2 | daily | 退貨換貨 | 講清楚咩壞咗，要退錢定換 | Chris | 店員
D A: Hi, how can I help? | 你好，有咩幫到你？
D B: I bought these headphones last week, but they don't work. | 我上個禮拜買咗呢個耳機，但係用唔到。
D A: What's wrong with them? | 有咩問題？
D B: There's no sound on the left side. | 左邊冇聲。
D A: I see. Do you have the receipt? | 明白，有冇單？
D B: Yes, here it is. I'd like a refund, please. | 有，呢度。我想退錢。
Q 個耳機有咩問題？ | 左邊冇聲 | 開唔到機 | 右邊太細聲
C It doesn't work. | 用唔到、壞咗 | I tried the printer again, but it doesn't work. | 我再試過部打印機，都係用唔到。
C What's wrong with ...? | ……有咩問題？ | What's wrong with your phone? | 你部電話有咩問題？
C I'd like a refund. | 我想退錢 | I don't want another one. I'd like a refund. | 我唔想換，我想退錢。
C Here it is. | 喺度 | Your key? Here it is. | 你條鎖匙？喺度。
R Hi there, what can I do for you? | 講你幾時買咗咩，而家用唔到 | bought/buy/got => Did you buy it here? ;; doesnt work/not work*/broken/problem/wrong/isnt work* => Is there a problem with it? | Hi, I bought this charger last week, but it doesn't work.
R Oh, I'm sorry. What's wrong with it exactly? | 講具體壞咗啲咩 | no/not/doesnt/wont/cant/stop*/slow/broken/hot => What happens when you use it? | It gets very hot, and it doesn't charge my phone.
R I see. Do you have the receipt? | 話有，畀佢 | here/yes/have/phone/email/no => A photo of it is fine too. | Yes, here it is.
R Thanks. Would you like a new one or a refund? | 揀一樣，講埋點解 | refund/new/another/exchange/money => Which one would you like? ;; because/so/need/want/dont/already => Sure. Any reason? | I'd like a refund, please, because I already bought another one.
T I'm afraid we only give refunds within seven days, and it's day nine. | 有禮貌咁問有冇其他辦法 | can/could/is there/exchange/new/manager/other/instead => So, I'm not sure what I can do. | I understand. Could I exchange it for a new one instead?

# l2-invite | 2 | social | 約人食飯 | 約時間、改期、定地點 | James | 外國朋友
D A: Do you want to grab dinner this week? | 今個禮拜想唔想一齊食飯？
D B: Sounds good. When are you free? | 好呀，你幾時得閒？
D A: How about Thursday? | 星期四好唔好？
D B: I can't make it on Thursday. Does Friday work for you? | 星期四我嚟唔到，星期五你得唔得？
D A: Friday's perfect. Where shall we go? | 星期五啱晒，去邊好？
D B: Let's try the new Thai place near my office. | 試下我公司附近嗰間新泰國菜。
Q 佢哋最後約咗幾時？ | 星期五 | 星期四 | 下個禮拜
C grab dinner | 求其食餐飯（好口語） | Let's grab dinner after work. | 收工一齊食飯啦。
C I can't make it. | 我嚟唔到 | I'm sorry, I can't make it tonight. | 對唔住，今晚我嚟唔到。
C Does ... work for you? | ……你得唔得？ | Does two o'clock work for you? | 兩點你得唔得？
C How about ...? | ……好唔好？ | How about a coffee first? | 飲杯咖啡先好唔好？
R Hey! We should grab dinner this week. | 話好，問佢幾時得閒 | sure/good/great/yes/love/sounds/nice => Do you want to? ;; when/free/what day/which day => Just tell me when. | Sounds good! When are you free?
R How about Thursday night? | 話星期四唔得，提議另一日 | cant/sorry/busy/not free/another/work* => So Thursday is OK? ;; monday/tuesday/wednesday/friday/saturday/sunday/weekend/tomorrow => What day is better for you? | Sorry, I can't make it on Thursday. Does Friday work for you?
R Yeah, that works. Where do you want to go? | 提議一個地方，講點解 | lets/how about/try/go/restaurant/place => Any ideas? ;; because/near/good/cheap/nice/new/close => Why that one? | Let's try the Thai place near my office. The food is really good.
R Perfect. What time? | 講時間同喺邊度等 | #/seven/six/half => Seven? Eight? ;; meet/see you/station/there/outside/exit => And where do we meet? | Seven o'clock. Let's meet outside the station.
T Is it OK if I bring a friend? | 話冇問題，問佢朋友食唔食辣 | sure/yes/of course/no problem/ok/course => Is that OK? ;; spicy/eat/food/like => He loves food, by the way. | Of course. Does your friend like spicy food?

# l2-lost-bag | 2 | travel | 行李唔見咗 | 形容行李，留低聯絡 | Officer Reed | 機場行李櫃枱
D A: What seems to be the problem? | 有咩問題？
D B: My suitcase didn't arrive. I waited for an hour. | 我個行李箱冇到，我等咗一個鐘。
D A: What does it look like? | 個樣係點？
D B: It's a medium black one with a red strap. | 中型、黑色，有條紅色帶。
D A: Where are you staying? | 你住喺邊？
D B: At the Park Hotel. Can you deliver it there? | Park Hotel，可唔可以送過去？
Q 佢個喼係點樣？ | 黑色、有紅色帶 | 紅色、有黑色帶 | 黑色、好大個
C What does it look like? | 個樣係點？ | I can't find the building. What does it look like? | 我搵唔到嗰棟樓，個樣係點？
C It didn't arrive. | 冇到 | I ordered it on Monday, but it didn't arrive. | 我星期一訂，但係冇到。
C Where are you staying? | 你住邊（旅行）？ | Where are you staying in London? | 你喺倫敦住邊度？
C deliver it to | 送去…… | Please deliver it to my office. | 請送去我公司。
R Next, please. What seems to be the problem? | 話行李冇到，你等咗幾耐 | suitcase/bag/luggage/baggage => Is it about your bag? ;; didnt/not/lost/missing/cant find => Did it arrive? | My suitcase didn't arrive. I've waited for an hour.
R I'm sorry to hear that. What does it look like? | 講大細、顏色、特徵 | black/blue/red/grey/gray/silver/green/white/brown/yellow => What colour is it? ;; big/small/medium/large/size/inch* => And how big is it? | It's a medium black suitcase with a red strap.
R OK. Which flight were you on? | 講邊度飛嚟、幾點到 | from/flight/cx/hong kong => Where did you fly from? | I flew from Hong Kong. We landed at six o'clock.
R Where are you staying? We can deliver it. | 講酒店名，問幾時送到 | hotel/staying/street/house/friend* => What's the address? ;; when/how long/what time/today/tomorrow => Any other questions? | I'm staying at the Park Hotel. When will it arrive?
T It may take two days. Is there anything important inside? | 話有藥／重要嘢，問可唔可以快啲 | medicine/clothes/laptop/yes/suit/computer => Like medicine or a computer? ;; faster/soon*/urgent/earlier/quick*/tomorrow/need => OK, I'll make a note. | Yes, my medicine is inside. I need it soon. Could you send it tomorrow?
`;
