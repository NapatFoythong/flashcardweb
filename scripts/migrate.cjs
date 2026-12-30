const fs = require('fs');
const source = fs.readFileSync('flashcard.html', 'utf8');
const original = Function('return ' + source.match(/const words\s*=\s*(\[[\s\S]*?\]);/)[1])();
const na = ['便利','大丈夫','大好き','元気','下手','暇','色々','嫌','丈夫','上手','結構','嫌い','綺麗','真っ直ぐ','賑やか','立派'];
const food = ['辛い','不味い','美味しい','熱い','温い'];
const words = original.map((w,i)=>({...w, id:'builtin-'+String(i+1).padStart(3,'0'),type:w.k==='本当'?'noun':na.includes(w.k)?'な-adj':'い-adj',tags:w.k==='本当'?['ทั่วไป']:['adjective',...(food.includes(w.k)?['อาหาร']:[])],source:'builtin'}));
const extra = [
['父','ちち','chichi','พ่อ (ของตนเอง)','ครอบครัว'],['母','はは','haha','แม่ (ของตนเอง)','ครอบครัว'],['兄','あに','ani','พี่ชาย (ของตนเอง)','ครอบครัว'],['姉','あね','ane','พี่สาว (ของตนเอง)','ครอบครัว'],['弟','おとうと','otouto','น้องชาย (ของตนเอง)','ครอบครัว'],['妹','いもうと','imouto','น้องสาว (ของตนเอง)','ครอบครัว'],['家族','かぞく','kazoku','ครอบครัว','ครอบครัว'],['ご飯','ごはん','gohan','ข้าว / มื้ออาหาร','อาหาร'],['水','みず','mizu','น้ำ','อาหาร'],['魚','さかな','sakana','ปลา','อาหาร'],['肉','にく','niku','เนื้อสัตว์','อาหาร'],['野菜','やさい','yasai','ผัก','อาหาร'],['卵','たまご','tamago','ไข่','อาหาร'],['果物','くだもの','kudamono','ผลไม้','อาหาร']];
extra.forEach(([k,r,romaji,m,tag],i)=>words.push({id:'extra-'+(i+1),k,r,romaji,m,type:'noun',tags:[tag],source:'builtin'}));
fs.writeFileSync('data/words.json',JSON.stringify(words,null,2)+'\n');
console.log('Preserved '+original.length+' original words; total '+words.length);
