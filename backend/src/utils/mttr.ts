import { ApiError } from "./apiError";

export const calculateMttrMinutes = (incidentStartTime: Date, incidentEndTime: Date): number => {
  if (Number.isNaN(incidentStartTime.getTime()) || Number.isNaN(incidentEndTime.getTime())) {
    throw new ApiError(400, "Incident start and end times must be valid dates");
  }

  if (incidentEndTime <= incidentStartTime) {
    throw new ApiError(400, "Incident end time must be after incident start time");
  }

  const minutes = Math.ceil((incidentEndTime.getTime() - incidentStartTime.getTime()) / 60_000);

  if (minutes <= 0) {
    throw new ApiError(400, "MTTR must be positive");
  }

  return minutes;
};
