import type { RequestHandler } from "express";
import { sendSuccess } from "../../utils/response";
import * as eventService from "./event.service";

export const createEvent: RequestHandler = async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user!.id);
  sendSuccess(res, 201, "Event created successfully", event);
};

export const getAllEvents: RequestHandler = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const events = await eventService.getAllEvents(search);
  sendSuccess(res, 200, "Events retrieved successfully", events);
};

export const getEventById: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);
  const event = await eventService.getEventById(eventId);
  sendSuccess(res, 200, "Event retrieved successfully", event);
};

export const updateEvent: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);
  const updatedEvent = await eventService.updateEvent(
    eventId,
    req.body,
    req.user!,
  );
  sendSuccess(res, 200, "Event updated successfully", updatedEvent);
};

export const deleteEvent: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);
  await eventService.deleteEvent(eventId, req.user!);
  sendSuccess(res, 200, "Event deleted successfully", null);
};
