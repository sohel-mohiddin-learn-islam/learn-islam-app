/** On-screen Arabic keyboard for typed exam answers. The phone's own keyboard stays hidden while this is used. */
const ROWS = [
  "ضصثقفغعهخحجد".split(""),
  "شسيبلاتنمكط".split(""),
  "ئءؤرىةوزظذ".split(""),
  ["أ", "إ", "آ", "ٱ", "،", "؟", "؛", ".", ":", "(", ")"],
  ["\u064E", "\u064F", "\u0650", "\u064B", "\u064C", "\u064D", "\u0651", "\u0652", "\u0670"],
  "٠١٢٣٤٥٦٧٨٩".split(""),
];
export default function ArabicKeyboard({ onKey, onBack, onEnter }: { onKey: (c: string) => void; onBack: () => void; onEnter: () => void }) {
  const key = "flex-1 min-w-0 h-10 rounded-lg bg-white/12 text-white text-lg active:bg-white/30 flex items-center justify-center select-none";
  return (
    <div dir="ltr" className="fixed inset-x-0 bottom-0 z-[105] bg-[#141c2e] border-t border-white/15 px-1.5 pt-2 pb-3 space-y-1.5" onMouseDown={(e) => e.preventDefault()} onTouchStart={(e) => e.stopPropagation()}>
      {ROWS.map((r, i) => <div key={i} className="flex gap-1">{r.map((c) => <button key={c} type="button" onClick={() => onKey(c)} className={key}>{i === 4 ? "\u0640" + c : c}</button>)}</div>)}
      <div className="flex gap-1">
        <button type="button" onClick={onBack} className={key + " max-w-[22%] flex-[1.4]"}>⌫</button>
        <button type="button" onClick={() => onKey(" ")} className={key + " flex-[4] text-sm"}>مسافة · space</button>
        <button type="button" onClick={onEnter} className={key + " max-w-[22%] flex-[1.4]"}>↵</button>
      </div>
    </div>
  );
}
