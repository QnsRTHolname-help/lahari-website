import { adminRoute, reply } from "../../../../lib/admin/route";
import { savePhoto } from "../../../../lib/admin/uploads";

export const POST = adminRoute(async ({ request, media }) => reply({ photo: await savePhoto(media, request) }, 201));
