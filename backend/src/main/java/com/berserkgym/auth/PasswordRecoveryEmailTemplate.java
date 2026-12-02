package com.berserkgym.auth;

import java.util.Objects;

final class PasswordRecoveryEmailTemplate {

    private PasswordRecoveryEmailTemplate() {}

    static String render(String code, String link, String logoUrl) {
        return """
                <!doctype html>
                <html lang="es">
                  <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1">
                    <title>Recupera tu cuenta de BerserkGym</title>
                  </head>
                  <body style="margin:0;padding:0;background-color:#121212;color:#222222;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#121212;">
                      <tr>
                        <td align="center" style="padding:28px 14px;">
                          <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;">
                            <tr><td height="6" style="height:6px;background-color:#d32f2f;font-size:0;line-height:0;">&nbsp;</td></tr>
                            <tr>
                              <td style="padding:28px 30px 8px;">
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                  <tr>
                                    <td style="padding-right:12px;">
                                      <img src="__LOGO_URL__" width="52" height="52" alt="BerserkGym" style="display:block;width:52px;height:52px;border:0;border-radius:12px;object-fit:cover;">
                                    </td>
                                    <td style="font-size:22px;font-weight:700;letter-spacing:0.3px;color:#171719;">
                                      Berserk<span style="color:#d32f2f;">Gym</span>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:22px 30px 30px;">
                                <p style="margin:0 0 10px;color:#900c3f;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Seguridad de tu cuenta</p>
                                <h1 style="margin:0 0 12px;color:#171719;font-size:26px;line-height:1.25;">Recupera tu cuenta</h1>
                                <p style="margin:0 0 22px;color:#55555b;font-size:15px;line-height:1.6;">Recibimos una solicitud para cambiar la contraseña de tu cuenta. Usa este código para continuar:</p>
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 16px;background-color:#f5f5f6;border:1px solid #e6e6e8;border-radius:10px;">
                                  <tr>
                                    <td align="center" style="padding:18px 12px;">
                                      <span style="color:#171719;font-size:30px;font-weight:700;letter-spacing:8px;font-variant-numeric:tabular-nums;">__CODE__</span>
                                    </td>
                                  </tr>
                                </table>
                                <p style="margin:0 0 22px;color:#77777e;font-size:13px;line-height:1.5;">Este código vence en <strong style="color:#333338;">15 minutos</strong> y solo puede utilizarse una vez.</p>
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
                                  <tr>
                                    <td align="center" bgcolor="#d32f2f" style="border-radius:8px;">
                                      <a href="__LINK__" style="display:inline-block;padding:13px 22px;border:1px solid #d32f2f;border-radius:8px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Crear nueva contraseña</a>
                                    </td>
                                  </tr>
                                </table>
                                <p style="margin:0 0 7px;color:#77777e;font-size:12px;line-height:1.5;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
                                <p style="margin:0;overflow-wrap:anywhere;word-break:break-word;">
                                  <a href="__LINK__" style="color:#900c3f;font-size:12px;line-height:1.6;text-decoration:underline;">__LINK_TEXT__</a>
                                </p>
                                <hr style="height:1px;margin:24px 0 16px;border:0;background-color:#e6e6e8;">
                                <p style="margin:0;color:#77777e;font-size:12px;line-height:1.6;">Si no solicitaste este cambio, puedes ignorar este mensaje. Tu contraseña no cambiará.</p>
                              </td>
                            </tr>
                            <tr>
                              <td align="center" style="padding:16px 24px;background-color:#f5f5f6;color:#77777e;font-size:11px;line-height:1.5;">
                                BerserkGym · Entrena con propósito
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </body>
                </html>
                """
                .replace("__LOGO_URL__", escape(logoUrl))
                .replace("__CODE__", escape(code))
                .replace("__LINK__", escape(link))
                .replace("__LINK_TEXT__", escape(link));
    }

    private static String escape(String value) {
        return Objects.requireNonNull(value)
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
