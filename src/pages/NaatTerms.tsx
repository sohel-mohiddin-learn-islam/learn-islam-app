import { TAKEDOWN_EMAIL } from "@/lib/naatReports";

const Item = ({ n, t, children }: { n: number; t: string; children: React.ReactNode }) => (
  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-3"><p className="font-semibold mb-1">{n}. {t}</p><p className="text-sm text-white/70">{children}</p></div>
);

export default function NaatTerms() {
  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">Naat submission terms</h1>
        </div>
        <Item n={1} t="Only your own naat">You may submit a naat only if you recorded it yourself, or you hold written permission from the reciter, the writer (poet) and any label. Audio taken from YouTube or other apps is not allowed.</Item>
        <Item n={2} t="Your proof must be genuine">You promise that the proof and the details you give (source and writer) are true. Fake or misleading proof leads to rejection, removal and a ban from submitting.</Item>
        <Item n={3} t="You are responsible">If a naat you submit infringes anyone's rights, you are responsible for it and agree to cover any claim or loss that Learn Islam suffers because of it.</Item>
        <Item n={4} t="Review and fee">Each naat is reviewed by the admin. The ₹50 review fee is returned if your naat is rejected. Approval does not mean Learn Islam guarantees who owns the naat.</Item>
        <Item n={5} t="Removal">Learn Islam can remove any naat at any time, especially after a complaint. Approved naats can be used by other people in Notes, Story music and Reel music.</Item>
        <Item n={6} t="Report or takedown">If you think a naat in the app is yours or is copied, tap the ⚑ report button next to it, or write to <b>{TAKEDOWN_EMAIL}</b> with the naat title and proof of ownership. We remove it quickly after a credible complaint.</Item>
      </div>
    </div>
  );
}
