import { expect, type APIRequestContext } from "@playwright/test";

export const CLAVE = "demo1234";
// Clave de localStorage donde el frontend guarda el JWT (frontend/src/lib/session.ts)
export const CLAVE_TOKEN = "saga.session.token";

export async function tokenDe(
  request: APIRequestContext,
  email: string,
): Promise<string> {
  const res = await request.post("/api/auth/login", {
    data: { email, password: CLAVE },
  });
  expect(res.status(), `inicio de sesión de ${email}`).toBe(200);
  return (await res.json()).accessToken as string;
}

export const conToken = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});

export async function idPaquete(
  request: APIRequestContext,
  titulo: string,
): Promise<string> {
  const paquetes = (await (await request.get("/api/paquetes")).json()) as {
    id: string;
    titulo: string;
  }[];
  const paquete = paquetes.find((p) => p.titulo === titulo);
  expect(paquete, `paquete "${titulo}" en los datos de ejemplo`).toBeTruthy();
  return paquete!.id;
}
