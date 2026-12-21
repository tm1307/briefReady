function blankSpan(chars: string[], start: number, end: number): void {
  for (let i = start; i < end; i += 1) {
    if (chars[i] !== '\n' && chars[i] !== '\r') {
      chars[i] = ' ';
    }
  }
}

export function maskNonContentText(text: string): string {
  const chars = Array.from(text);

  const waPrefixRegex =
    /(?:^|\r?\n)(\[\d{1,2}\/\d{1,2}(?:\/\d{2,4})?,\s*\d{1,2}:\d{2}(?:\s*[AP]M)?\]\s*[^:\r\n]{1,40}:)/gi;
  let match = waPrefixRegex.exec(text);
  while (match !== null) {
    const prefix = match[1];
    if (prefix) {
      const prefixOffset = match[0].indexOf(prefix);
      const start = match.index + prefixOffset;
      blankSpan(chars, start, start + prefix.length);
    }
    match = waPrefixRegex.exec(text);
  }

  const disclaimerRegex = /(?:^|\r?\n)\s*(?:disclaimer|confidentiality\s+notice)\s*:[\s\S]*/gi;
  const discMatch = disclaimerRegex.exec(text);
  if (discMatch !== null) {
    blankSpan(chars, discMatch.index, text.length);
  }

  const signatureRegex =
    /(?:^|\r?\n)\s*(?:regards|best\s+regards|warm\s+regards|thanks\s*(?:&|and)\s*regards|sincerely|cheers)\s*,?\s*(?:\r?\n[^\r\n]{0,60}){0,4}\s*$/i;
  const sigMatch = signatureRegex.exec(chars.join(''));
  if (sigMatch !== null) {
    blankSpan(chars, sigMatch.index, text.length);
  }

  return chars.join('');
}
