import { ERRORS, RequestError } from "@utils/error";
import { err, ok, Result } from "neverthrow";

export enum Category {
  Politics = "politics",
  Defence = "defence",
  Economy = "economy",
  Environment = "environment",
  Education = "education",
  Health = "health",
  Tourism = "tourism",
  Culture = "culture",
}

const mapping: Record<string, Category> = {
    politics: Category.Politics,
    defence: Category.Defence,
    economy: Category.Economy,
    environment: Category.Environment,
    education: Category.Education,
    health: Category.Health,
    tourism: Category.Tourism,
    culture: Category.Culture,
};

export function toCategory(value: string): Result<Category, RequestError>  {
  const normalized = value.trim().toLowerCase();

  if (normalized === '' || !Object.keys(mapping).includes(normalized)) {
    return err(ERRORS.INVALID_CATEGORY)
  }

  return ok(mapping[normalized]);
}