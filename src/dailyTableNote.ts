import {resolvedLanguage,type SupportedLanguage} from './i18n.ts';
/** Original editorial lines, not advice, forecasts or generated content. Civil
 * date is already resolved in the household's Australian time zone. A full
 * cycle never repeats, and refreshes on the same date are stable. */
const lines:readonly (readonly [string,string,string,string,string,string])[]=[
 ['Make time for a meal you love.','留一点时间，吃顿喜欢的饭。','留一點時間，吃頓喜歡的飯。','好きな食事の時間を大切に。','좋아하는 식사를 위한 시간을 내요.','Dành chút thời gian cho bữa ăn mình thích.'],
 ['Good days begin with small kindnesses.','好日子，从小小的温柔开始。','好日子，從小小的溫柔開始。','小さな優しさから、いい一日を。','작은 다정함으로 하루를 시작해요.','Ngày đẹp bắt đầu từ những điều dịu dàng.'],
 ['A simple meal can be a lovely moment.','简单的一餐，也可以很美好。','簡單的一餐，也可以很美好。','簡単な食事も、素敵なひととき。','간단한 한 끼도 소중한 순간이에요.','Bữa ăn đơn giản cũng có thể thật đẹp.'],
 ['Let yourself enjoy the everyday.','允许自己享受平凡的日子。','允許自己享受平凡的日子。','何気ない日々を楽しんで。','평범한 일상을 즐겨요.','Hãy tận hưởng những ngày bình thường.'],
 ['Take a little pause at the table.','坐下来，给自己一点休息。','坐下來，給自己一點休息。','食卓で、ひと息ついて。','식탁에서 잠시 쉬어 가요.','Ngồi xuống và nghỉ một chút.'],
 ['Something warm, something familiar.','一口温暖，一点熟悉。','一口溫暖，一點熟悉。','温かく、ほっとするものを。','따뜻하고 익숙한 한 끼를.','Một chút ấm áp, một chút thân quen.'],
 ['A meal is a moment to yourself.','一餐饭，是留给自己的时光。','一餐飯，是留給自己的時光。','食事は、自分のための時間。','한 끼는 나를 위한 시간이에요.','Bữa ăn là khoảnh khắc dành cho mình.'],
 ['There is joy in a little kitchen.','小小厨房，也有大大的快乐。','小小廚房，也有大大的快樂。','小さな台所にも、楽しみがある。','작은 부엌에도 즐거움이 있어요.','Căn bếp nhỏ có những niềm vui riêng.'],
 ['Enjoy the meal, in your own way.','用自己的方式，好好吃饭。','用自己的方式，好好吃飯。','自分らしく、食事を楽しんで。','나만의 방식으로 식사를 즐겨요.','Thưởng thức bữa ăn theo cách của mình.'],
 ['A quiet breakfast is a gift.','安静的早餐，是给自己的礼物。','安靜的早餐，是給自己的禮物。','静かな朝ごはんは自分への贈り物。','조용한 아침 식사는 작은 선물이에요.','Bữa sáng yên tĩnh là một món quà.'],
 ['Let the day unfold gently.','让今天慢慢、温柔地展开。','讓今天慢慢、溫柔地展開。','今日をゆっくり、優しく始めよう。','오늘을 천천히, 다정하게 펼쳐요.','Để hôm nay mở ra thật dịu dàng.'],
 ['Set a place for yourself, too.','也给自己留一个餐桌的位置。','也給自己留一個餐桌的位置。','自分の席も用意して。','나를 위한 자리도 마련해요.','Dành một chỗ trên bàn cho chính mình.'],
 ['Dinner need not be complicated.','晚饭不必复杂，舒心就好。','晚飯不必複雜，舒心就好。','夕食は難しくなくていい。','저녁은 복잡하지 않아도 돼요.','Bữa tối không cần phải cầu kỳ.'],
 ['Try a small flavour of something new.','试试一点新的味道。','試試一點新的味道。','少しだけ、新しい味を。','새로운 맛을 조금 만나 봐요.','Thử một chút hương vị mới.'],
 ['A little planning, a little breathing room.','提前想一想，也给自己留点余地。','提前想一想，也給自己留點餘地。','少し計画して、少し余裕を。','조금 계획하고 조금 여유를 두어요.','Lên kế hoạch một chút, chừa chút thảnh thơi.'],
 ['Home has its own favourite flavours.','家的味道，自有偏爱。','家的味道，自有偏愛。','家には、家の好きな味がある。','집마다 좋아하는 맛이 있어요.','Mỗi mái nhà có hương vị yêu thích riêng.'],
 ['Make a meal for the life you live.','为自己的生活，做一顿饭。','為自己的生活，做一頓飯。','自分の暮らしに合う一皿を。','내 일상에 맞는 한 끼를 준비해요.','Nấu một bữa ăn hợp với cuộc sống của mình.'],
 ['Little rituals make a home feel warm.','小小的日常仪式，让家更温暖。','小小的日常儀式，讓家更溫暖。','小さな習慣が家を温かくする。','작은 일상의 의식이 집을 따뜻하게 해요.','Những thói quen nhỏ làm nhà thêm ấm.'],
 ['A table can hold a happy memory.','餐桌，也能盛下快乐的回忆。','餐桌，也能盛下快樂的回憶。','食卓には楽しい思い出が残る。','식탁에는 즐거운 추억이 담겨요.','Bàn ăn có thể lưu giữ kỷ niệm vui.'],
 ['Take the easy option when it suits you.','需要轻松的时候，就简单一点。','需要輕鬆的時候，就簡單一點。','楽にできる日があっていい。','편한 선택이 필요한 날도 있어요.','Chọn điều đơn giản khi mình cần.'],
 ['A cupboard can hold tomorrow’s ideas.','储物柜里，也藏着明天的灵感。','儲物櫃裡，也藏著明天的靈感。','棚の中に明日のヒントがある。','찬장 속에 내일의 아이디어가 있어요.','Trong tủ có thể có ý tưởng cho ngày mai.'],
 ['Enjoy the colour on your table.','欣赏今天餐桌上的色彩。','欣賞今天餐桌上的色彩。','今日の食卓の彩りを楽しんで。','오늘 식탁의 색을 즐겨요.','Tận hưởng sắc màu trên bàn ăn hôm nay.'],
 ['Food is part of a life well lived.','好好吃饭，是好好生活的一部分。','好好吃飯，是好好生活的一部分。','食事も、丁寧な暮らしの一部。','잘 먹는 것은 잘 사는 일의 일부예요.','Ăn uống tử tế là một phần của sống tốt.'],
 ['There is room for a favourite again.','喜欢的菜，可以再吃一次。','喜歡的菜，可以再吃一次。','好きな料理は、また食べてもいい。','좋아하는 요리는 또 먹어도 좋아요.','Món yêu thích có thể ăn lại lần nữa.'],
 ['Let a familiar recipe welcome you home.','一道家常菜，像是回家的欢迎。','一道家常菜，像是回家的歡迎。','なじみの料理が帰りを迎える。','익숙한 요리가 집으로 반겨 줘요.','Món quen thuộc chào đón bạn về nhà.'],
 ['A shared meal, a shared moment.','一起吃饭，一起珍惜这一刻。','一起吃飯，一起珍惜這一刻。','一緒の食事、一緒の時間。','함께 먹으며 함께하는 순간을 즐겨요.','Cùng ăn, cùng tận hưởng khoảnh khắc.'],
 ['Give yourself the pleasure of lunch.','把午饭也变成一件开心的事。','把午飯也變成一件開心的事。','お昼ごはんも楽しみのひとつ。','점심도 즐거운 시간으로 만들어 봐요.','Biến bữa trưa thành một niềm vui nhỏ.'],
 ['Make space for more good moments.','给生活多留一些美好时光。','給生活多留一些美好時光。','素敵な時間を増やしていこう。','좋은 순간을 위한 여유를 만들어요.','Dành thêm chỗ cho những khoảnh khắc đẹp.'],
 ['Let the kitchen be a place of ease.','让厨房成为放松的地方。','讓廚房成為放鬆的地方。','台所を、ほっとできる場所に。','부엌이 편안한 공간이 되도록 해요.','Hãy để căn bếp là nơi thư thái.'],
 ['A thoughtful meal can be very simple.','用心的一餐，可以很简单。','用心的一餐，可以很簡單。','心を込めた食事は、簡単でもいい。','정성스러운 한 끼는 간단해도 좋아요.','Bữa ăn chu đáo có thể rất đơn giản.'],
 ['Keep a little curiosity on the menu.','让餐单里留一点好奇心。','讓餐單裡留一點好奇心。','献立に少しの好奇心を。','메뉴에 작은 호기심을 남겨요.','Giữ một chút tò mò trong thực đơn.'],
 ['Today is worth a pleasant meal.','今天，值得好好吃顿饭。','今天，值得好好吃頓飯。','今日も、楽しい食事を。','오늘도 기분 좋은 한 끼를 먹어요.','Hôm nay xứng đáng một bữa ăn vui vẻ.'],
 ['A fresh start can happen any day.','每一天，都可以是新的开始。','每一天，都可以是新的開始。','新しい始まりは、いつでも。','새로운 시작은 어느 날이든 가능해요.','Bất kỳ ngày nào cũng có thể bắt đầu mới.'],
 ['Choose the flavours that feel like you.','选择你自己喜欢的味道。','選擇你自己喜歡的味道。','自分らしい味を選んで。','나에게 맞는 맛을 골라요.','Chọn hương vị đúng với mình.'],
 ['Make the everyday a little more beautiful.','让平凡的日子，多一点美好。','讓平凡的日子，多一點美好。','日常を、少しだけ美しく。','일상을 조금 더 아름답게 만들어요.','Làm ngày thường đẹp hơn một chút.'],
 ['There is comfort in a familiar routine.','熟悉的日常，也让人安心。','熟悉的日常，也讓人安心。','なじみの習慣には安心がある。','익숙한 일상은 마음을 편하게 해요.','Thói quen thân quen mang lại sự dễ chịu.'],
 ['A little enjoyment goes a long way.','一点小快乐，足以温暖日常。','一點小快樂，足以溫暖日常。','小さな楽しみが日々を彩る。','작은 즐거움이 일상을 따뜻하게 해요.','Một niềm vui nhỏ làm ngày thêm ấm.'],
 ['Good food and a little time to breathe.','好好吃饭，也留点时间喘口气。','好好吃飯，也留點時間喘口氣。','おいしい食事と、ひと息の時間。','좋은 식사와 잠깐의 여유를.','Bữa ăn ngon và chút thời gian thở.'],
 ['Let tomorrow’s meal wait until tomorrow.','明天的饭，明天再慢慢想。','明天的飯，明天再慢慢想。','明日の食事は明日考えよう。','내일의 식사는 내일 생각해요.','Bữa ăn ngày mai hãy để ngày mai tính.'],
 ['Welcome a little variety to your day.','给今天添一点不一样的味道。','給今天添一點不一樣的味道。','今日に少し違う味を迎えて。','오늘에 작은 변화를 더해요.','Thêm chút khác biệt cho hôm nay.'],
 ['A meal made for one is just as meaningful.','一个人的一餐，也值得用心。','一個人的一餐，也值得用心。','ひとりの食事も、大切な時間。','혼자 먹는 한 끼도 소중해요.','Bữa ăn một mình cũng đầy ý nghĩa.'],
 ['Allow the kitchen to fit your day.','让厨房配合你的生活节奏。','讓廚房配合你的生活節奏。','台所は、その日の暮らしに合わせて。','부엌도 오늘의 리듬에 맞춰요.','Để căn bếp phù hợp nhịp sống của bạn.'],
 ['A small idea can become a lovely dinner.','一个小点子，也能变成好晚饭。','一個小點子，也能變成好晚飯。','小さなアイデアが素敵な夕食に。','작은 아이디어가 즐거운 저녁이 돼요.','Một ý tưởng nhỏ có thể thành bữa tối đẹp.'],
 ['The best moments can happen at home.','美好的片刻，也可以在家里发生。','美好的片刻，也可以在家裡發生。','素敵な瞬間は家にもある。','좋은 순간은 집에서도 찾아와요.','Những khoảnh khắc đẹp cũng có thể ở nhà.'],
 ['Look after the little things you enjoy.','珍惜你喜欢的那些小事情。','珍惜你喜歡的那些小事情。','好きな小さなことを大切に。','좋아하는 작은 것들을 아껴요.','Trân trọng những điều nhỏ mình yêu thích.'],
 ['Take today one meal, one moment at a time.','今天，一餐一刻，慢慢来。','今天，一餐一刻，慢慢來。','今日を、一食ずつ、一瞬ずつ。','오늘을 한 끼씩 한 순간씩 천천히.','Hôm nay, từng bữa ăn, từng khoảnh khắc.'],
 ['Make home your favourite place to eat.','让家成为喜欢吃饭的地方。','讓家成為喜歡吃飯的地方。','家を好きな食卓の場所に。','집을 좋아하는 식사 공간으로 만들어요.','Để nhà là nơi bạn thích ăn uống.'],
 ['Enjoy what feels right for today.','享受今天合适自己的那一餐。','享受今天合適自己的那一餐。','今日の自分に合う食事を楽しんで。','오늘 나에게 맞는 한 끼를 즐겨요.','Tận hưởng bữa ăn phù hợp với hôm nay.'],
];
const languageIndex:Record<SupportedLanguage,number>={'English':0,'中文':1,'繁體中文':2,'日本語':3,'한국어':4,'Tiếng Việt':5};
export const DAILY_TABLE_NOTE_CYCLE=lines.length;
export function dailyTableNote(date:string,language:string,languages?:readonly string[]){
 const day=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+'T00:00:00Z'):NaN;
 const civil=Number.isFinite(day)&&new Date(day).toISOString().slice(0,10)===date?Math.floor(day/86_400_000):0;
 const index=((civil%lines.length)+lines.length)%lines.length;
 return lines[index][languageIndex[resolvedLanguage(language,languages)]];
}
