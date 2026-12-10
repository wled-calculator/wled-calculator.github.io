/**
 * Small block parser for content/examples.*.md (no dependency): headings (# / ## with {#id}),
 * paragraphs, lists (- ), notes (> ), images (![alt](name)) and calculation blocks (::calc <query>).
 * Inline: **bold** and [text](url).
 */
export type Inline = { kind: 'text'; text: string } | { kind: 'bold'; text: string } | { kind: 'link'; text: string; url: string };
export type Block =
  | { kind: 'h1'; text: string }
  | { kind: 'h2'; text: string; id: string }
  | { kind: 'p'; inline: Inline[] }
  | { kind: 'note'; inline: Inline[] }
  | { kind: 'list'; items: Inline[][] }
  | { kind: 'image'; alt: string; name: string }
  | { kind: 'calc'; query: string };

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > last) out.push({ kind: 'text', text: s.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'bold', text: m[1] });
    else out.push({ kind: 'link', text: m[2]!, url: m[3]! });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ kind: 'text', text: s.slice(last) });
  return out;
}

export function parseMarkdown(src: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of src.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const b = raw.trim();
    if (!b) continue;
    let m: RegExpMatchArray | null;
    if ((m = b.match(/^## (.+?)\s*\{#([\w-]+)\}$/))) blocks.push({ kind: 'h2', text: m[1]!, id: m[2]! });
    else if ((m = b.match(/^# (.+)$/))) blocks.push({ kind: 'h1', text: m[1]! });
    else if ((m = b.match(/^!\[([^\]]*)\]\(([\w-]+)\)$/))) blocks.push({ kind: 'image', alt: m[1]!, name: m[2]! });
    else if ((m = b.match(/^::calc (\S+)$/))) blocks.push({ kind: 'calc', query: m[1]! });
    else if (b.startsWith('> ')) blocks.push({ kind: 'note', inline: parseInline(b.slice(2).replace(/\n> ?/g, ' ')) });
    else if (b.startsWith('- '))
      blocks.push({
        kind: 'list',
        items: b.split(/\n(?=- )/).map((it) => parseInline(it.slice(2).replace(/\n/g, ' '))),
      });
    else blocks.push({ kind: 'p', inline: parseInline(b.replace(/\n/g, ' ')) });
  }
  return blocks;
}
