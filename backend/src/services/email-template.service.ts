const LOGO_URL =
    "https://www.sencommunication.com/wp-content/uploads/brizy/imgs/Logo-Sencom-002-282x160x0x2x282x156x1624484524.png";

const BRAND_TEAL = "#10B2B2";
const BRAND_BLUE = "#0073B8";
const BRAND_DARK = "#123B57";
const TEXT_MUTED = "#6B7684";
const TEXT_FAINT = "#98A2AD";
const BORDER_LIGHT = "#E2E8ED";
const BG_OUTER = "#F2F5F7";
const BG_PANEL = "#F7F9FA";

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function nl2br(value: string): string {
    return value.replace(/\n/g, "<br>");
}

export interface EmailField {
    label: string;
    value: string;
    multiline?: boolean;
}

export function renderFieldsTable(fields: EmailField[]): string {
    const rows = fields
        .map(
            (field, index) => `
            <tr>
                <td style="padding:10px 16px;color:${TEXT_MUTED};font-size:13px;width:150px;vertical-align:top;${index < fields.length - 1 ? `border-bottom:1px solid ${BORDER_LIGHT};` : ""}">${escapeHtml(field.label)}</td>
                <td style="padding:10px 16px;color:${BRAND_DARK};font-size:14px;vertical-align:top;${index < fields.length - 1 ? `border-bottom:1px solid ${BORDER_LIGHT};` : ""}">${field.multiline ? nl2br(escapeHtml(field.value)) : escapeHtml(field.value)}</td>
            </tr>`
        )
        .join("");

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BG_PANEL};border:1px solid ${BORDER_LIGHT};border-radius:8px;overflow:hidden;margin:20px 0;">${rows}</table>`;
}

export function paragraph(text: string): string {
    return `<p style="margin:0 0 12px 0;color:${TEXT_MUTED};font-size:14px;line-height:1.5;">${escapeHtml(text)}</p>`;
}

export interface EmailLayoutInput {
    previewText: string;
    heading: string;
    bodyHtml: string;
}

export function renderEmailLayout(input: EmailLayoutInput): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(input.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${BG_OUTER};font-family:Arial, Helvetica, sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.previewText)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BG_OUTER};padding:32px 16px;">
<tr>
<td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:10px;overflow:hidden;">
<tr>
<td style="padding:28px 32px 20px 32px;">
<img src="${LOGO_URL}" width="150" alt="SENCOM" style="display:block;border:0;outline:none;">
</td>
</tr>
<tr>
<td style="padding:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="height:4px;line-height:4px;font-size:0;background-color:${BRAND_TEAL};width:50%;">&nbsp;</td>
<td style="height:4px;line-height:4px;font-size:0;background-color:${BRAND_BLUE};width:50%;">&nbsp;</td>
</tr></table>
</td>
</tr>
<tr>
<td style="padding:32px;">
<h1 style="margin:0 0 16px 0;color:${BRAND_DARK};font-size:20px;font-family:Arial, Helvetica, sans-serif;">${escapeHtml(input.heading)}</h1>
${input.bodyHtml}
</td>
</tr>
<tr>
<td style="background-color:${BG_PANEL};padding:22px 32px;border-top:1px solid ${BORDER_LIGHT};">
<p style="margin:0 0 6px 0;color:${TEXT_MUTED};font-size:12px;">Soluciones a la medida en software e infraestructura informática con soporte técnico</p>
<p style="margin:0;color:${TEXT_FAINT};font-size:11px;">Av. Las Américas 17-11, Zona 14, Ciudad de Guatemala &middot; +502 2379-2400 &middot; info@sencomca.com</p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;
}
