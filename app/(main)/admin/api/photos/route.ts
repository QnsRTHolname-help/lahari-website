import { adminRoute, reply } from "../../../../../site/lib/admin/route";
import { savePhoto } from "../../../../../site/lib/admin/uploads";

export const POST = adminRoute(async ({ request, media }) => reply({ photo: await savePhoto(media, request) }, 201));
