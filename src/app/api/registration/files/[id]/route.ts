// GET /api/registration/files/<id>: "View" opens the applicant's own file in a new tab (KAN-320).
// Every click asks the backend for a fresh link that works for 5 minutes.
import { openDocument } from '@/lib/registration/open-document';

type Context = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Context): Promise<Response> {
  return openDocument(req, (await params).id);
}
