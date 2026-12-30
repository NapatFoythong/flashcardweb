export default function StudyRating({flipped,onFlip,onReview}:{flipped:boolean;onFlip:()=>void;onReview:(remembered:boolean)=>void}) {
  return <div className="study-rating">
    <button className="reveal-answer" onClick={onFlip}>{flipped?'กลับไปดูคำศัพท์':'แสดงคำตอบ'}</button>
    <p className="rating-help">ประเมินความจำได้ทันที หรือกดแสดงคำตอบก่อน</p>
    <div className="rating"><button onClick={()=>onReview(false)}>↺ ยังไม่แม่น<small>ทบทวนอีกใน 1 นาที</small></button><button className="remember" onClick={()=>onReview(true)}>✓ จำได้แล้ว<small>เว้นระยะทบทวนเพิ่ม</small></button></div>
  </div>;
}
