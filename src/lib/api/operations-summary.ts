import { getOperationsSummary } from "../operations-board";
import { localFallbackSeedOrders } from "../local-fallback-store";
import { DriverProfile } from "../driver-assignment";

const localDrivers: DriverProfile[] = [
  {
    id: "local-driver-1",
    name: "Doorin5 Driver",
    status: "active",
    available: true,
    activeJobs: 1,
  },
];

export function operationsSummaryResponse() {
  return getOperationsSummary(localFallbackSeedOrders, localDrivers);
}
