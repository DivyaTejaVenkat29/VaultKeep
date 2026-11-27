import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3001";
const cookies = new Map();
async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    redirect: "manual",
    headers: {
      Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
      Origin: base,
      ...options.headers,
    },
  });
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(";")[0],
      i = pair.indexOf("=");
    cookies.set(pair.slice(0, i), pair.slice(i + 1));
  }
  return response;
}
async function main() {
  assert.equal((await request("/api/appliances")).status, 401);
  const login = await request("/login");
  assert.equal(login.status, 200);
  assert.equal((await login.text()).includes("Explore the demo vault"), false);
  const email = `smoke-${Date.now()}@example.test`,
    password = randomBytes(24).toString("hex");
  assert.equal(
    (
      await request("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          email,
          name: "Production Smoke",
          password,
        }),
      })
    ).status,
    200,
  );
  const csrf = await (await request("/api/auth/csrf")).json();
  const signed = await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      csrfToken: csrf.csrfToken,
      email,
      password,
      callbackUrl: base,
      json: "true",
    }),
  });
  assert.ok([200, 302].includes(signed.status));
  const list = await request("/api/appliances");
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), []);
  const data = {
    name: "Production smoke kettle",
    brand: "Bosch",
    category: "KITCHEN",
    roomLocation: "Kitchen",
    purchaseDate: "2026-11-26",
    purchasePrice: 2499,
    coverages: [{ componentName: "Comprehensive Unit", durationMonths: 12 }],
  };
  const create = await request("/api/appliances", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  assert.equal(create.status, 201);
  const { id } = await create.json();
  assert.equal(
    (await request(`/api/appliances/${id}/claim-packet`)).status,
    402,
  );
  assert.equal(
    (await request(`/api/appliances/${id}`, { method: "DELETE" })).status,
    200,
  );
  assert.equal((await request("/api/cron/warranty-alerts")).status, 401);
  console.log(
    "Production smoke passed: demo disabled, unauthorized access blocked, credentials registration/login, CRUD, plan gate and cron authentication.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
