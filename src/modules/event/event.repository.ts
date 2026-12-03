import type { PoolClient } from "pg";
import { query } from "../../config/db";
import type { CreateEventInput } from "./event.validation";

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRow {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

interface EventJoinOrganizerRow extends EventRow {
  org_id: number;
  org_name: string;
  org_email: string;
}

const EVENT_COLUMNS = `
  id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id,
  created_at, updated_at
`;

const escapeLikePattern = (value: string): string => {
  return value.replace(/[\\%_]/g, "\\$&");
};

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number,
): Promise<EventRow> => {
  const result = await query<EventRow>(
    `INSERT INTO events (
       title, description, category, date, location,
       total_seats, available_seats, price, organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.total_seats,
      input.price.toFixed(2),
      organizerId,
    ],
  );

  return result.rows[0];
};

export const findAllEvents = async (search?: string): Promise<EventRow[]> => {
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
    const result = await query<EventRow>(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await query<EventRow>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
};

export const findEventWithOrganizerById = async (
  eventId: number,
): Promise<EventWithOrganizer | null> => {
  const result = await query<EventJoinOrganizerRow>(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS org_id, u.name AS org_name, u.email AS org_email
     FROM events e
     INNER JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId],
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.org_id,
      name: row.org_name,
      email: row.org_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const findEventByIdForUpdate = async (
  client: PoolClient,
  eventId: number,
): Promise<EventRow | null> => {
  const result = await client.query<EventRow>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE id = $1
     FOR UPDATE`,
    [eventId],
  );

  return result.rows[0] ?? null;
};

export const countConfirmedTicketsSold = async (
  client: PoolClient,
  eventId: number,
): Promise<number> => {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );

  return result.rows[0].sold;
};

export const updateEventById = async (
  client: PoolClient,
  eventId: number,
  fields: Record<string, unknown>,
): Promise<EventRow> => {
  const entries = Object.entries(fields);
  const setClauses = entries.map(([column], index) => `${column} = $${index + 1}`);
  setClauses.push("updated_at = NOW()");

  const values = entries.map(([, value]) => value);
  values.push(eventId);

  const result = await client.query<EventRow>(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${values.length}
     RETURNING ${EVENT_COLUMNS}`,
    values,
  );

  return result.rows[0];
};

export const hasConfirmedBookings = async (
  client: PoolClient,
  eventId: number,
): Promise<boolean> => {
  const result = await client.query<{ has_confirmed: boolean }>(
    `SELECT EXISTS(
       SELECT 1
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
     ) AS has_confirmed`,
    [eventId],
  );

  return result.rows[0].has_confirmed;
};

export const deleteEventById = async (
  client: PoolClient,
  eventId: number,
): Promise<void> => {
  await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);
};
