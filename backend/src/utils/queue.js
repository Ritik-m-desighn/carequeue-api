import Booking from "../models/Booking.js";
import QueueCounter from "../models/QueueCounter.js";

// Keep the current token on the earliest confirmed appointment that has not
// yet been called. This skips cancelled or otherwise inactive tokens.
export async function syncQueueCounter(doctorId, date, minimumTokenNumber) {
  let counter = await QueueCounter.findOne({ doctorId, date });
  if (!counter) return null;

  // Avoid overwriting a counter changed by another request while we looked up
  // the next active booking. Retry once against the newer counter value.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const floor = Math.max(
      counter.currentTokenNumber,
      minimumTokenNumber ?? counter.currentTokenNumber
    );
    const nextBooking = await Booking.findOne({
      doctorId,
      appointmentDate: date,
      status: "confirmed",
      tokenNumber: { $gte: floor },
    })
      .sort({ tokenNumber: 1 })
      .select("tokenNumber");
    const nextTokenNumber = nextBooking
      ? nextBooking.tokenNumber
      : counter.lastTokenNumber + 1;

    if (counter.currentTokenNumber === nextTokenNumber) return counter;

    const updated = await QueueCounter.findOneAndUpdate(
      {
        _id: counter._id,
        currentTokenNumber: counter.currentTokenNumber,
        lastTokenNumber: counter.lastTokenNumber,
      },
      { $set: { currentTokenNumber: nextTokenNumber } },
      { new: true }
    );

    if (updated) return updated;

    counter = await QueueCounter.findById(counter._id);
    if (!counter) return null;
  }

  return counter;
}
