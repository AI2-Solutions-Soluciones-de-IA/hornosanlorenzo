/**
 * Marca de «hay sesión» que el navegador SÍ puede leer (19-12-2026).
 *
 * La cookie de sesión de Better Auth es `httpOnly`: desde JavaScript no se
 * sabe si existe, y por eso la cabecera preguntaba al servidor
 * (`/api/auth/get-session`) en cada página, también a quien nunca ha
 * entrado: ~28.000 peticiones al mes. Con esta marca solo pregunta quien la
 * tiene.
 *
 * No da acceso a nada: es una pista para la cabecera. Quién es cada uno lo
 * sigue decidiendo el servidor con la cookie de sesión de verdad. Si la
 * marca miente (sesión caducada), la cabecera pregunta, recibe «sin
 * sesión» y la borra.
 *
 * La ponen: Better Auth al entrar o registrarse (`hooks.after` en
 * `~/lib/auth/server.ts`) y el middleware en /cuenta y /admin para quien ya
 * tenía sesión de antes. La quita Better Auth al salir.
 */
export const MARCA_SESION = "hsl_sesion";

/** Treinta días: más que la sesión (7 días renovables); si sobra, se borra sola al preguntar. */
export const MARCA_SESION_SEGUNDOS = 30 * 24 * 3600;

export function hayMarcaSesion(): boolean {
  try {
    return document.cookie
      .split(";")
      .some((c) => c.trim().startsWith(`${MARCA_SESION}=`));
  } catch {
    return false;
  }
}

export function borrarMarcaSesion(): void {
  try {
    document.cookie = `${MARCA_SESION}=; Max-Age=0; Path=/; SameSite=Lax`;
  } catch {}
}
