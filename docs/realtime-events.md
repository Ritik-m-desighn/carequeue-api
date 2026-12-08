# CareQueue real-time event contract

The web app and future mobile clients use Socket.IO for server-to-client updates. REST APIs remain the only way to create or change bookings, slots, leave requests, and notification read state.

## Connect

Connect to the backend origin with `auth: { token: "<JWT>" }`. The server verifies the JWT and confirms that the account still exists and is active. Clients cannot choose or join rooms themselves:

- Every client joins its own `user:<userId>` room and its verified `role:<role>` room.
- Doctors also join the room for their own doctor profile.
- The server sends data only to those derived rooms.

## Events sent by the server

| Event | Recipients | Purpose |
|---|---|---|
| `notificationCreated` | Notification owner | A saved notification is ready to display. Payload is the notification document. |
| `notificationUpdated` | Notification owner | A notification was marked read. |
| `notificationsReadAll` | Notification owner | All of that user's notifications were marked read. |
| `bookingCreated` | Owning doctor, admins | A new confirmed appointment was persisted. Payload contains booking ID, doctor ID, date, token, and status. |
| `bookingUpdated` | Customer, admins | A booking was created or rescheduled. |
| `bookingCancelled` | Customer, owning doctor, admins | A booking was cancelled. |
| `bookingRescheduled` | Owning doctor | A booking moved to a different slot/date. |
| `bookingStatusUpdated` | Customer, owning doctor, admins | A visit was marked completed or no-show. |
| `queueUpdated` | Owning doctor, customers | Queue state changed for a doctor/date. Payload contains doctor ID and date, not patient details. |
| `slotUpdated` | Customers, owning doctor, admins | Availability or capacity changed for a slot. |
| `leaveRequested` | Admins | A doctor submitted a leave request. |
| `leaveStatusUpdated` | Doctor, admins | A leave request was approved or rejected. |

Customers receive their own booking notifications and non-identifying availability/queue changes. Doctor queue rooms are scoped to the authenticated doctor's profile. Admin events omit customer names and contact details.
