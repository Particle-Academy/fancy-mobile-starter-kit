import type { NewRepair } from "@/api/repairs";
import { labels } from "@/labels";

export type Field = "title" | "room" | "details" | "email";
export type FieldErrors = Partial<Record<Field, string>>;

/** The order on the screen: the first one that is wrong gets the cursor. */
export const FIELDS: Field[] = ["title", "room", "details", "email"];

export const EMPTY: NewRepair = { title: "", room: "", details: "", email: "", urgent: false };

/** What the phone can check by itself. The server checks again: it has the last word. */
export function check(report: NewRepair): FieldErrors {
  const errors: FieldErrors = {};
  if (!report.title.trim()) errors.title = labels.report.needTitle;
  if (!report.room.trim()) errors.room = labels.report.needRoom;
  if (!report.details.trim()) errors.details = labels.report.needDetails;
  if (report.email.trim() && !/^[^\s@]+@[^\s@]+[.][^\s@]+$/.test(report.email.trim())) errors.email = labels.report.badEmail;
  return errors;
}

/** The server's words at our fields, and its words about anything else together. */
export function fromServer(fields: Record<string, string>): { errors: FieldErrors; rest: string } {
  const errors: FieldErrors = {};
  const rest: string[] = [];
  for (const [name, words] of Object.entries(fields)) {
    const field = FIELDS.find((f) => f === name);
    if (field) errors[field] = words;
    else rest.push(words);
  }
  return { errors, rest: rest.join(" ") };
}

/** Marks one report as it was written, so that sending it twice does not make two. */
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
