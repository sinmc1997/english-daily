import { parseContent, tokens } from './engine.js';
import l1 from '../content/l1.js';
import l2 from '../content/l2.js';
import l3 from '../content/l3.js';
import l4 from '../content/l4.js';
import l5 from '../content/l5.js';
import l6 from '../content/l6.js';

export const SCENES = [l1, l2, l3, l4, l5, l6].flatMap(parseContent);
// 課程出現過嘅英文字，用嚟分係串錯定係第二個字
export const WORDS = new Set([l1, l2, l3, l4, l5, l6].flatMap(t => (t.match(/[A-Za-z’']+/g) || []).flatMap(w => [w.toLowerCase(), ...tokens(w)])));

// 起始診斷：每級一題聽（只播聲）、一題講（睇中文講英文，中重點就得）
export const PLACEMENT = {
  1: { en: 'Can I have a glass of water, please?', o: ['想要杯水', '想要塊玻璃', '想去洗手間'],
       zh: '話畀對方知：你叫咩名、做咩工作。', kw: ['im/my name/i am', 'work*/job/a/an'], m: "I'm Kit. I work in an office." },
  2: { en: "I'm running late, so please start without me.", o: ['佢會遲到，叫你哋開始先', '佢跑緊步，叫你等佢', '佢準時到，叫你唔好開始'],
       zh: '你約咗朋友星期四，但係嚟唔到。講聲唔好意思，問星期五得唔得。', kw: ['sorry/cant/afraid', 'friday'], m: "Sorry, I can't make it on Thursday. Does Friday work for you?" },
  3: { en: "We're almost on track, but we're still waiting for their reply.", o: ['進度差少少，仲等緊對方覆', '已經做完，對方覆咗', '進度落後好多，唔再等'],
       zh: '酒店房冷氣壞咗。你試過熄咗再開，都係冇用。同前台講，並且要求轉房。', kw: ['air con*/air conditioning/ac/aircon*/cooling', 'tried/turn*/still/again', 'change/another/move/different/switch'], m: "The air conditioning isn't working. I tried turning it off and on. Could I change rooms?" },
  4: { en: "I could do it by Monday, as long as I get the drawings by the end of today.", o: ['今日收到圖，星期一先交得到', '星期一先會收到圖', '無論點星期一都交得到'],
       zh: '客要你今日交圖，你趕唔切。道歉、講原因、畀個新日期，再提議先交做好咗嗰部分。', kw: ['sorry/apolog*', 'because/due to/change*/received/late', 'monday/tuesday/wednesday/thursday/friday/tomorrow/by', 'finished/done/ready/first/meantime/completed/part'], m: "I'm sorry, we got the changes late. You'll have everything by Monday, and I'll send what we've finished so far." },
  5: { en: "I'd rather be upfront with you now than have you find out the hard way later.", o: ['佢寧願而家講清楚，好過你遲啲先發現', '佢想你自己去搵答案', '佢覺得遲啲先講會好啲'],
       zh: '同事話「人人都應該喺屋企返工」。認同佢一部分，再講你唔同意嘅原因，畀一個例子。', kw: ['see/understand/point/true/agree/right', 'but/however/although/though', 'because/depends/learn*/team/easier/example/new'], m: "I see your point, but it depends on the job. For example, new staff learn a lot from people around them." },
  6: { en: "Had we not taken the time to check, we'd have ended up paying for it twice over.", o: ['好彩有檢查，如果唔係會蝕兩次', '佢哋冇檢查，所以蝕咗兩次', '檢查用太多時間，所以要畀雙倍錢'],
       zh: '老闆問：「如果我哋咩都唔做會點？」講後果、點解會咁，再提議一個風險低嘅第一步。', kw: ['if/then/will/would/keep*', 'because/cost*/lose/risk/worse/problem*', 'start/try/small/pilot/first/test/suggest/propose'], m: "If we do nothing, the cost keeps growing. I'd suggest starting with a small pilot to limit the risk." },
};

export const THEMES = { work: '返工／地盤', daily: '日常生活', social: '識朋友傾偈', travel: '旅行' };
export const PAINS = { slow: '諗得慢，口窒窒', listen: '聽唔切', words: '唔夠字用', pron: '發音冇信心' };
export const GOALS = ['同外國同事、顧問開會', '去旅行自己搞得掂', '見工、升職', '識外國朋友'];

// 自由講題目：[題目, 提示…]，做得快先會出，每日輪住嚟
export const FREE = {
  1: [['介紹你屋企', '同邊個住', '喺邊區', '鍾意啲咩'], ['講你平時一日點過', '幾點起身', '返工做咩', '夜晚做咩'], ['講你最鍾意食咩', '係咩嚟', '喺邊度食', '同邊個食'], ['講你尋日做過咩', '朝早', '下晝', '夜晚']],
  2: [['講上個週末', '去咗邊', '有咩開心', '下次想點'], ['教人由你屋企去公司', '搭咩車', '要幾耐', '喺邊度轉車'], ['講一樣你啱買嘅嘢', '點解買', '好唔好用', '會唔會推介'], ['講下個假期嘅打算', '去邊', '同邊個', '最期待乜']],
  3: [['講你今個禮拜嘅工作', '做完咩', '卡喺邊', '下步點'], ['推介一個地方俾遊客', '有咩特別', '幾時去好', '要小心咩'], ['講一個你解決到嘅問題', '發生咩事', '你點做', '結果點'], ['講你點學識一樣技能', '點開始', '最難係乜', '有咩建議']],
  4: [['由頭到尾解釋你份工一個步驟', '點解要做', '點做', '成日出錯嘅位'], ['講一次同人意見唔合', '佢點諗', '你點諗', '點收尾'], ['比較兩種返工方法', '各自好處', '各自壞處', '你會揀邊個'], ['講一件令你好嬲嘅事', '經過', '你點反應', '而家點睇']],
  5: [['說服老闆畀你多一日假', '對公司有咩好處', '佢會點反對', '你點拆解'], ['香港應該改變咩', '問題係咩', '你嘅方案', '反對者會點講'], ['講你最勁嘅一次成績', '情況', '你做咗咩', '數字結果'], ['應唔應該俾小朋友用手機', '兩邊理由', '你嘅立場', '一個例子']],
  6: [['十年後你嗰行會變成點', '咩會消失', '咩唔會變', '你點準備'], ['講一個你改變咗嘅睇法', '以前點諗', '咩事令你改變', '而家點睇'], ['如果可以同任何人食餐飯', '揀邊個', '問咩', '點解重要'], ['成功對你嚟講係咩', '以前同而家有咩分別', '一個例子', '最難放低嘅嘢']],
};
