import Shell from "@/components/Shell";
import BookingsPanel from "@/components/BookingsPanel";
import { useAuth } from "@/contexts/AuthContext";

/** The 1-to-1 meetings a student has booked with scholars. */
export default function Bookings() {
  const { user } = useAuth();
  return <Shell title="My bookings">{user ? <BookingsPanel uid={user.uid} role="student" /> : <p>Please sign in.</p>}</Shell>;
}
