import {
  type PagesCommsContext,
  handleCorsPreflight,
  jsonResponse,
  authenticateCommsRequest,
  getCommsGatewayStatus,
} from '../../_lib/edgeComms';

export async function onRequest(context: PagesCommsContext): Promise<Response> {
  const { request, env } = context;
  const cors = handleCorsPreflight(request, env);
  if (cors.response) return cors.response;

  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.corsOrigin);
  }

  const authResult = await authenticateCommsRequest(request, env, cors.corsOrigin, false);
  if (authResult.errorResponse) return authResult.errorResponse;

  return jsonResponse(getCommsGatewayStatus(env), 200, cors.corsOrigin);
}
