import {
  test,
  expect,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { CLAVE_TOKEN, idPaquete, tokenDe } from "./apoyo";

async function revisar(
  page: Page,
  vista: string,
  control: Locator,
  info: TestInfo,
) {
  await test.step(vista, async () => {
    await expect(control).toBeVisible();
    await page.waitForTimeout(500); // fin de las transiciones de entrada

    const ancho = await page.evaluate(() => ({
      contenido: document.documentElement.scrollWidth,
      ventana: document.documentElement.clientWidth,
    }));
    expect
      .soft(ancho.contenido, `${vista}: sin desbordamiento horizontal`)
      .toBeLessThanOrEqual(ancho.ventana + 1);

    const estado = await control.evaluate((el) => {
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      const encima = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return {
        izquierda: r.left,
        derecha: r.right,
        ventana: document.documentElement.clientWidth,
        libre:
          !!encima &&
          (el === encima || el.contains(encima) || encima.contains(el)),
      };
    });
    expect
      .soft(estado.izquierda, `${vista}: el control no sale por la izquierda`)
      .toBeGreaterThanOrEqual(0);
    expect
      .soft(estado.derecha, `${vista}: el control no sale por la derecha`)
      .toBeLessThanOrEqual(estado.ventana + 1);
    expect
      .soft(
        estado.libre,
        `${vista}: ningún elemento cubre el control principal`,
      )
      .toBe(true);

    const ruta = `evidencia/cp-nf-03/${info.project.name}-${vista}.png`;
    // Captura de la ventana del dispositivo: en una de página completa la cabecera y la barra
    // inferior, que son fijas, quedan dibujadas sobre el contenido y aparentan una superposición
    await page.screenshot({ path: ruta });
    await info.attach(vista, { path: ruta, contentType: "image/png" });
  });
}

test("CP_NF_03: vistas del Turista sin desbordes ni superposiciones", async ({
  page,
  request,
}, info) => {
  const paquete = await idPaquete(request, "Inmersión Emberá Drua · 1 día");
  info.annotations.push({
    type: "ventana",
    description: JSON.stringify(page.viewportSize()),
  });

  await page.goto("/login");
  await revisar(
    page,
    "1-inicio-de-sesion",
    page.getByRole("button", { name: "Entrar" }),
    info,
  );

  const token = await tokenDe(request, "turista@saga.com");
  await page.evaluate(
    ([clave, valor]) => localStorage.setItem(clave, valor),
    [CLAVE_TOKEN, token],
  );

  await page.goto("/explorar");
  await expect(page.locator('a[href^="/paquete/"]')).toHaveCount(5);
  await revisar(
    page,
    "2-explorar",
    page.getByRole("button", { name: /Filtros/ }),
    info,
  );

  await page.goto("/explorar/comunidades");
  await expect(page.getByText("Soloy", { exact: true })).toBeVisible();
  await revisar(
    page,
    "3-comunidades",
    page.getByPlaceholder(/Buscar comunidad/),
    info,
  );

  await page.goto(`/paquete/${paquete}`);
  await revisar(
    page,
    "4-detalle-de-paquete",
    page.getByRole("button", { name: "Reservar", exact: true }),
    info,
  );

  await page.goto(`/reservar/${paquete}`);
  await expect(page.getByText(/cupos disponibles en esta fecha/)).toBeVisible();
  await revisar(
    page,
    "5-reservar",
    page.getByRole("button", { name: /Continuar al pago/ }),
    info,
  );

  await page.locator('input[name="contactName"]').fill("Camila Restrepo");
  await page.locator('input[name="contactPhone"]').fill("+507 6123 4567");
  await page.getByRole("button", { name: /Continuar al pago/ }).click();
  await expect(page).toHaveURL(/\/pago$/);
  await revisar(
    page,
    "6-pago",
    page.getByPlaceholder("4242 4242 4242 4242"),
    info,
  );

  await page.goto("/mis-reservas");
  await revisar(
    page,
    "7-mis-reservas",
    page.getByRole("button", { name: /Detalle y mensajes/ }).first(),
    info,
  );
});
