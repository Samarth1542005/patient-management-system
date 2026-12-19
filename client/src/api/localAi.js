// Keep AI traffic separate from the configurable hosted application API.
// Use fetch so a redirect can never forward an upload to another destination.
export async function localAi(path, payload) {
  const api = new URL(import.meta.env.VITE_API_URL || "http://localhost:8000/api");
  const local = ["localhost", "127.0.0.1"];
  if (!local.includes(location.hostname) || !local.includes(api.hostname) ||
      api.protocol !== "http:" || api.pathname.replace(/\/$/, "") !== "/api") {
    throw new Error("Use the local MediCare app and API on this Mac to analyze this information.");
  }
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Please sign in again.");
  let response;
  try {
    const origin = import.meta.env.DEV ? location.origin : api.origin;
    response = await fetch(origin + "/api/ai/" + path, {
      method: "POST", redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(130_000),
    });
  } catch {
    throw new Error("Cannot reach the local service. Check that MediCare and MedGemma are running and retry.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message || "Analysis failed. Please retry.");
  }
  return result.data;
}
