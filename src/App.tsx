import Saved from "@/pages/Saved";
import Verify from "@/pages/Verify";
import { lazy, Suspense, useEffect, useState } from 'react';
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { UsageTracker } from "@/pages/Settings";
import { applyPrefs } from "@/lib/prefs";
applyPrefs();
import { Layout } from "@/components/Layout";

// Lazy load all pages for faster initial load
const Home = lazy(() => import("@/pages/Home"));
const Prophets = lazy(() => import("@/pages/Prophets"));
const QuranValues = lazy(() => import("@/pages/QuranValues"));
const Samjhao = lazy(() => import("@/pages/Samjhao"));
const QuranBasics = lazy(() => import("@/pages/QuranBasics"));
const Flashcards = lazy(() => import("@/pages/Flashcards"));
const Courses = lazy(() => import("@/pages/Courses"));
const Course = lazy(() => import("@/pages/Course"));
const Seerah = lazy(() => import("@/pages/Seerah"));
const KidStories = lazy(() => import("@/pages/KidStories"));
const Istikhara = lazy(() => import("@/pages/Istikhara"));
const Learn = lazy(() => import("@/pages/Learn"));
const Lesson = lazy(() => import("@/pages/Lesson"));
const KidsZone = lazy(() => import("@/pages/KidsZone"));
const PrayerGuide = lazy(() => import("@/pages/PrayerGuide"));
const Hadiths = lazy(() => import("@/pages/Hadiths"));
const Duas = lazy(() => import("@/pages/Duas"));
const AsmaulHusna = lazy(() => import("@/pages/AsmaulHusna"));
const Surahs = lazy(() => import("@/pages/Surahs"));
const Sahabah = lazy(() => import("@/pages/Sahabah"));
const IslamicCalendar = lazy(() => import("@/pages/IslamicCalendar"));
const Karbala = lazy(() => import("@/pages/Karbala"));
const About = lazy(() => import("@/pages/About"));
const NotFound = lazy(() => import("@/pages/not-found"));
const Contact = lazy(() => import("@/pages/Contact"));
const Guidelines = lazy(() => import("@/pages/Guidelines"));
const AdminScholars = lazy(() => import("@/pages/AdminScholars"));
const ScholarInvitation = lazy(() => import("@/pages/ScholarInvitation"));
const LivePlayer = lazy(() => import("@/pages/LivePlayer"));
const Terms = lazy(() => import("@/pages/Terms"));
const Tasbih = lazy(() => import("@/pages/Tasbih"));
const Qibla = lazy(() => import("@/pages/Qibla"));
const Login = lazy(() => import("@/pages/Login"));
const Account = lazy(() => import("@/pages/Account"));
const UserProfile = lazy(() => import("@/pages/UserProfile"));
const Settings = lazy(() => import("@/pages/Settings"));
const Messages = lazy(() => import("@/pages/Messages"));
const Chat = lazy(() => import("@/pages/Chat"));
const ChatInfo = lazy(() => import("@/pages/ChatInfo"));
const GroupChat = lazy(() => import("@/pages/GroupChat"));
const GroupInfo = lazy(() => import("@/pages/GroupInfo"));
const NewGroup = lazy(() => import("@/pages/NewGroup"));
const CreateStory = lazy(() => import("@/pages/CreateStory"));
const AccountsCenter = lazy(() => import("@/pages/AccountsCenter"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Search = lazy(() => import("@/pages/Search"));
const FollowRequests = lazy(() => import("@/pages/FollowRequests"));
const Ads = lazy(() => import("@/pages/Ads"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Reels = lazy(() => import("@/pages/Reels"));
const CreatePost = lazy(() => import("@/pages/CreatePost"));
const Sound = lazy(() => import("@/pages/Sound"));
const AITutor = lazy(() => import("@/pages/AITutor"));
const Games = lazy(() => import("@/pages/Games"));
const Admin = lazy(() => import("@/pages/Admin"));
const ChallengePage = lazy(() => import("@/pages/Challenge"));
const Earnings = lazy(() => import("@/pages/Earnings"));
const ScholarHub = lazy(() => import("@/pages/ScholarHub"));
const Bookings = lazy(() => import("@/pages/Bookings"));
const Zakat = lazy(() => import("@/pages/Zakat"));
const Qaza = lazy(() => import("@/pages/Qaza"));
const Khatam = lazy(() => import("@/pages/Khatam"));
const Ramadan = lazy(() => import("@/pages/Ramadan"));
const IslamicDates = lazy(() => import("@/pages/IslamicDates"));
const ArabicLetters = lazy(() => import("@/pages/ArabicLetters"));
const DailyQuiz = lazy(() => import("@/pages/DailyQuiz"));
const KidsMode = lazy(() => import("@/pages/KidsMode"));
const AskScholar = lazy(() => import("@/pages/AskScholar"));
const Nearby = lazy(() => import("@/pages/Nearby"));
const DuaRequests = lazy(() => import("@/pages/DuaRequests"));
const Circles = lazy(() => import("@/pages/Circles"));
const Charity = lazy(() => import("@/pages/Charity"));
const MyData = lazy(() => import("@/pages/MyData"));
const NotificationSettings = lazy(() => import("@/pages/NotificationSettings"));
const PrayerTracker = lazy(() => import("@/pages/PrayerTracker"));
const Fasting = lazy(() => import("@/pages/Fasting"));
const Adhkar = lazy(() => import("@/pages/Adhkar"));
const Hajj = lazy(() => import("@/pages/Hajj"));
const Names = lazy(() => import("@/pages/Names"));
const Inheritance = lazy(() => import("@/pages/Inheritance"));
const Events = lazy(() => import("@/pages/Events"));
const Scholars = lazy(() => import("@/pages/Scholars"));
const Exams = lazy(() => import("@/pages/Exams"));
const Exam = lazy(() => import("@/pages/Exam"));
const ExamTake = lazy(() => import("@/pages/ExamTake"));
const Books = lazy(() => import("@/pages/Books"));
const School = lazy(() => import("@/pages/School"));
const SchoolId = lazy(() => import("@/pages/SchoolId"));
const Certificates = lazy(() => import("@/pages/Certificates"));
const Homework = lazy(() => import("@/pages/Homework"));
const Shop = lazy(() => import("@/pages/Shop"));
const ShopProduct = lazy(() => import("@/pages/ShopProduct"));
const ShopSell = lazy(() => import("@/pages/ShopSell"));
const ShopOrders = lazy(() => import("@/pages/ShopOrders"));
const Progress = lazy(() => import("@/pages/Progress"));
const CertVerify = lazy(() => import("@/pages/CertVerify"));
const SchoolClass = lazy(() => import("@/pages/SchoolClass"));
const SchoolAttendance = lazy(() => import("@/pages/SchoolAttendance"));
const ScholarProfile = lazy(() => import("@/pages/ScholarProfile"));
const Invites = lazy(() => import("@/pages/Invites"));
const Memorize = lazy(() => import("@/pages/Memorize"));
const Deeds = lazy(() => import("@/pages/Deeds"));
const SubmitNaat = lazy(() => import("@/pages/SubmitNaat"));
const Naats = lazy(() => import("@/pages/Naats"));
const NaatTerms = lazy(() => import("@/pages/NaatTerms"));
const queryClient = new QueryClient();

const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-full min-h-screen bg-background">
    <div className="text-center">
      <div className="text-4xl mb-4">☪️</div>
      <div className="text-primary font-serif text-lg animate-pulse">Loading...</div>
    </div>
  </div>
);

const BLACK_POSTER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function Intro({ onFinish }: { onFinish: () => void }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    // if the video has not started within 4 seconds, skip it instead of showing a stuck screen
    const t = setTimeout(() => { if (!playing) onFinish(); }, 4000);
    return () => clearTimeout(t);
  }, [playing]);
  return (
    <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
      <video
        src={`${import.meta.env.VITE_MEDIA_BASE || import.meta.env.BASE_URL}Myintro2.mp4`}
        poster={BLACK_POSTER}
        className="w-full h-full object-contain transition-opacity duration-300"
        style={{ opacity: playing ? 1 : 0 }}
        autoPlay
        muted
        playsInline
        controls={false}
        disablePictureInPicture
        onPlaying={() => setPlaying(true)}
        onEnded={onFinish}
        onError={onFinish}
      />
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Suspense fallback={<LoadingSpinner />}>
        <Switch>
          <Route path="/" component={Home}/>
          <Route path="/prophets" component={Prophets}/>
          <Route path="/quran-values" component={QuranValues}/>
          <Route path="/kids" component={KidsZone}/>
          <Route path="/learn" component={Learn}/>
          <Route path="/istikhara" component={Istikhara}/>
          <Route path="/courses" component={Courses}/>
          <Route path="/course/:id" component={Course}/>
          <Route path="/seerah" component={Seerah}/>
          <Route path="/kid-stories" component={KidStories}/>
          <Route path="/flashcards" component={Flashcards}/>
          <Route path="/samjhao" component={Samjhao}/>
          <Route path="/read-quran" component={QuranBasics}/>
          <Route path="/learn/:id" component={Lesson}/>
          <Route path="/prayer-guide" component={PrayerGuide}/>
          <Route path="/hadiths" component={Hadiths}/>
          <Route path="/duas" component={Duas}/>
          <Route path="/asmaul-husna" component={AsmaulHusna}/>
          <Route path="/surahs" component={Surahs}/>
          <Route path="/sahabah" component={Sahabah}/>
          <Route path="/calendar" component={IslamicCalendar}/>
          <Route path="/karbala" component={Karbala}/>
          <Route path="/about" component={About}/>
          <Route path="/contact" component={Contact}/>
          <Route path="/guidelines" component={Guidelines}/>
          <Route path="/terms" component={Terms}/>
          <Route path="/tasbih" component={Tasbih}/>
          <Route path="/deeds" component={Deeds}/>
          <Route path="/memorize" component={Memorize}/>
          <Route path="/zakat" component={Zakat}/>
          <Route path="/qaza" component={Qaza}/>
          <Route path="/khatam" component={Khatam}/>
          <Route path="/ramadan" component={Ramadan}/>
          <Route path="/islamic-dates" component={IslamicDates}/>
          <Route path="/arabic" component={ArabicLetters}/>
          <Route path="/daily-quiz" component={DailyQuiz}/>
          <Route path="/kids-mode" component={KidsMode}/>
          <Route path="/ask-scholar" component={AskScholar}/>
          <Route path="/nearby" component={Nearby}/>
          <Route path="/dua-requests" component={DuaRequests}/>
          <Route path="/circles" component={Circles}/>
          <Route path="/charity" component={Charity}/>
          <Route path="/my-data" component={MyData}/>
          <Route path="/notification-settings" component={NotificationSettings}/>
          <Route path="/prayer-tracker" component={PrayerTracker}/>
          <Route path="/fasting" component={Fasting}/>
          <Route path="/adhkar" component={Adhkar}/>
          <Route path="/hajj" component={Hajj}/>
          <Route path="/names" component={Names}/>
          <Route path="/inheritance" component={Inheritance}/>
          <Route path="/events" component={Events}/>
          <Route path="/live/:id" component={LivePlayer}/>
          <Route path="/scholars" component={Scholars}/>
          <Route path="/exams" component={Exams}/>
          <Route path="/exam/:id/take" component={ExamTake}/>
          <Route path="/exam/:id" component={Exam}/>
          <Route path="/books" component={Books}/>
          <Route path="/school" component={School}/>
          <Route path="/school/id" component={SchoolId}/>
          <Route path="/certificates" component={Certificates}/>
          <Route path="/school/homework/:cid/:hid" component={Homework}/>
          <Route path="/school/progress" component={Progress}/>
          <Route path="/shop" component={Shop}/>
          <Route path="/shop/p/:id" component={ShopProduct}/>
          <Route path="/shop/sell" component={ShopSell}/>
          <Route path="/shop/orders" component={ShopOrders}/>
          <Route path="/cert" component={CertVerify}/>
          <Route path="/cert/:code" component={CertVerify}/>
          <Route path="/school/class/:cid" component={SchoolClass}/>
          <Route path="/school/attendance/:cid/:eid" component={SchoolAttendance}/>
          <Route path="/invites" component={Invites}/>
          <Route path="/challenge" component={ChallengePage}/>
          <Route path="/earnings" component={Earnings}/>
          <Route path="/scholar-hub" component={ScholarHub}/>
          <Route path="/bookings" component={Bookings}/>
          <Route path="/qibla" component={Qibla}/>
          <Route path="/login" component={Login}/>
          <Route path="/account" component={Account}/>
          <Route path="/user/:uid" component={UserProfile}/>
          <Route path="/scholar/:uid" component={ScholarProfile}/>
          <Route path="/settings" component={Settings}/>
          <Route path="/messages" component={Messages}/>
          <Route path="/chat/:uid/info" component={ChatInfo}/>
          <Route path="/group/new" component={NewGroup}/>
          <Route path="/group/:gid/info" component={GroupInfo}/>
          <Route path="/group/:gid" component={GroupChat}/>
          <Route path="/chat/:uid" component={Chat}/>
          <Route path="/create-story" component={CreateStory}/>
          <Route path="/accounts-center" component={AccountsCenter}/>
          <Route path="/notifications" component={Notifications}/>
          <Route path="/search" component={Search}/>
          <Route path="/saved" component={Saved}/>
          <Route path="/verify" component={Verify}/>
          <Route path="/follow-requests" component={FollowRequests}/>
          <Route path="/ads" component={Ads}/>
          <Route path="/dashboard" component={Dashboard}/>
          <Route path="/reels" component={Reels}/>
          <Route path="/create-post" component={CreatePost}/>
          <Route path="/sound" component={Sound}/>
          <Route path="/ai-tutor" component={AITutor}/>
          <Route path="/games" component={Games}/>
          <Route path="/admin" component={Admin}/>
          <Route path="/admin-scholars" component={AdminScholars}/>
          <Route path="/scholar-invitation" component={ScholarInvitation}/>
          <Route path="/submit-naat" component={SubmitNaat}/>
          <Route path="/naats" component={Naats}/>
          <Route path="/naat-terms" component={NaatTerms}/>
          <Route component={NotFound}/>
        </Switch>
      </Suspense>
    </Layout>
  );
}

function App() {
  const [showIntro, setShowIntro] = useState(true);
  useEffect(() => {
    const skip = () => setShowIntro(false);
    window.addEventListener("li-skip-intro", skip);
    return () => window.removeEventListener("li-skip-intro", skip);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <UsageTracker />
        <LanguageProvider>
          {showIntro && <Intro onFinish={() => setShowIntro(false)} />}
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,"")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </LanguageProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
