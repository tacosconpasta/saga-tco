import { test, expect } from "@playwright/test";
import { CLAVE_TOKEN, conToken, tokenDe } from "./apoyo";

const ACTIVIDAD = {
  titulo: "Degustación de chicha de maíz",
  descripcion: "Preparación y degustación de la chicha tradicional emberá.",
  duracion: "1 hora",
  precio: 12,
  capacidad: 8,
  categoria: "gastronomia",
};

test("CP_NF_02-E1: sin token, las rutas privadas responden 401", async ({
  request,
}) => {
  for (const ruta of [
    "/api/reservas/mias",
    "/api/comunidades/mia",
    "/api/actividades/mias",
  ])
    expect.soft((await request.get(ruta)).status(), ruta).toBe(401);
});

test("CP_NF_02-E2: un token con la firma alterada responde 401", async ({
  request,
}) => {
  const token = await tokenDe(request, "turista@saga.com");
  expect(
    (await request.get("/api/reservas/mias", conToken(token))).status(),
    "token íntegro",
  ).toBe(200);

  const [cabecera, cuerpo, firma] = token.split(".");
  const alterado = [cabecera, cuerpo, [...firma].reverse().join("")].join(".");
  expect(
    (await request.get("/api/reservas/mias", conToken(alterado))).status(),
    "token alterado",
  ).toBe(401);
});

test("CP_NF_02-E3: el Turista no accede a rutas del Administrador ni del Proveedor", async ({
  request,
}) => {
  const turista = conToken(await tokenDe(request, "turista@saga.com"));
  const paquetes = (await (await request.get("/api/paquetes")).json()) as {
    id: string;
  }[];

  // Rutas sin cuerpo: con cuerpo, la API valida el modelo (400) antes de revisar el rol
  expect
    .soft(
      (await request.get("/api/comunidades/mia", turista)).status(),
      "GET /comunidades/mia",
    )
    .toBe(403);
  expect
    .soft(
      (await request.get("/api/actividades/mias", turista)).status(),
      "GET /actividades/mias",
    )
    .toBe(403);
  expect
    .soft(
      (
        await request.delete(`/api/paquetes/${paquetes[0].id}`, turista)
      ).status(),
      "DELETE /paquetes/{id}",
    )
    .toBe(403);

  const despues = (await (await request.get("/api/paquetes")).json()) as {
    id: string;
  }[];
  expect(
    despues.map((p) => p.id),
    "el paquete continúa en oferta",
  ).toContain(paquetes[0].id);
});
