import { DriverProfile } from "./driver-assignment";

export const localFallbackDrivers: DriverProfile[] = [
  {
    id: "local-driver-1",
    name: "Doorin5 Driver",
    status: "active",
    available: true,
    activeJobs: 1,
  },
  {
    id: "local-driver-2",
    name: "Backup rider",
    status: "approved",
    available: true,
    activeJobs: 0,
  },
];
