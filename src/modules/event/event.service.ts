import { withTransaction } from "../../config/db";
import type { JwtUserPayload } from "../../types/express";
import { AppError } from "../../utils/app-error";
import * as eventRepository from "./event.repository";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number,
) => {
  return eventRepository.createEvent(input, organizerId);
};

export const getAllEvents = async (search?: string) => {
  return eventRepository.findAllEvents(search);
};

export const getEventById = async (eventId: number) => {
  const event = await eventRepository.findEventWithOrganizerById(eventId);
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  return event;
};

export const updateEvent = async (
  eventId: number,
  input: UpdateEventInput,
  user: JwtUserPayload,
) => {
  return withTransaction(async (client) => {
    const existingEvent = await eventRepository.findEventByIdForUpdate(
      client,
      eventId,
    );

    if (!existingEvent) {
      throw new AppError("Event not found", 404);
    }

    if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
      throw new AppError(
        "Forbidden: You are not allowed to update this event",
        403,
      );
    }

    const updateFields: Record<string, unknown> = {};

    if (input.title !== undefined) updateFields.title = input.title;
    if (input.description !== undefined)
      updateFields.description = input.description;
    if (input.category !== undefined) updateFields.category = input.category;
    if (input.date !== undefined) updateFields.date = input.date;
    if (input.location !== undefined) updateFields.location = input.location;
    if (input.price !== undefined) updateFields.price = input.price.toFixed(2);

    if (input.total_seats !== undefined) {
      const soldTickets = await eventRepository.countConfirmedTicketsSold(
        client,
        eventId,
      );
      const newAvailableSeats = input.total_seats - soldTickets;

      if (newAvailableSeats < 0) {
        throw new AppError(
          `total_seats cannot be lower than confirmed tickets already sold (${soldTickets})`,
          400,
        );
      }

      updateFields.total_seats = input.total_seats;
      updateFields.available_seats = newAvailableSeats;
    }

    return eventRepository.updateEventById(client, eventId, updateFields);
  });
};

export const deleteEvent = async (eventId: number, user: JwtUserPayload) => {
  return withTransaction(async (client) => {
    const existingEvent = await eventRepository.findEventByIdForUpdate(
      client,
      eventId,
    );

    if (!existingEvent) {
      throw new AppError("Event not found", 404);
    }

    if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
      throw new AppError(
        "Forbidden: You are not allowed to delete this event",
        403,
      );
    }

    const hasConfirmed = await eventRepository.hasConfirmedBookings(
      client,
      eventId,
    );

    if (hasConfirmed) {
      throw new AppError(
        "Cannot delete event with confirmed bookings",
        400,
      );
    }

    await eventRepository.deleteEventById(client, eventId);
  });
};
