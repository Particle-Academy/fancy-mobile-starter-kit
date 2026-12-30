import { api } from "./index";

export type RepairStatus = "new" | "planned" | "done";

export interface Repair {
  id: string;
  title: string;
  room: string;
  details: string;
  status: RepairStatus;
  urgent: boolean;
  /** Days as "2026-05-04". */
  reportedOn: string;
  visitOn: string | null;
}

export interface NewRepair {
  title: string;
  room: string;
  details: string;
  email: string;
  urgent: boolean;
}

const one = (id: string) => `/repairs/${encodeURIComponent(id)}`;

export const listRepairs = () => api.get<Repair[]>("/repairs");
export const getRepair = (id: string) => api.get<Repair>(one(id));
export const finishRepair = (id: string) => api.patch<Repair>(one(id), { status: "done" });
export const deleteRepair = (id: string) => api.delete(one(id));

/** `key` stays the same when the same report is sent again, so the server can keep one of the two. */
export const sendRepair = (repair: NewRepair, key: string) => api.post<Repair>("/repairs", repair, { "Idempotency-Key": key });
