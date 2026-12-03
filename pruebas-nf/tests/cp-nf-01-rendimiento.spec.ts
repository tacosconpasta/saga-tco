import {
  test,
  expect,
  devices,
  type Browser,
  type TestInfo,
} from "@playwright/test";
import { CLAVE_TOKEN, idPaquete, tokenDe } from "./apoyo";

const CORRIDAS = 5;
const UMBRAL_VISTA_MS = 3000;
const UMBRAL_CONFIRMACION_MS = 5000;
// Red móvil 4G: 9 Mbps de descarga, 1,5 Mbps de subida y 165 ms de latencia. CDP recibe bytes por segundo.
const RED_MOVIL = {
  offline: false,
  latency: 165,
  downloadThroughput: 9_000_000 / 8,
  uploadThroughput: 1_500_000 / 8,
};

// Contexto nuevo por corrida: caché vacía, sesión del Turista ya iniciada y red limitada
async function abrir(browser: Browser, baseURL: string, token: string) {
  const contexto = await browser.newContext({ ...devices["Pixel 7"], baseURL });
  await contexto.addInitScript(
    ([clave, valor]) => localStorage.setItem(clave, valor),
    [CLAVE_TOKEN, token],
  );
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", RED_MOVIL);
  return { contexto, pagina };
}

async function promediar(
  info: TestInfo,
  medir: (corrida: number) => Promise<number>,
) {
  const tiempos: number[] = [];
  for (let corrida = 0; corrida < CORRIDAS; corrida++)
    tiempos.push(await medir(corrida));
  const promedio = Math.round(tiempos.reduce((a, b) => a + b, 0) / CORRIDAS);
  info.annotations.push({
    type: "mediciones (ms)",
    description: tiempos.join(", "),
  });
  info.annotations.push({
    type: "promedio (ms)",
    description: String(promedio),
  });
  console.log(
    `${info.title} | corridas: ${tiempos.join(", ")} ms | promedio: ${promedio} ms`,
  );
  return promedio;
}

test("CP_NF_01-E1: carga de Explorar Comunidades", async ({
  browser,
  baseURL,
  request,
}, info) => {
  const token = await tokenDe(request, "turista@saga.com");
  const promedio = await promediar(info, async (corrida) => {
    const { contexto, pagina } = await abrir(browser, baseURL!, token);
    const inicio = Date.now();
    await pagina.goto("/explorar/comunidades");
    for (const comunidad of ["Emberá Drua", "Cartí Sugdup", "Soloy"])
      await expect(pagina.getByText(comunidad, { exact: true })).toBeVisible();
    const ms = Date.now() - inicio;
    if (corrida === 0)
      await pagina.screenshot({
        path: "evidencia/cp-nf-01-e1-comunidades.png",
      });
    await contexto.close();
    return ms;
  });
  expect(promedio, "RNF-02: menos de 3 s").toBeLessThan(UMBRAL_VISTA_MS);
});

test("CP_NF_01-E2: carga de Explorar Experiencias", async ({
  browser,
  baseURL,
  request,
}, info) => {
  const token = await tokenDe(request, "turista@saga.com");
  const promedio = await promediar(info, async (corrida) => {
    const { contexto, pagina } = await abrir(browser, baseURL!, token);
    const inicio = Date.now();
    await pagina.goto("/explorar");
    await expect(pagina.locator('a[href^="/paquete/"]')).toHaveCount(5);
    await expect(
      pagina.getByText("Inmersión Emberá Drua · 1 día"),
    ).toBeVisible();
    const ms = Date.now() - inicio;
    if (corrida === 0)
      await pagina.screenshot({
        path: "evidencia/cp-nf-01-e2-experiencias.png",
      });
    await contexto.close();
    return ms;
  });
  expect(promedio, "RNF-02: menos de 3 s").toBeLessThan(UMBRAL_VISTA_MS);
});

test("CP_NF_01-E3: confirmación de la reserva tras el pago", async ({
  browser,
  baseURL,
  request,
}, info) => {
  const token = await tokenDe(request, "turista@saga.com");
  const paquete = await idPaquete(request, "Montaña Ngäbe · Cacao y Cascadas");

  const promedio = await promediar(info, async (corrida) => {
    const { contexto, pagina } = await abrir(browser, baseURL!, token);
    await pagina.goto(`/reservar/${paquete}`);
    // Las corridas se reparten entre las 3 fechas del paquete para no agotar el cupo de una sola
    await pagina
      .locator("section")
      .filter({ hasText: "Fecha *" })
      .getByRole("button")
      .nth(corrida % 3)
      .click();
    await expect(
      pagina.getByText(/cupos disponibles en esta fecha/),
    ).toBeVisible();
    await pagina.locator('input[name="contactName"]').fill("Camila Restrepo");
    await pagina.locator('input[name="contactPhone"]').fill("+507 6123 4567");
    await pagina.getByRole("button", { name: /Continuar al pago/ }).click();

    await pagina
      .getByPlaceholder("4242 4242 4242 4242")
      .fill("4242424242424242");
    await pagina
      .getByPlaceholder("Como aparece en la tarjeta")
      .fill("Camila Restrepo");
    await pagina.getByPlaceholder("MM/AA").fill("1228");
    await pagina.getByPlaceholder("123", { exact: true }).fill("123");
    const pagar = pagina.getByRole("button", { name: /^Pagar \$78/ });
    await expect(pagar).toBeEnabled();

    const inicio = Date.now();
    await pagar.click();
    await expect(
      pagina.getByRole("heading", { name: "¡Reserva confirmada!" }),
    ).toBeVisible();
    const ms = Date.now() - inicio;
    if (corrida === 0)
      await pagina.screenshot({
        path: "evidencia/cp-nf-01-e3-confirmacion.png",
      });
    await contexto.close();
    return ms;
  });
  expect(promedio, "RNF-02: menos de 5 s").toBeLessThan(UMBRAL_CONFIRMACION_MS);
});
