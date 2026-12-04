import worker from "../../worker.js";

export default {
    fetch(request, env, ctx) {
        if (!["POST", "OPTIONS"].includes(request.method) || new URL(request.url).pathname !== "/api/documents/verify") {
            return Response.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
        }
        return worker.fetch(request, env, ctx);
    },
    queue: worker.queue,
};
