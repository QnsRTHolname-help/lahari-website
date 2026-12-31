import type { AdminClient } from "./admin-client";
import { sampleClient } from "./sample-client";

// To use the real API, change this to apiClient from ./api-client.
export const client: AdminClient = sampleClient;
