export default `
# s2-old-drawing | 2 | read | work | 差啲跟錯舊圖 | 天花啲燈同張圖唔同，邊個錯？
W match | 對得上、一致
W corner | 角落
W air duct | 風喉
W throw away | 掉咗佢
P
S Ben works on a building site near the old airport. | Ben 喺舊機場附近一個地盤做嘢。
S On Tuesday morning, he was checking the ceiling on level two when he saw a problem. | 星期二朝早，佢檢查緊二樓天花嗰陣，見到有問題。
S Six lights were not in the same place as on his drawing. | 有六盞燈嘅位置同佢張圖唔同。
S "Someone made a big mistake," he thought. | 佢心諗：「有人搞錯咗好大件事。」
S He asked the workers to move the lights after lunch. | 佢叫工人食完晏就去郁啲燈。
P
S Before lunch, he called Amy in the design office. | 食晏之前，佢打咗俾設計部嘅 Amy。
S "Hi Amy, I'm calling about the ceiling plan for level two," he said. "The lights don't match." | 佢話：「Amy 你好，我打嚟係想講二樓張天花圖，啲燈對唔上。」
S "Which version do you have?" she asked. | 佢問：「你手上係邊個版本？」
S Ben looked at the corner of the page. "Revision B. Is that the latest one?" | Ben 望下頁角。「B 版。係咪最新嗰個？」
S "No, revision C came out last Friday," said Amy. "We moved six lights because there's a new air duct." | Amy 話：「唔係，C 版上星期五出咗。因為有條新風喉，我哋郁咗六盞燈。」
S "Oh. Could you send it to me now, please?" | 「哦。可唔可以而家傳俾我？」
P
S Five minutes later, Ben opened the new drawing on his phone. | 五分鐘後，Ben 喺電話打開咗張新圖。
S The lights on the ceiling were all in the right place. | 天花上面啲燈，全部都喺啱嘅位置。
S He ran back to level two and told the workers to stop. | 佢跑返去二樓，叫工人停手。
P
S Now Ben does the same thing every Monday. | 而家 Ben 逢星期一都做同一件事。
S He checks the date on every drawing in the site office, and he throws the old ones away. | 佢會檢查地盤辦公室每張圖嘅日期，再掉走啲舊圖。
S "It takes ten minutes," he tells new people, "but it can save you a whole day." | 佢同新人講：「用你十分鐘，但可以幫你慳返成日。」
Q 點解啲燈同 Ben 張圖唔同？ | 佢張圖係舊版 | 工人裝錯咗燈 | Amy 漏畫咗六盞燈 => revision C came out
Q 設計部點解要郁啲燈？ | 因為多咗條新風喉 | 因為天花太低 | 因為個客想光啲 => We moved six lights
Q 如果 Ben 冇打俾 Amy，嗰日下晝會點？ | 工人會郁走裝啱咗嘅燈 | 新圖會遲咗出 | 風喉會裝唔到 => move the lights after lunch
Q 而家逢星期一，Ben 會做咩？ | 睇圖嘅日期，掉走舊圖 | 打俾 Amy 攞新圖 | 上二樓檢查天花 => checks the date
K l2-latest-drawing:0 | I'm calling about
K l2-latest-drawing:1 | Is that the latest one?
K l2-latest-drawing:2 | Could you send it to me
K l2-latest-drawing:3 | came out

# s2-late-doors | 2 | listen | work | 啲門幾時到？ | 送貨出咗問題，打電話改時間
V A | Grace | 門廠同事 | f
V B | Tom | 地盤管工 | m
W delivery | 送貨
W truck | 貨車
W garage | 車房
W load | 上貨
W gate | 閘口
P
S A: Hi Tom, this is Grace from the door company. I'm calling about your delivery this morning. | Tom 你好，我係門廠嘅 Grace。我打嚟係想講今朝嗰批貨。
S B: Hi Grace. The doors didn't arrive. We waited for two hours. | Grace 你好。啲門冇到，我哋等咗兩個鐘。
S A: I'm so sorry. The truck stopped on the way, and now it's in a garage. | 真係對唔住。架貨車喺路上死咗火，而家喺車房。
S B: Oh no. Is the driver OK? | 弊，司機冇事嘛？
S A: Yes, he's fine, thank you. The doors are fine, too. | 冇事，多謝關心。啲門都冇事。
Q 啲門點解未到？ | 貨車喺路上壞咗 | 司機唔舒服 | 啲門整爛咗 => The truck stopped
P
S A: We have another truck. How about three o'clock this afternoon? | 我哋有另一架貨車。今日下晝三點好唔好？
S B: Sorry, that's difficult. Another team is using the lift all afternoon. | 唔好意思，有啲難。成個下晝都有另一隊人用緊部𨋢。
S A: I see. Does tomorrow morning work for you? | 明白。聽朝你得唔得？
S B: Yes, but it has to be early. Can you be here at eight? | 得，但係要早。你哋八點到唔到？
S A: We can't make it at eight. We have to load the doors first. How about half past eight? | 八點我哋嚟唔到，要上咗啲門先。八點半好唔好？
S B: That's fine. We can keep the lift for you until ten. | 可以。部𨋢我哋可以留俾你用到十點。
Q 點解今日下晝三點唔得？ | 部𨋢有另一隊人用緊 | 門廠冇第二架貨車 | Tom 下晝唔喺地盤 => using the lift
Q 最後約咗幾時送？ | 聽朝八點半 | 聽朝八點 | 聽朝十點 => half past eight
P
S A: Great. Where should the driver go? | 好。司機應該去邊度？
S B: Please don't use the front gate. They're fixing the road there. | 請唔好用正門，嗰度整緊路。
S B: Use the back gate. It's a small green gate next to the bus station. | 用後門。係巴士站隔籬一個綠色細閘。
S A: The green gate next to the bus station. Got it. | 巴士站隔籬個綠色閘，明白。
S B: One more thing. Could you send me a message when the truck leaves? | 仲有一樣。架車出發嗰陣，可唔可以傳個訊息俾我？
S A: Sure. After that, he'll be there in about forty minutes. | 可以。之後佢大約四十分鐘到。
S B: Perfect. I'll have four people ready to help. | 啱晒，我會搵定四個人幫手。
S A: Thanks, Tom. And sorry again about today. | 多謝，Tom。今日再次對唔住。
Q 司機應該由邊度入？ | 巴士站隔籬嘅綠色後門 | 正門 | 車房隔籬個閘 => small green gate
Q 架車出發嗰陣，Tom 想 Grace 做咩？ | 傳個訊息俾佢 | 搵四個人幫手 | 打俾司機 => send me a message
K l2-latest-drawing:0 | I'm calling about
K l2-lost-bag:1 | didn't arrive
K l2-invite:3 | How about
K l2-invite:2 | Does tomorrow morning work for you?
K l2-invite:1 | We can't make it
K l2-running-late:1 | in about forty minutes
K l1-say-again:3 | Got it.
`;
