/**
 * @fileoverview Inngest Client Singleton for StatBook
 * Initializes the Inngest client with app ID and event key.
 *
 * @module lib/inngest/client
 */

import { Inngest } from "inngest";

/**
 * Singleton Inngest client instance.
 * Used across all background job definitions.
 *
 * @type {import("inngest").Inngest}
 */
export const inngest = new Inngest({
  id: "statbook",
  name: "StatBook",
  eventKey: process.env.INNGEST_EVENT_KEY,
});