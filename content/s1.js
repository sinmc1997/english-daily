// 短文同長聽力。格式睇 content/README.md。
export default `
# s1-room-thirty | 1 | read | work | 三十號房 | 第一日返工，聽錯咗房號
W empty | 空、冇人
W smile | 微笑
P
S Monday was my first day at a new company. | 星期一係我喺新公司嘅第一日。
S I work with the design team on the eighth floor. | 我同設計團隊一齊做，喺八樓。
S The office is big, and I don't know many people yet. | 公司好大，我未識得好多人。
P
S At ten o'clock, my manager called me. | 十點鐘，我經理打俾我。
S "We have a team meeting now," she said. "Please come to room thirty." | 佢話：「我哋而家開組會，請你嚟三十號房。」
S The line was bad, and I heard "thirteen". | 條線唔清，我聽咗做「十三」。
S I said, "OK, thanks," and I went to room thirteen. | 我話「好，多謝」，就去咗十三號房。
P
S There was no meeting in room thirteen. | 十三號房冇人開會。
S There was only one man with a cup of coffee. | 得一個男人，攞住杯咖啡。
S "Sorry, it's my first day," I said. "Is this the team meeting?" | 我話：「唔好意思，今日我第一日。呢度係咪開組會？」
S "No, this room is empty all morning," he said. "Do you mean room thirty?" | 佢話：「唔係，呢間房成個朝早都冇人用。你係咪講三十號房？」
P
S I was ten minutes late for my first meeting. | 我第一次開會就遲咗十分鐘。
S My manager smiled and said, "Don't worry. If you can't find a room, just ask me." | 經理微笑咁話：「唔使擔心。搵唔到房就問我啦。」
S Now, when the line is bad, I don't just say OK. | 而家條線唔清嗰陣，我唔會淨係話 OK。
S I ask, "Could you say that again, please?" | 我會問：「可唔可以再講一次？」
Q 佢點解去錯房？ | 將 thirty 聽咗做 thirteen | 經理講錯咗房號 | 冇人話佢知要開會 => I heard "thirteen"
Q 十三號房入面有邊個？ | 一個攞住咖啡嘅男人 | 成個設計團隊 | 佢個經理 => only one man
Q 而家電話聽唔清楚，佢會點做？ | 請對方再講一次 | 話 OK，之後先估 | 即刻行去搵經理 => say that again
K l1-first-day:0 | it's my first day
K l1-first-day:1 | I work with
K l1-first-day:2 | just ask me
K l1-say-again:0 | Could you say that again, please?
K l1-say-again:2 | Do you mean

# s1-team-coffee | 1 | listen | work | 幫成隊人買嘢食 | 地盤好熱，Ben 去買咖啡同三文治
V A | Mia | 咖啡店員 | f
V B | Ben | 地盤工人 | m
W egg sandwich | 雞蛋三文治
W noodles | 麵
P
S A: Good morning. What can I get for you? | 早晨，想要啲咩？
S B: Hi. Can I have four coffees, please? They're for my team. | 你好，我想要四杯咖啡，係買俾我隊人嘅。
S A: Sure. Hot or iced? | 好，熱定凍？
S B: One hot and three iced, please. It's very hot on the site today. | 一杯熱、三杯凍。今日地盤好熱。
S A: OK. Any sugar? | 好，要唔要糖？
S B: No sugar, thanks. | 唔要糖，唔該。
Q Ben 要幾多杯凍咖啡？ | 三杯 | 四杯 | 一杯 => One hot and three iced
P
S A: Would you like anything to eat? | 要唔要嘢食？
S B: Yes. Can I have five egg sandwiches, please? | 要，我想要五份雞蛋三文治。
S A: I'm sorry, we only have two egg sandwiches today. | 唔好意思，今日得返兩份雞蛋三文治。
S B: No problem. Do you have chicken? | 冇問題。有冇雞肉？
S A: Yes, we do. The chicken is very good. | 有，雞肉好好食。
S B: Great. Two egg and three chicken, please. That's all, thanks. | 好，兩份雞蛋、三份雞肉。就咁多，唔該。
Q 點解佢最後要埋雞肉三文治？ | 雞蛋三文治唔夠 | 隊友唔食蛋 | 雞肉平啲 => we only have two
P
S A: For here or to go? | 堂食定拎走？
S B: To go, please. How much is it? | 拎走。幾多錢？
S A: It's two hundred and thirty dollars. | 二百三十蚊。
S B: Here you are. What time is lunch today? | 呢度。今日午餐幾點？
S A: From twelve to two. We have rice and noodles. | 十二點到兩點，有飯有麵。
S B: That sounds good. I'll come back with my team at one. | 聽落唔錯，我一點同隊人返嚟。
S A: Great. See you later, and don't work too hard! | 好呀，遲啲見，唔好做得咁辛苦！
Q Ben 一點會做咩？ | 同隊友返嚟食午餐 | 返地盤開會 | 打電話嚟落單 => come back with my team
K l1-coffee:0 | Can I have
K l1-coffee:1 | For here or to go?
K l1-coffee:2 | That's all, thanks.
K l1-coffee:3 | How much is it?
K l1-hotel:1 | Here you are.
K l1-hotel:2 | What time is
K l1-weekend:3 | That sounds good
`;
