import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { MARCA_SESION, MARCA_SESION_SEGUNDOS } from "~/lib/auth/marca-sesion";
import { pool } from "~/lib/db/pool";
import {
  preparaAltaUsuario,
  preparaActualizacionUsuario,
} from "~/lib/auth/alta";
import { camposAdicionales } from "~/lib/auth/campos";
import { enviarCorreo } from "~/lib/email/enviar";

/**
 * Autenticación sobre nuestras propias tablas de Postgres, no sobre el
 * servicio del proveedor: es lo que permite mudarse sin reemitir contraseñas.
 *
 * `rol` va con `input: false` a propósito. Sin eso, cualquiera podría
 * registrarse pidiendo `rol: "admin"` en el cuerpo de la petición. Ver
 * `~/lib/auth/campos` (y su prueba) para el candado y por qué vive en su
 * propio módulo.
 */
export const auth = betterAuth({
  database: pool,
  secret: import.meta.env.BETTER_AUTH_SECRET,
  baseURL: import.meta.env.PUBLIC_SITE_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Recuperar la cuenta cierra TODAS las sesiones abiertas. Sin esto,
    // quien se hubiera registrado antes con un correo ajeno seguía dentro
    // con su cookie después de que el dueño de verdad cambiara la contraseña
    // (auditoría del 10-10-2026). Better Auth no lo hace por defecto.
    revokeSessionsOnPasswordReset: true,
    // Ese enlace ES la contraseña mientras dura: quien lo tenga entra sin
    // más. Por eso solo se enseña por consola en desarrollo (para poder
    // probar sin tener Resend configurado en local) y, si el envío falla
    // en producción, el registro dice a quién no le ha llegado pero
    // JAMÁS el enlace ni el token — eso sería dejar tirada en los logs del
    // servidor la llave de cualquier cuenta.
    sendResetPassword: async ({ user, url }) => {
      const resultado = await enviarCorreo({
        para: user.email,
        asunto: "Cambiar tu contraseña — Horno San Lorenzo",
        texto: [
          `Hola${user.name ? `, ${user.name}` : ""}:`,
          "",
          "Has pedido cambiar la contraseña de tu cuenta. Abre este enlace:",
          url,
          "",
          "El enlace caduca en una hora y solo sirve una vez.",
          "Si no has sido tú, no hace falta que hagas nada.",
        ].join("\n"),
      });

      if (!resultado.ok) {
        if (import.meta.env.DEV) {
          console.warn(
            `[reset-password] correo no configurado: enlace para ${user.email}: ${url}`,
          );
        } else {
          console.error(
            `[reset-password] no se pudo enviar el correo de recuperación a ${user.email}`,
          );
        }
      }
    },
  },
  // Sin esto, `/acceso` aguanta miles de intentos por minuto contra una
  // contraseña. El spec lo pide explícitamente. `/sign-in` y `/sign-up`
  // tienen además una regla especial más estricta (10 s / 3 intentos) que
  // trae Better Auth por defecto y que esta configuración no sustituye.
  //
  // `storage: "database"` es obligatorio en Vercel: cada petición puede caer
  // en una instancia distinta (o una instancia fría sin memoria previa), así
  // que el contador en memoria no sirve para nada ahí. Guardarlo en Postgres
  // hace que el límite sea el mismo cuente quien cuente.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
    storage: "database",
    // Preguntar por la sesión no da acceso a nada y lo hace el botón de
    // «Acceso» de la cabecera en cada página: con límite, cada página vista
    // era una escritura en Postgres y Neon no se apagaba nunca (25-11-2026).
    customRules: { "/get-session": false },
  },
  user: {
    additionalFields: camposAdicionales,
  },
  // Ver `~/lib/auth/alta`: repite en el servidor la validación de teléfono
  // y nombre que en el navegador hace `validaRegistro`, para quien llame a
  // `/sign-up/email` sin pasar por el formulario.
  //
  // El hook de `update` es igual de necesario: el endpoint `update-user` de
  // Better Auth está montado y exige sesión, pero sin este hook actualizaba
  // `name` y `telefono` sin validar nada, saltándose las reglas que
  // `/api/cuenta/datos` aplica con cuidado.
  // La marca legible de «hay sesión» (`~/lib/auth/marca-sesion`): con ella
  // la cabecera solo pregunta por la sesión a quien ha entrado.
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-out") {
        ctx.setCookie(MARCA_SESION, "", { path: "/", maxAge: 0 });
      } else if (ctx.context.newSession) {
        ctx.setCookie(MARCA_SESION, "1", {
          path: "/",
          maxAge: MARCA_SESION_SEGUNDOS,
          sameSite: "lax",
          httpOnly: false,
          secure: !import.meta.env.DEV,
        });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: (user) => preparaAltaUsuario(user),
      },
      update: {
        before: (user) => preparaActualizacionUsuario(user),
      },
    },
  },
});
