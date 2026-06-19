import { assignDriver, DriverProfile } from "../driver-assignment";
import { localFallbackDrivers } from "../local-fallback-drivers";
import { findLocalFallbackOrder } from "../local-fallback-store";

export function assignLocalFallbackDriver(input: { orderId?: string; driver?: Partial<DriverProfile> }) {
  const order = findLocalFallbackOrder(input.orderId ?? "local-1001");
  const defaultDriver = localFallbackDrivers[0];
  const driver = { ...defaultDriver, ...input.driver };
  return assignDriver(order, driver);
}
