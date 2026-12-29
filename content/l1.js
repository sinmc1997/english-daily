// 格式睇 README.md「加新情境」。{name} {job} 會換成用戶資料。
export default `
# l1-first-day | 1 | work | 第一日返工 | 介紹自己，講清楚自己做咩 | Emma | 新同事
D A: Hi, are you new here? | 你好，你係新嚟㗎？
D B: Yes, it's my first day. I'm Kit. | 係呀，今日第一日。我叫 Kit。
D A: Nice to meet you, Kit. What do you do? | 幸會，Kit。你做邊方面？
D B: I'm a designer. I work with the site team. | 我做設計，同地盤團隊一齊做。
D A: Great. If you need any help, just ask me. | 好呀，要幫手就問我。
D B: Thanks a lot. See you around. | 多謝晒，遲啲見。
Q Kit 幾時開始返工？ | 今日 | 上個禮拜 | 下個月
C It's my first day. | 今日係我第一日。 | Sorry, it's my first day. I don't know many people yet. | 唔好意思，今日我第一日，未識得好多人。
C I work with ... | 我同……一齊做 | I work with the design team. | 我同設計團隊一齊做。
C just ask me | 問我就得 | If you can't find it, just ask me. | 搵唔到就問我啦。
C See you around. | 遲啲見（唔係約實） | I have to go now. See you around. | 我要走先，遲啲見。
R Hi, I don't think we've met. I'm Emma. | 打招呼，講你叫咩名 | im/i am/my name/{name} => Sorry, what's your name? | Hi Emma, nice to meet you. I'm {name}.
R Nice to meet you. So, what do you do here? | 講你做咩職位 | {job}/work*/designer/engineer/modeller/modeler => And what's your job here? | I'm a {job}. I work with the design team.
R Oh, nice. Is this your first week? | 話今日係第一日 | first day/today => When did you start? | Yes, actually it's my first day.
R Well, if you need any help, just ask me. | 多謝佢，話遲啲見 | thank*/thanks => Is that OK? ;; see you/later/around/bye => OK, I'll let you go. | Thanks a lot. See you around.
T By the way, are you coming to lunch with us at one? | 話好，問喺邊度等 | yes/sure/great/love/ok => So, are you coming? ;; where/meet => We'll wait for you. Any question? | Sure, I'd love to. Where should we meet?

# l1-say-again | 1 | work | 聽唔明，請人再講 | 聽唔清楚嗰陣唔好扮明，問返清楚 | Mark | 顧問公司工程師
D A: Can you send me the file by three thirty? | 三點半前可唔可以傳個檔俾我？
D B: Sorry, could you say that again, please? | 唔好意思，可唔可以再講一次？
D A: Sure. Please send me the file by three thirty. | 可以，請你三點半前傳個檔俾我。
D B: Three thirteen or three thirty? | 三點十三定三點三十？
D A: Three thirty. Half past three. | 三點三十，三點半。
D B: Got it. I'll send it before then. | 明白，我嗰個時間之前傳。
Q 幾點之前要交個檔？ | 三點半 | 三點十三分 | 三點正
C Could you say that again, please? | 可唔可以再講一次？ | Sorry, could you say that again, please? The line is bad. | 唔好意思，可唔可以再講一次？條線唔清。
C a bit slower | 慢少少 | Could you speak a bit slower, please? | 可唔可以講慢少少？
C Do you mean ...? | 你意思係……？ | Do you mean this Friday or next Friday? | 你係講今個星期五定下個星期五？
C Got it. | 明白 | Got it. I'll do it now. | 明白，我而家做。
R Hey, can you send me the thing we talked about by three thirty? | 聽唔清楚，請佢再講一次 | again/repeat/pardon/sorry => Did you hear me? | Sorry, could you say that again, please?
R Sure. I need the drawing file. The one for level three. | 確認：係咪三樓嗰個圖？ | mean/level/third/3 => Do you know which one? | Do you mean the drawing for level three?
R Yes, that's right. I need it by three thirty. | 確認時間 | three thirty/330/3:30/half past => What time did I say? | Three thirty this afternoon. Is that right?
R Correct. Can you do that? | 話明白，會準時傳 | got it/ok/yes/sure => So, is that a yes? ;; send/email => What will you do, then? | Got it. I'll send it before three thirty.
T Oh, one more thing. Copy Janet, J-A-N-E-T, in the email. | 請佢講慢少少，再串一次 | slow*/spell/again => Did you get the name? | Sorry, could you spell that again, a bit slower?

# l1-coffee | 1 | daily | 買咖啡 | 落單、改單、畀錢 | Leo | 咖啡店員
D A: Hi, what can I get for you? | 你好，想要啲咩？
D B: Can I have a flat white, please? | 我想要杯 flat white。
D A: Sure. Hot or iced? | 好，熱定凍？
D B: Hot, please. And no sugar. | 熱，唔要糖。
D A: For here or to go? | 喺度飲定拎走？
D B: To go, please. How much is it? | 拎走。幾多錢？
Q 佢杯咖啡係點？ | 熱、走糖、拎走 | 凍、走糖、拎走 | 熱、加糖、堂食
C Can I have ..., please? | 我想要…… | Can I have a glass of water, please? | 可唔可以畀杯水我？
C For here or to go? | 堂食定拎走？ | Is that for here or to go? | 你係堂食定拎走？
C That's all, thanks. | 就咁多，唔該 | A coffee and a sandwich. That's all, thanks. | 一杯咖啡、一份三文治，就咁多，唔該。
C How much is it? | 幾多錢？ | It looks nice. How much is it? | 幾靚喎，幾多錢？
R Morning! What can I get for you? | 叫一杯咖啡 | can i/could i/have/like/coffee/latte/tea/flat white => Sorry, what would you like? | Hi, can I have a latte, please?
R Sure. Hot or iced? Any sugar? | 揀熱定凍，同埋要唔要糖 | hot/iced/cold/ice => Hot or iced? ;; sugar/sweet => And sugar? | Hot, please. No sugar.
R OK. Anything else? | 話就咁多 | all/no/nothing => Would you like a cake as well? | No, that's all, thanks.
R For here or to go? | 拎走，再問幾多錢 | to go/take away/takeaway/here => Are you drinking it here? ;; how much => OK, one moment. | To go, please. How much is it?
T I'm so sorry, we've just run out of milk. | 改叫第二樣飲品 | instead/then/have/black/tea => What would you like instead? | No problem. Can I have a black coffee instead?

# l1-weekend | 1 | social | 星期一傾週末 | 講自己週末做咗咩，再問返對方 | Sophie | 外國同事
D A: Hey, how was your weekend? | 喂，週末過成點？
D B: It was good, thanks. I went hiking. | 幾好，多謝。我去咗行山。
D A: Nice! Where did you go? | 正喎！去咗邊？
D B: Lion Rock. The view was great. How about you? | 獅子山，風景好靚。你呢？
D A: I just stayed home and watched films. | 我淨係留喺屋企睇戲。
D B: That sounds relaxing. | 聽落好舒服喎。
Q 佢哋週末做咗咩？ | 一個去行山，一個留喺屋企睇戲 | 兩個一齊去行山 | 兩個都留喺屋企
C How was your weekend? | 週末過成點？ | Hi Tom, how was your weekend? | Tom，週末過成點？
C I just stayed home. | 我淨係留喺屋企 | It rained, so I just stayed home. | 落雨，所以我淨係留喺屋企。
C How about you? | 你呢？ | I'm fine. How about you? | 我幾好，你呢？
C That sounds + 形容詞 | 聽落好…… | That sounds fun! | 聽落好好玩喎！
R Morning! How was your weekend? | 話過得點，做咗一樣嘢 | good/great/fine/ok/nice/not bad/busy/relax* => Was it good? ;; went/stayed/watched/had/played/met/worked/did/slept => So, what did you do? | It was good, thanks. I went hiking with friends.
R Oh nice, who did you go with? | 講同邊個一齊 | friend*/family/wife/husband/girlfriend/boyfriend/alone/myself/colleague*/mom/dad/son/daughter => Did you go alone? | I went with two old friends.
R Lovely. Did you eat anything good? | 講食咗咩、好唔好食 | had/ate/eat/food/noodle*/rice/dim sum/no => What did you have? | Yes, we had dim sum after that. It was really good.
R Now I'm hungry! | 問返佢週末點過 | you/your => My weekend was very quiet, by the way. | Ha ha. How about you? How was your weekend?
T Are you doing anything next weekend? | 講下個週末打算做咩 | going to/will/plan*/want/maybe/not/stay* => Any plans? | I'm going to see a film. Do you want to come?

# l1-hotel | 1 | travel | 酒店入住 | 報名、問早餐、問 WiFi | Nina | 酒店前台
D A: Good evening. Do you have a booking? | 晚安，有冇訂房？
D B: Yes, it's under Chan. For two nights. | 有，用陳呢個姓訂，住兩晚。
D A: Can I see your passport, please? | 可唔可以睇下護照？
D B: Here you are. What time is breakfast? | 呢度。早餐幾點？
D A: From seven to ten, on the first floor. | 七點到十點，喺一樓。
D B: Thank you. And what's the WiFi password? | 多謝。WiFi 密碼係咩？
Q 早餐幾點完？ | 十點 | 七點 | 九點
C It's under + 姓 | 用……個名訂嘅 | I have a table booked. It's under Lee. | 我訂咗枱，用 Lee 呢個姓。
C Here you are. | 呢度，畀你 | Here you are. Keep the change. | 畀你，唔使找。
C What time is ...? | ……係幾點？ | What time is check-out? | 幾點退房？
C for two nights | 住兩晚 | We're staying for two nights. | 我哋住兩晚。
R Good evening. How can I help you? | 話有訂房，報你個姓 | booking/book*/reservation => Do you have a booking? ;; under/name/{name} => What name is it under? | Hi, I have a booking. It's under {name}.
R Thank you. How many nights is it? | 話住幾多晚 | night*/# => One night or two? | For two nights, please.
R Can I see your passport, please? | 遞護照，再問早餐時間 | here => Your passport, please? ;; breakfast => Any questions about the hotel? | Here you are. What time is breakfast?
R From seven to ten. Here's your key. | 問 WiFi 密碼 | wifi/wi-fi/internet/password => Anything else you need? | Thanks. What's the WiFi password?
T I'm afraid your room isn't ready yet. | 問要等幾耐，問可唔可以放低行李 | how long/when/what time => It won't be too long. ;; bag*/luggage/suitcase => Is there anything we can do for you? | How long will it take? Can I leave my bags here?
`;
