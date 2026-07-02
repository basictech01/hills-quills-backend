// regions
import { err, ok, Result } from "neverthrow";
import { ERRORS, RequestError } from "@utils/error";
import createLogger from "@utils/logger";

const logger = createLogger('@region');

export enum Region {
  Almora = "Almora",
  Bageshwar = "Bageshwar",
  Chamoli = "Chamoli",
  Champawat = "Champawat",
  Dehradun = "Dehradun",
  Haridwar = "Haridwar",
  Nainital = "Nainital",
  PauriGarhwal = "Pauri Garhwal",
  Pithoragarh = "Pithoragarh",
  Rudraprayag = "Rudraprayag",
  TehriGarhwal = "Tehri Garhwal",
  UdhamSinghNagar = "Udham Singh Nagar",
  Uttarkashi = "Uttarkashi",
}

const mapping: Record<string, Region> = {
    almora: Region.Almora,
    bageshwar: Region.Bageshwar,
    chamoli: Region.Chamoli,
    champawat: Region.Champawat,
    dehradun: Region.Dehradun,
    haridwar: Region.Haridwar,
    nainital: Region.Nainital,
    paurigarhwal: Region.PauriGarhwal,
    pithoragarh: Region.Pithoragarh,
    rudraprayag: Region.Rudraprayag,
    tehrigarhwal: Region.TehriGarhwal,
    udhamsinghnagar: Region.UdhamSinghNagar,
    uttarkashi: Region.Uttarkashi,
  };

export function toRegion(value: string): Result<Region, RequestError> {
  var normalized = value.trim().toLowerCase();
  normalized = normalized.replace(/\s+/g, "");
  logger.error(`Normalized region: ${normalized} value ${value} `);

  if (normalized === '' || !Object.keys(mapping).includes(normalized)) {
    return err(ERRORS.INVALID_REGION);
  }

  return ok(mapping[normalized]);
}