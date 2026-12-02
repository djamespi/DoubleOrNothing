const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "apikey, content-type, x-checkpoint-token",
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Cache-Control": "no-store"
};
const url = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

async function hashToken(token: string) {
    const bytes = new TextEncoder().encode(token);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "GET" && request.method !== "PUT") {
        return new Response(null, { status: 405, headers });
    }

    // The random browser token authorizes access to one checkpoint. Only its hash is stored.
    const token = request.headers.get("X-Checkpoint-Token");
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 401, headers });
    if (!url || !serviceKey) return new Response(null, { status: 503, headers });

    const slot = await hashToken(token);
    const databaseHeaders = {
        apikey: serviceKey,
        Authorization: "Bearer " + serviceKey,
        "Content-Type": "application/json"
    };
    try {
        if (request.method === "GET") {
            const endpoint = new URL("/rest/v1/game_checkpoints", url);
            endpoint.searchParams.set("slot_hash", "eq." + slot);
            endpoint.searchParams.set("select", "revision,snapshot");
            endpoint.searchParams.set("limit", "1");
            const result = await fetch(endpoint, { headers: databaseHeaders });
            if (!result.ok) return new Response(null, { status: 503, headers });
            const [checkpoint] = await result.json();
            return Response.json(checkpoint ?? null, { headers });
        }

        const content = await request.text();
        if (new TextEncoder().encode(content).byteLength > 65536) {
            return new Response(null, { status: 413, headers });
        }
        let checkpoint;
        try {
            checkpoint = JSON.parse(content);
        } catch {
            return new Response(null, { status: 400, headers });
        }
        const { revision, snapshot } = checkpoint ?? {};
        if (!Number.isSafeInteger(revision) || revision <= 0 || snapshot?.version !== 1 ||
            !Number.isInteger(snapshot.night) || snapshot.night < 1 || snapshot.night > 5) {
            return new Response(null, { status: 400, headers });
        }

        const result = await fetch(new URL("/rest/v1/rpc/save_game_checkpoint", url), {
            method: "POST",
            headers: databaseHeaders,
            body: JSON.stringify({ p_slot_hash: slot, p_revision: revision, p_snapshot: snapshot })
        });
        return new Response(null, { status: result.ok ? 204 : 503, headers });
    } catch {
        return new Response(null, { status: 503, headers });
    }
});
