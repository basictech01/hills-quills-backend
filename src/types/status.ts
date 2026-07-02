import { ERRORS, RequestError } from "@utils/error";
import { err, ok, Result } from "neverthrow";

export enum Status {
  Draft = "draft",
  Pending = "pending",
  Approved = "approved",
  Rejected = "rejected",
}

const mapping: Record<string, Status> = {
    draft: Status.Draft,
    pending: Status.Pending,
    approved: Status.Approved,
    rejected: Status.Rejected,
};

export function toStatus(value: string): Result<Status, RequestError> {
  const normalized = value.trim().toLowerCase();

  if (normalized === '' || !Object.keys(mapping).includes(normalized)) {
    return err(ERRORS.INVALID_STATUS);
  }

  return ok(mapping[normalized]);
}
