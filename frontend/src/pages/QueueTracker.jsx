import { useCallback, useEffect, useState } from "react";
import { Activity, Check, RefreshCw, Users } from "lucide-react";
import { customerService } from "../services/customerService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./queue-tracker.css";

const statusText = {
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export default function QueueTracker({ bookingId }) {
  const { socket } = useRealtime();
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setQueue(await customerService.getQueueStatus(bookingId)); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, [bookingId]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!socket || !queue?.doctor?._id || !queue?.appointmentDate) return undefined;
    const onQueueUpdate = (event) => {
      if (event.doctorId === queue.doctor._id && event.date === queue.appointmentDate) refresh();
    };
    socket.on("queueUpdated", onQueueUpdate);
    return () => socket.off("queueUpdated", onQueueUpdate);
  }, [socket, queue?.doctor?._id, queue?.appointmentDate, refresh]);

  const appointmentDateLabel = queue?.appointmentDate
    ? new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" })
        .format(new Date(`${queue.appointmentDate}T00:00:00`))
    : "your appointment date";
  const scheduled = queue?.queueState === "scheduled";
  const waitingText = queue?.peopleAhead === 0
    ? `You’re first in line for ${appointmentDateLabel}. Queue tracking starts that day.`
    : `${queue?.peopleAhead} confirmed ${queue?.peopleAhead === 1 ? "patient is" : "patients are"} ahead of you for ${appointmentDateLabel}.`;

  return <section className="queue-tracker" aria-live="polite">
    <div className="queue-tracker-header"><div><span className="queue-kicker"><Activity size={13} /> QUEUE TRACKER</span><h3>Appointment queue</h3></div><button className="queue-refresh" onClick={refresh} disabled={loading} aria-label="Refresh queue status"><RefreshCw size={15} className={loading ? "refresh-spinning" : ""} /><span>Refresh</span></button></div>
    {error ? <div className="queue-error" role="alert">{error}</div> : loading ? <div className="queue-loading"><span className="spinner" />Getting the latest queue status…</div> : queue && <>
      <div className="queue-metrics">
        <div><small>{scheduled ? "NEXT TOKEN THAT DAY" : queue.queueState === "past" ? "TOKEN ON THAT DATE" : "CURRENT TOKEN"}</small><strong>#{queue.currentTokenNumber}</strong></div>
        <div><small>PEOPLE AHEAD</small><strong>{queue.appointmentStatus === "confirmed" ? queue.peopleAhead : "—"}</strong></div>
        <div><small>YOUR TOKEN</small><strong>#{queue.tokenNumber}</strong></div>
      </div>
      <div className={`queue-message ${queue.isYourTurn ? "queue-message-turn" : ""}`}>
        <span className="queue-message-icon">{queue.isYourTurn ? <Check size={16} /> : <Users size={16} />}</span>
        <span>{queue.appointmentStatus !== "confirmed" ? `Appointment ${statusText[queue.appointmentStatus] || queue.appointmentStatus}` : queue.queueState === "past" ? `This appointment date has passed (${appointmentDateLabel}).` : queue.queueState === "turn_passed" ? "Your queue token has passed. Please contact the clinic." : scheduled ? waitingText : queue.isYourTurn ? "It’s your turn" : queue.peopleAhead === 0 ? "Your turn is coming up" : `${queue.peopleAhead} ${queue.peopleAhead === 1 ? "person" : "people"} ahead of you`}</span>
      </div>
      <p className="queue-note">{scheduled ? "This appointment is upcoming; the clinic queue is not active yet." : "Queue status updates when you refresh."}</p>
    </>}
  </section>;
}
