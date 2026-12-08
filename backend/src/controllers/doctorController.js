import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import Slot from "../models/Slot.js";
import Booking from "../models/Booking.js";
import LeaveRequest from "../models/LeaveRequest.js";
import { syncQueueCounter } from "../utils/queue.js";
import { createRoleNotifications, createUserNotification } from "../services/notificationService.js";
import { emitToDoctor, emitToRole, emitToUser } from "../config/socket.js";

export const getAllAvailableDoctors = async (req, res) => {
  try {
    const activeDoctorUsers = await User.find({
      role: "doctor",
      isActive: true,
    }).select("_id");

    const activeUserIds = activeDoctorUsers.map((user) => user._id);

    const doctors = await Doctor.find({
      isAvailable: true,
      userId: { $in: activeUserIds },
    })
      .select("name specialization clinicName contactNumber")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getDoctorDetails = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .select("name specialization clinicName contactNumber isAvailable userId");

    if (!doctor || !doctor.isAvailable) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or unavailable",
      });
    }

    const user = await User.findOne({
      _id: doctor.userId,
      role: "doctor",
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or unavailable",
      });
    }

    return res.status(200).json({
      success: true,
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        clinicName: doctor.clinicName,
        contactNumber: doctor.contactNumber,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getDoctorSlots = async (req, res) => {
  try {
    const { date } = req.query;

    const doctor = await Doctor.findById(req.params.id);

    if (!doctor || !doctor.isAvailable) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or unavailable",
      });
    }

    const user = await User.findOne({
      _id: doctor.userId,
      role: "doctor",
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or unavailable",
      });
    }

    const filter = {
      doctorId: doctor._id,
      isActive: true,
      $expr: { $lt: ["$bookedCount", "$capacity"] },
    };

    if (date) {
      filter.date = date;
    } else {
      filter.date = { $gte: new Date().toISOString().slice(0, 10) };
    }

    const slots = await Slot.find(filter)
      .select("date startTime endTime capacity bookedCount")
      .sort({ date: 1, startTime: 1 });

    return res.status(200).json({
      success: true,
      count: slots.length,
      slots,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyDoctorProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      userId: req.user._id,
    }).select("-__v");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMySlots = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor profile not found" });

    const slots = await Slot.find({ doctorId: doctor._id }).sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, count: slots.length, slots });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createMySlot = async (req, res) => {
  try {
    const { date, startTime, endTime, capacity } = req.body;
    if (!date || !startTime || !endTime || capacity === undefined) {
      return res.status(400).json({ success: false, message: "Date, start time, end time and capacity are required" });
    }
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date || date < new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({ success: false, message: "Choose a valid date from today onwards" });
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || startTime >= endTime) {
      return res.status(400).json({ success: false, message: "End time must be after a valid start time" });
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({ success: false, message: "Capacity must be a positive whole number" });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor profile not found" });
    const slot = await Slot.create({ doctorId: doctor._id, date, startTime, endTime, capacity });
    const slotEvent = { doctorId: doctor._id.toString(), slotId: slot._id.toString(), date, bookedCount: slot.bookedCount, capacity: slot.capacity, isActive: slot.isActive };
    emitToDoctor(doctor._id, "slotUpdated", slotEvent);
    emitToRole("customer", "slotUpdated", slotEvent);
    emitToRole("admin", "slotUpdated", slotEvent);
    return res.status(201).json({ success: true, message: "Appointment slot created successfully", slot });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A slot with this start time already exists on that date" });
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMySlot = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor profile not found" });

    const slot = await Slot.findOne({ _id: req.params.id, doctorId: doctor._id });
    if (!slot) return res.status(404).json({ success: false, message: "Appointment slot not found" });
    const { startTime, endTime, capacity, isActive } = req.body;

    if (startTime !== undefined) slot.startTime = startTime;
    if (endTime !== undefined) slot.endTime = endTime;
    if (capacity !== undefined) {
      if (!Number.isInteger(capacity) || capacity < slot.bookedCount || capacity < 1) {
        return res.status(400).json({ success: false, message: `Capacity cannot be less than current bookings (${slot.bookedCount})` });
      }
      slot.capacity = capacity;
    }
    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") return res.status(400).json({ success: false, message: "isActive must be true or false" });
      slot.isActive = isActive;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime) || slot.startTime >= slot.endTime) {
      return res.status(400).json({ success: false, message: "End time must be after a valid start time" });
    }
    await slot.save();
    const slotEvent = { doctorId: doctor._id.toString(), slotId: slot._id.toString(), date: slot.date, bookedCount: slot.bookedCount, capacity: slot.capacity, isActive: slot.isActive };
    emitToDoctor(doctor._id, "slotUpdated", slotEvent);
    emitToRole("customer", "slotUpdated", slotEvent);
    emitToRole("admin", "slotUpdated", slotEvent);
    return res.status(200).json({ success: true, message: "Appointment slot updated successfully", slot });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A slot with this start time already exists on that date" });
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyAppointments = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const bookings = await Booking.find({
      doctorId: doctor._id,
    })
      .populate("customerId", "name email")
      .populate("slotId", "startTime endTime")
      .sort({ appointmentDate: 1, tokenNumber: 1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      appointments: bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["completed", "no_show"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be completed or no_show",
      });
    }

    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      doctorId: doctor._id,
      status: "confirmed",
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Confirmed appointment not found",
      });
    }

    if (booking.appointmentDate > new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({
        success: false,
        message: "This appointment has not reached its date yet",
      });
    }

    const counter = await syncQueueCounter(doctor._id, booking.appointmentDate);

    if (!counter || counter.currentTokenNumber !== booking.tokenNumber) {
      return res.status(400).json({
        success: false,
        message: "This appointment is not the current queue turn",
      });
    }

    // Update only if the booking is still confirmed
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: "confirmed",
      },
      { status },
      { new: true }
    );

    if (!updatedBooking) {
      return res.status(409).json({
        success: false,
        message: "Appointment status was already changed",
      });
    }

    const updatedCounter = await syncQueueCounter(
      doctor._id,
      booking.appointmentDate,
      booking.tokenNumber + 1
    );

    const customer = await User.findById(updatedBooking.customerId).select("_id");
    if (customer) {
      await createUserNotification({
        userId: customer._id,
        title: status === "completed" ? "Visit Completed" : "Marked as No-show",
        message: `Your appointment on ${updatedBooking.appointmentDate} was marked ${status === "completed" ? "completed" : "no-show"}.`,
        type: "general",
      });
    }

    const statusEvent = {
      bookingId: updatedBooking._id.toString(),
      doctorId: doctor._id.toString(),
      appointmentDate: updatedBooking.appointmentDate,
      tokenNumber: updatedBooking.tokenNumber,
      status: updatedBooking.status,
      currentTokenNumber: updatedCounter?.currentTokenNumber ?? counter.currentTokenNumber,
    };
    if (customer) emitToUser(customer._id, "bookingStatusUpdated", statusEvent);
    emitToDoctor(doctor._id, "bookingStatusUpdated", statusEvent);
    emitToDoctor(doctor._id, "queueUpdated", { doctorId: doctor._id.toString(), date: booking.appointmentDate });
    emitToRole("customer", "queueUpdated", { doctorId: doctor._id.toString(), date: booking.appointmentDate });
    emitToRole("admin", "bookingStatusUpdated", statusEvent);
    await createRoleNotifications({
      role: "admin",
      title: status === "completed" ? "Visit Completed" : "Appointment Marked No-show",
      message: `An appointment on ${updatedBooking.appointmentDate} was marked ${status === "completed" ? "completed" : "no-show"}.`,
      type: "general",
    });

    return res.status(200).json({
      success: true,
      message: "Appointment updated and queue advanced",
      booking: updatedBooking,
      currentTokenNumber: updatedCounter?.currentTokenNumber ?? counter.currentTokenNumber,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyQueue = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const date =
      req.query.date || new Date().toISOString().slice(0, 10);

    const [queue, counter] = await Promise.all([
      Booking.find({
        doctorId: doctor._id,
        appointmentDate: date,
        status: "confirmed",
      })
        .populate("customerId", "name email")
        .populate("slotId", "startTime endTime")
        .sort({ tokenNumber: 1 }),

      syncQueueCounter(doctor._id, date),
    ]);

    return res.status(200).json({
      success: true,
      date,
      currentTokenNumber: counter?.currentTokenNumber || 1,
      totalWaiting: queue.length,
      queue,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const requestLeave = async (req, res) => {
  try {
    const { startDate, endDate, reason } = req.body;

    if (!startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: "Start date, end date and reason are required",
      });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endDate) ||
      startDate > endDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave dates",
      });
    }

    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const leave = await LeaveRequest.create({
      doctorId: doctor._id,
      startDate,
      endDate,
      reason,
    });

    await createRoleNotifications({
      role: "admin",
      title: "Doctor Leave Request",
      message: `A doctor submitted a leave request from ${startDate} to ${endDate}.`,
      type: "leave",
    });
    emitToUser(req.user._id, "leaveStatusUpdated", { leaveId: leave._id.toString(), status: leave.status, startDate, endDate });
    emitToRole("admin", "leaveRequested", { leaveId: leave._id.toString(), doctorId: doctor._id.toString(), startDate, endDate, status: leave.status });

    return res.status(201).json({
      success: true,
      message: "Leave request submitted successfully",
      leave,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyLeaveRequests = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const leaves = await LeaveRequest.find({
      doctorId: doctor._id,
    })
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getDoctorDashboard = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const today = new Date().toISOString().slice(0, 10);

    const [
      totalAppointments,
      todayAppointments,
      upcomingAppointments,
      completedAppointments,
      cancelledAppointments,
      pendingLeaves,
    ] = await Promise.all([
      Booking.countDocuments({ doctorId: doctor._id }),
      Booking.countDocuments({
        doctorId: doctor._id,
        appointmentDate: today,
      }),
      Booking.countDocuments({
        doctorId: doctor._id,
        appointmentDate: { $gt: today },
        status: "confirmed",
      }),
      Booking.countDocuments({
        doctorId: doctor._id,
        status: "completed",
      }),
      Booking.countDocuments({
        doctorId: doctor._id,
        status: "cancelled",
      }),
      LeaveRequest.countDocuments({
        doctorId: doctor._id,
        status: "pending",
      }),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalAppointments,
        todayAppointments,
        upcomingAppointments,
        completedAppointments,
        cancelledAppointments,
        pendingLeaves,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateMyDoctorProfile = async (req, res) => {
  try {
    const { name, specialization, contactNumber, clinicName } = req.body;

    const doctor = await Doctor.findOne({ userId: req.user._id });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      doctor.name = name.trim();

      // Keep the linked login account name in sync
      await User.findByIdAndUpdate(req.user._id, {
        name: name.trim(),
      });
    }

    if (specialization !== undefined) doctor.specialization = specialization.trim();
    if (contactNumber !== undefined) doctor.contactNumber = contactNumber.trim();
    if (clinicName !== undefined) doctor.clinicName = clinicName.trim();

    await doctor.save();

    return res.status(200).json({
      success: true,
      message: "Doctor profile updated successfully",
      doctor,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

