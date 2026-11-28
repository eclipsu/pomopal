// GENERATED from pomopal-backend/src/mail/email-body.ts (same logic as the real emails).
// Regenerate instead of editing by hand.
/**
 * Turns a template/announcement body (rich-text editor HTML, or plain text
 * with "- " bullets and **bold**) into safe, email-client-friendly HTML.
 *
 * Keeps paragraphs, bullet/numbered lists, bold, italic, underline and
 * http(s)/mailto links. Everything else (e.g. the editor's <font> and
 * <span style> junk) is dropped. Mirrored in the frontend preview:
 * pomopal/src/utils/emailBody.js — keep the two in sync.
 */
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
const TEXT = `font-family:${SANS};font-size:16px;line-height:1.6;color:#4b4b4b;`;
const OPEN = '\u0001';
const CLOSE = '\u0002';
function escapeText(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
function escapeAttr(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
const BULLET_RE = /^(?:[-•*·]|\d{1,2}[.)])\s+/;
/** Inline markup for one line: placeholder tokens → real tags, **bold**. */
function inline(line) {
    return line
        .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#3c3c3c;">$1</strong>')
        .replace(new RegExp(`${OPEN}(\\/?)(strong|em|u)${CLOSE}`, 'g'), (_m, c, t) => c
        ? `</${t}>`
        : t === 'strong'
            ? '<strong style="color:#3c3c3c;">'
            : `<${t}>`)
        .replace(linkTokens(), linkReplacer());
}
/** Matches kept-link opens (A<href>), dropped-link opens (X) and closes (/A). */
function linkTokens() {
    return new RegExp(`${OPEN}(A[^${CLOSE}]*|X|/A)${CLOSE}`, 'g');
}
/** Pairs closes with their opens so a dropped link's close is dropped too. */
function linkReplacer() {
    const stack = [];
    return (_m, tok) => {
        if (tok === 'X') {
            stack.push(false);
            return '';
        }
        if (tok === '/A')
            return stack.pop() ? '</a>' : '';
        stack.push(true);
        return `<a href="${tok.slice(1)}" style="color:#1cb0f6;text-decoration:underline;">`;
    };
}
export function formatEmailBody(input) {
    if (!input || !input.trim())
        return { html: '', structured: false };
    const isHtml = /<[a-z!/][^>]*>/i.test(input);
    let s = isHtml ? input : escapeText(input);
    if (isHtml) {
        s = s
            .replace(/<li[^>]*>/gi, '\n- ')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/(p|div|li|h[1-6]|ul|ol|blockquote)\s*>/gi, '\n')
            .replace(/<(p|div|ul|ol|h[1-6]|blockquote)(\s[^>]*)?>/gi, '\n')
            .replace(/<a\b[^>]*>|<\/a\s*>/gi, (tag) => {
            // Keep http(s)/mailto links; drop others along with their closing tag.
            if (/^<\//.test(tag))
                return `${OPEN}/A${CLOSE}`;
            const m = /href\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
            const href = (m?.[2] ?? m?.[3] ?? '').trim();
            return /^(https?:|mailto:)/i.test(href)
                ? `${OPEN}A${escapeAttr(href)}${CLOSE}`
                : `${OPEN}X${CLOSE}`;
        })
            .replace(/<(\/?)(b|strong|i|em|u)(\s[^>]*)?>/gi, (_m, c, t) => {
            const tag = t.toLowerCase();
            const norm = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag;
            return `${OPEN}${c}${norm}${CLOSE}`;
        })
            .replace(/<[^>]*>/g, '')
            .replace(/&nbsp;/gi, ' ');
    }
    const lines = s.split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
    const blocks = [];
    for (const line of lines) {
        if (!line)
            continue;
        if (BULLET_RE.test(line)) {
            const item = line.replace(BULLET_RE, '');
            if (!item)
                continue;
            const last = blocks[blocks.length - 1];
            if (last?.kind === 'ul')
                last.items.push(item);
            else
                blocks.push({ kind: 'ul', items: [item] });
        }
        else {
            blocks.push({ kind: 'p', text: line });
        }
    }
    if (!blocks.length)
        return { html: '', structured: false };
    const structured = blocks.length > 1 || blocks[0].kind === 'ul';
    const html = blocks
        .map((b, i) => {
        const mb = i === blocks.length - 1 ? 0 : 14;
        if (b.kind === 'p') {
            return `<p style="margin:0 0 ${mb}px;${TEXT}">${inline(b.text)}</p>`;
        }
        const items = b.items
            .map((it, j) => `<li style="margin:0 0 ${j === b.items.length - 1 ? 0 : 10}px;padding-left:4px;${TEXT}">${inline(it)}</li>`)
            .join('');
        return `<ul style="margin:0 0 ${mb}px;padding:0 0 0 22px;">${items}</ul>`;
    })
        .join('');
    return { html, structured };
}
/** Plain-text version for the text/plain part of the email. */
export function emailBodyText(input) {
    if (!input)
        return '';
    const { html } = formatEmailBody(input);
    return html
        .replace(/<li[^>]*>/gi, '- ')
        .replace(/<\/(p|li|ul)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
