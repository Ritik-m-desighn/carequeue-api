import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Doctor from "../models/Doctor.js";
import Slot from "../models/Slot.js";
import User from "../models/User.js";
import QueueCounter from "../models/QueueCounter.js";
import Notification from "../models/Notification.js";
import { syncQueueCounter } from "../utils/queue.js";
import { createRoleNotifications, createUserNotification } from "../services/notificationService.js";
import { emitToDoctor, emitToRole, emitToUser } from "../config/socket.js";

export const createBooking = async (req, res) => {
  let reservedSlotId = null;
  let allocatedTokenNumber = null;
  let allocatedQueueDate = null;
  let bookingCreated = false;

  try {
    const { doctorId, slotId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(doctorId) ||
      !mongoose.Types.ObjectId.isValid(slotId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId or slotId",
      });
    }

    const doctor = await Doctor.findOne({
      _id: doctorId,
      isAvailable: true,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or unavailable",
      });
    }

    const doctorUser = await User.findOne({
      _id: doctor.userId,
      role: "doctor",
      isActive: true,
    });

    if (!doctorUser) {
      return res.status(404).json({
        success: false,
        message: "Doctor account is inactive",
      });
    }

    const existingBooking = await Booking.exists({
      customerId: req.user._id,
      slotId,
      status: "confirmed",
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: "You already have a confirmed appointment for this slot",
      });
    }

    // Atomically reserve one place in the slot.
    const slot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        doctorId,
        isActive: true,
        $expr: { $lt: ["$bookedCount", "$capacity"] },
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!slot) {
      return res.status(400).json({
        success: false,
        message: "Slot unavailable or fully booked",
      });
    }

    reservedSlotId = slot._id;

    // Create the daily queue counter if it doesn't exist.
    try {
      await QueueCounter.findOneAndUpdate(
        {
          doctorId,
          date: slot.date,
        },
        {
          $setOnInsert: {
            currentTokenNumber: 1,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: false,
        }
      );
    } catch (error) {
      // Another request may have created the same counter simultaneously.
      if (error.code !== 11000) throw error;
    }

    // Atomically assign the next token.
    const counter = await QueueCounter.findOneAndUpdate(
      {
        doctorId,
        date: slot.date,
      },
      {
        $inc: { lastTokenNumber: 1 },
      },
      { new: true }
    );
    allocatedTokenNumber = counter.lastTokenNumber;
    allocatedQueueDate = slot.date;

    const booking = await Booking.create({
      customerId: req.user._id,
      doctorId,
      slotId,
      appointmentDate: slot.date,
      tokenNumber: counter.lastTokenNumber,
      status: "confirmed",
    });

    bookingCreated = true;
    reservedSlotId = null;

    const bookingEvent = {
      bookingId: booking._id.toString(),
      doctorId: doctor._id.toString(),
      appointmentDate: booking.appointmentDate,
      tokenNumber: booking.tokenNumber,
      status: booking.status,
    };
    emitToDoctor(doctor._id, "bookingCreated", bookingEvent);
    emitToDoctor(doctor._id, "queueUpdated", {
      doctorId: doctor._id.toString(),
      date: booking.appointmentDate,
    });
    emitToRole("customer", "queueUpdated", { doctorId: doctor._id.toString(), date: booking.appointmentDate });
    emitToRole("admin", "bookingCreated", bookingEvent);
    emitToRole("customer", "slotUpdated", {
      doctorId: doctor._id.toString(),
      slotId: slot._id.toString(),
      date: slot.date,
      bookedCount: slot.bookedCount,
      capacity: slot.capacity,
      isActive: slot.isActive,
    });
    emitToUser(req.user._id, "bookingUpdated", bookingEvent);

    try {
      await createUserNotification({
        userId: req.user._id,
        title: "Appointment Confirmed",
        message: `Your appointment is confirmed. Token number: ${booking.tokenNumber}.`,
        type: "booking",
      });
      await createUserNotification({
        userId: doctor.userId,
        title: "New Appointment",
        message: `A new appointment was booked for ${booking.appointmentDate}, token #${booking.tokenNumber}.`,
        type: "booking",
      });
      await createRoleNotifications({
        role: "admin",
        title: "New Appointment",
        message: `A new appointment was booked for ${booking.appointmentDate}.`,
        type: "booking",
      });
    } catch (notificationError) {
      // A notification failure must not undo a confirmed booking or its slot.
      console.error("Appointment notification could not be saved:", notificationError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      booking,
    });
  } catch (error) {
    // Release reserved capacity if booking creation fails.
    if (reservedSlotId && !bookingCreated) {
      await Slot.updateOne(
        { _id: reservedSlotId, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }

    if (!bookingCreated && allocatedTokenNumber !== null) {
      await QueueCounter.updateOne(
        {
          doctorId: req.body.doctorId,
          date: allocatedQueueDate,
          lastTokenNumber: allocatedTokenNumber,
        },
        { $inc: { lastTokenNumber: -1 } }
      );
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have a confirmed appointment for this slot",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customerId: req.user._id,
    })
      .populate("doctorId", "name specialization clinicName")
      .populate("slotId", "startTime endTime")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
    })
      .populate("doctorId", "name specialization clinicName contactNumber")
      .populate("slotId", "date startTime endTime");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId: req.user._id,
        status: "confirmed",
      },
      {
        status: "cancelled",
      },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or already cancelled",
      });
    }

    const updatedSlot = await Slot.findOneAndUpdate(
      {
        _id: booking.slotId,
        bookedCount: { $gt: 0 },
      },
      {
        $inc: { bookedCount: -1 },
      },
      { new: true }
    );

    await syncQueueCounter(booking.doctorId, booking.appointmentDate);

    const cancellationEvent = {
      bookingId: booking._id.toString(),
      doctorId: booking.doctorId.toString(),
      appointmentDate: booking.appointmentDate,
      tokenNumber: booking.tokenNumber,
      status: booking.status,
    };
    emitToUser(req.user._id, "bookingCancelled", cancellationEvent);
    emitToDoctor(booking.doctorId, "bookingCancelled", cancellationEvent);
    emitToDoctor(booking.doctorId, "queueUpdated", {
      doctorId: booking.doctorId.toString(),
      date: booking.appointmentDate,
    });
    emitToRole("customer", "queueUpdated", { doctorId: booking.doctorId.toString(), date: booking.appointmentDate });
    emitToRole("admin", "bookingCancelled", cancellationEvent);
    emitToRole("customer", "slotUpdated", {
      doctorId: booking.doctorId.toString(),
      slotId: booking.slotId.toString(),
      date: booking.appointmentDate,
      bookedCount: updatedSlot?.bookedCount,
      capacity: updatedSlot?.capacity,
      isActive: updatedSlot?.isActive,
    });
    const doctor = await Doctor.findById(booking.doctorId).select("userId");
    if (doctor) {
      await createUserNotification({
        userId: doctor.userId,
        title: "Appointment Cancelled",
        message: `Appointment token #${booking.tokenNumber} on ${booking.appointmentDate} was cancelled.`,
        type: "cancellation",
      });
    }
    await createRoleNotifications({
      role: "admin",
      title: "Appointment Cancelled",
      message: `An appointment on ${booking.appointmentDate} was cancelled by a customer.`,
      type: "cancellation",
    });

    await createUserNotification({
      userId: req.user._id,
      title: "Appointment Cancelled",
      message: `Your appointment on ${booking.appointmentDate} was cancelled.`,
      type: "cancellation",
    });

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      unreadCount,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
      },
      {
        isRead: true,
      },
      {
        new: true,
      }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    emitToUser(req.user._id, "notificationUpdated", notification.toObject());

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const rescheduleBooking = async (req, res) => {
  try {
    const { slotId } = req.body;

    if (!slotId || !mongoose.Types.ObjectId.isValid(slotId)) {
      return res.status(400).json({
        success: false,
        message: "Valid slotId is required",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
      status: "confirmed",
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Confirmed booking not found",
      });
    }

    const oldAppointmentDate = booking.appointmentDate;

    if (booking.slotId.toString() === slotId) {
      return res.status(400).json({
        success: false,
        message: "You are already booked in this slot",
      });
    }

    const duplicateBooking = await Booking.exists({
      _id: { $ne: booking._id },
      customerId: req.user._id,
      slotId,
      status: "confirmed",
    });

    if (duplicateBooking) {
      return res.status(409).json({
        success: false,
        message: "You already have a confirmed appointment for this slot",
      });
    }

    const newSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        isActive: true,
        date: { $gte: new Date().toISOString().slice(0, 10) },
        $expr: { $lt: ["$bookedCount", "$capacity"] },
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!newSlot) {
      return res.status(400).json({
        success: false,
        message: "New slot is unavailable or fully booked",
      });
    }

    if (newSlot.doctorId.toString() !== booking.doctorId.toString()) {
      await Slot.findByIdAndUpdate(newSlot._id, {
        $inc: { bookedCount: -1 },
      });

      return res.status(400).json({
        success: false,
        message: "You can only reschedule with the same doctor",
      });
    }

    const oldSlot = await Slot.findOneAndUpdate(
      {
        _id: booking.slotId,
        bookedCount: { $gt: 0 },
      },
      { $inc: { bookedCount: -1 } },
      { new: true }
    );

    if (!oldSlot) {
      await Slot.findByIdAndUpdate(newSlot._id, {
        $inc: { bookedCount: -1 },
      });

      return res.status(500).json({
        success: false,
        message: "Could not release the previous slot",
      });
    }

    // Generate a token for the new date's queue
    let counter;

    try {
      counter = await QueueCounter.findOneAndUpdate(
        { doctorId: booking.doctorId, date: newSlot.date },
        {
          $inc: { lastTokenNumber: 1 },
          $setOnInsert: { currentTokenNumber: 1 },
        },
        { new: true, upsert: true }
      );
    } catch (error) {
      await Slot.findByIdAndUpdate(booking.slotId, {
        $inc: { bookedCount: 1 },
      });
      await Slot.findByIdAndUpdate(newSlot._id, {
        $inc: { bookedCount: -1 },
      });
      throw error;
    }

    booking.slotId = newSlot._id;
    booking.appointmentDate = newSlot.date;
    booking.tokenNumber = counter.lastTokenNumber;

    try {
      await booking.save();
    } catch (error) {
      if (error.code === 11000) {
        await Slot.updateOne(
          { _id: oldSlot._id },
          { $inc: { bookedCount: 1 } }
        );
        await Slot.updateOne(
          { _id: newSlot._id, bookedCount: { $gt: 0 } },
          { $inc: { bookedCount: -1 } }
        );
        await QueueCounter.updateOne(
          {
            doctorId: booking.doctorId,
            date: newSlot.date,
            lastTokenNumber: counter.lastTokenNumber,
          },
          { $inc: { lastTokenNumber: -1 } }
        );
        return res.status(409).json({
          success: false,
          message: "You already have a confirmed appointment for this slot",
        });
      }
      throw error;
    }

    await syncQueueCounter(booking.doctorId, oldAppointmentDate);
    await syncQueueCounter(booking.doctorId, newSlot.date);

    const rescheduleEvent = {
      bookingId: booking._id.toString(),
      doctorId: booking.doctorId.toString(),
      appointmentDate: booking.appointmentDate,
      previousAppointmentDate: oldAppointmentDate,
      tokenNumber: booking.tokenNumber,
      status: booking.status,
    };
    emitToUser(req.user._id, "bookingUpdated", rescheduleEvent);
    emitToDoctor(booking.doctorId, "bookingRescheduled", rescheduleEvent);
    emitToDoctor(booking.doctorId, "queueUpdated", { doctorId: booking.doctorId.toString(), date: oldAppointmentDate });
    emitToDoctor(booking.doctorId, "queueUpdated", { doctorId: booking.doctorId.toString(), date: newSlot.date });
    emitToRole("customer", "queueUpdated", { doctorId: booking.doctorId.toString(), date: oldAppointmentDate });
    emitToRole("customer", "queueUpdated", { doctorId: booking.doctorId.toString(), date: newSlot.date });
    emitToRole("admin", "bookingUpdated", rescheduleEvent);
    emitToRole("customer", "slotUpdated", {
      doctorId: booking.doctorId.toString(),
      slotId: oldSlot._id.toString(),
      date: oldAppointmentDate,
      bookedCount: oldSlot.bookedCount,
    });
    emitToRole("customer", "slotUpdated", {
      doctorId: booking.doctorId.toString(),
      slotId: newSlot._id.toString(),
      date: newSlot.date,
      bookedCount: newSlot.bookedCount,
      capacity: newSlot.capacity,
    });

    const doctor = await Doctor.findById(booking.doctorId).select("userId");
    if (doctor) {
      await createUserNotification({
        userId: doctor.userId,
        title: "Appointment Rescheduled",
        message: `Appointment token #${booking.tokenNumber} was moved to ${newSlot.date}.`,
        type: "booking",
      });
    }
    await createRoleNotifications({
      role: "admin",
      title: "Appointment Rescheduled",
      message: `An appointment was moved to ${newSlot.date}.`,
      type: "booking",
    });

    await createUserNotification({
      userId: req.user._id,
      title: "Appointment Rescheduled",
      message: `Your appointment has been moved to ${newSlot.date}. Your new queue token is ${booking.tokenNumber}.`,
      type: "booking",
    });

    return res.status(200).json({
      success: true,
      message: "Appointment rescheduled successfully",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyQueueStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      customerId: req.user._id,
    }).populate("doctorId", "name specialization clinicName");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const counter = await syncQueueCounter(
      booking.doctorId._id,
      booking.appointmentDate
    );

    if (!counter) {
      return res.status(404).json({
        success: false,
        message: "Queue information not found",
      });
    }

    let peopleAhead = 0;

    if (booking.status === "confirmed") {
      peopleAhead = await Booking.countDocuments({
        doctorId: booking.doctorId._id,
        appointmentDate: booking.appointmentDate,
        status: "confirmed",
        tokenNumber: {
          $gte: counter.currentTokenNumber,
          $lt: booking.tokenNumber,
        },
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const isFutureAppointment = booking.appointmentDate > today;
    let queueState = booking.status;

    if (booking.status === "confirmed") {
      if (isFutureAppointment) {
        queueState = "scheduled";
      } else if (booking.appointmentDate < today) {
        queueState = "past";
      } else if (booking.tokenNumber === counter.currentTokenNumber) {
        queueState = "your_turn";
      } else if (booking.tokenNumber < counter.currentTokenNumber) {
        queueState = "turn_passed";
      } else {
        queueState = "waiting";
      }
    }

    return res.status(200).json({
      success: true,
      queue: {
        bookingId: booking._id,
        doctor: booking.doctorId,
        appointmentDate: booking.appointmentDate,
        appointmentStatus: booking.status,
        queueState,
        tokenNumber: booking.tokenNumber,
        currentTokenNumber: counter.currentTokenNumber,
        peopleAhead,
        isFutureAppointment,
        isYourTurn: queueState === "your_turn",
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

