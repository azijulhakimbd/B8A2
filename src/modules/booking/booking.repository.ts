import type { PoolClient } from "pg";
import { query } from "../../config/db";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface UserBookingView {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

interface BookingJoinEventRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  ev_id: number;
  ev_title: string;
  ev_date: Date;
  ev_location: string;
}

const BOOKING_COLUMNS = `
  id, event_id, attendee_id, tickets_booked,
  total_price, status, created_at, updated_at
`;

export const createBooking = async (
  client: PoolClient,
  data: {
    eventId: number;
    attendeeId: number;
    ticketsBooked: number;
    totalPrice: string;
  },
): Promise<BookingRow> => {
  const result = await client.query<BookingRow>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING ${BOOKING_COLUMNS}`,
    [data.eventId, data.attendeeId, data.ticketsBooked, data.totalPrice],
  );

  return result.rows[0];
};

export const adjustEventAvailableSeats = async (
  client: PoolClient,
  eventId: number,
  delta: number,
): Promise<void> => {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats + $1,
         updated_at = NOW()
     WHERE id = $2`,
    [delta, eventId],
  );
};

export const findBookingsByAttendeeId = async (
  attendeeId: number,
): Promise<UserBookingView[]> => {
  const result = await query<BookingJoinEventRow>(
    `SELECT
       b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS ev_id, e.title AS ev_title, e.date AS ev_date, e.location AS ev_location
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.ev_id,
      title: row.ev_title,
      date: row.ev_date,
      location: row.ev_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const findBookingByIdForUpdate = async (
  client: PoolClient,
  bookingId: number,
): Promise<BookingRow | null> => {
  const result = await client.query<BookingRow>(
    `SELECT ${BOOKING_COLUMNS}
     FROM bookings
     WHERE id = $1
     FOR UPDATE`,
    [bookingId],
  );

  return result.rows[0] ?? null;
};

export const markBookingCancelled = async (
  client: PoolClient,
  bookingId: number,
): Promise<BookingRow> => {
  const result = await client.query<BookingRow>(
    `UPDATE bookings
     SET status = 'cancelled',
         updated_at = NOW()
     WHERE id = $1
     RETURNING ${BOOKING_COLUMNS}`,
    [bookingId],
  );

  return result.rows[0];
};
