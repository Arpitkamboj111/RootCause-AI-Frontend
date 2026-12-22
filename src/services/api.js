const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8010";
let sessionCheckInFlight;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const getUsername = () => null;
export const clearUsername = () => {};

async function request(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Unable to reach the API gateway. Check that it is running at the configured address.");
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event("rootcause-auth-expired"));
    }
    throw new ApiError(payload?.message || payload?.error || `Request failed (${response.status})`, response.status);
  }
  return payload;
}

const unwrap = (payload) => payload?.data ?? payload;
const query = (params) => new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== "")).toString();

export const api = {
  async login(username, password) {
    return unwrap(await request("/api/v1/auth/login", { method: "POST", body: { username, password } }));
  },
  async register({ username, email, password }) {
    return unwrap(await request("/api/v1/auth/register", { method: "POST", body: { username, email, password } }));
  },
  async logout() {
    return request("/api/v1/auth/logout", { method: "POST" });
  },
  async checkSession() {
    if (!sessionCheckInFlight) {
      sessionCheckInFlight = request("/api/v1/tenants/me")
        .finally(() => { sessionCheckInFlight = null; });
    }
    return sessionCheckInFlight;
  },
  async tenant() { return unwrap(await request("/api/v1/tenants/me")); },
  async projects() { return unwrap(await request("/api/v1/tenants/me/projects")); },
  async createProject(project) { return unwrap(await request("/api/v1/projects", { method: "POST", body: project })); },
  async project(id) { return unwrap(await request(`/api/v1/projects/id?${query({ id })}`)); },
  async revokeProject(id) { return unwrap(await request(`/api/v1/projects/id?${query({ id })}`, { method: "DELETE" })); },
  async incidents(page = 0, size = 20) {
    return request(`/api/v1/incidents?${query({ page, size, sort: "detectedAt,desc" })}`);
  },
  async allIncidents(size = 200) {
    const firstPage = await this.incidents(0, size);
    const pages = [firstPage];
    for (let start = 1; start < (firstPage.totalPages || 1); start += 5) {
      const pageNumbers = Array.from(
        { length: Math.min(5, firstPage.totalPages - start) },
        (_, index) => start + index,
      );
      pages.push(...await Promise.all(pageNumbers.map((page) => this.incidents(page, size))));
    }
    return {
      ...firstPage,
      content: pages.flatMap((page) => page.content || []),
      totalElements: firstPage.totalElements ?? pages.reduce((sum, page) => sum + (page.content?.length || 0), 0),
    };
  },
  async incident(id) { return request(`/api/v1/incidents/id?${query({ id })}`); },
  async incidentEvents(id) { return request(`/api/v1/incidents/id/events?${query({ id })}`); },
  async telemetryEvent(id) {
    return unwrap(await request(`/api/v1/telemetry/events/id?${query({ id })}`));
  },
  async telemetry(page = 0, size = 20) {
    return unwrap(await request(`/api/v1/telemetry/searchEvents?${query({ page, size })}`));
  },
  async telemetryHealth() { return unwrap(await request("/api/v1/telemetry/health")); },
  async analyses(page = 0, size = 10, filters = {}) {
    return unwrap(await request(`/api/v1/analysis?${query({ page, size, ...filters })}`));
  },
  async analyze(input) {
    return request("/api/v1/analysis", { method: "POST", body: input });
  },
  async analysis(id) { return unwrap(await request(`/api/v1/analysis/id?${query({ id })}`)); },
};

export function errorMessage(error) {
  if (error?.status === 401) return "Your session has expired. Sign in again to continue.";
  if (error?.status === 403) return error?.message || "Your account does not have access to this resource.";
  return error?.message || "Something went wrong while loading data.";
}
