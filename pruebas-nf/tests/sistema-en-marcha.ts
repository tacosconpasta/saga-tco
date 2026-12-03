export default async function sistemaEnMarcha() {
  const base = process.env.SAGA_URL ?? "http://localhost:8080";
  const res = await fetch(`${base}/api/health`).catch(() => null);
  if (!res || !res.ok)
    throw new Error(
      `SAGA no responde en ${base}. Levanta el sistema con "docker compose up -d --build".`,
    );
}
