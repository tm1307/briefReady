const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

function formatMessage(level: string, message: string, meta?: Record<string, unknown>): string {
  if (!meta) return `[${level}] ${message}`;
  return `[${level}] ${message} ${JSON.stringify(meta)}`;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    if (isTest) return;
    process.stdout.write(`${formatMessage('info', message, meta)}\n`);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (isTest) return;
    process.stderr.write(`${formatMessage('warn', message, meta)}\n`);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    if (isTest) return;
    process.stderr.write(`${formatMessage('error', message, meta)}\n`);
  },
};
