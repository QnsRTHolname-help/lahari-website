import type { AdminClient } from "./admin-client";
import { apiClient } from "./api-client";

// The one place the screens get their data from.
export const client: AdminClient = apiClient;
