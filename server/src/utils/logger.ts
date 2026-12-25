const format = (level: string, message: string, meta?: unknown) => {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    return `[${ts}] [${level}] ${message} ${JSON.stringify(meta)}`;
  }
  return `[${ts}] [${level}] ${message}`;
};

export const logger = {
  info: (message: string, meta?: unknown) => {
    if (process.env.NODE_ENV !== 'test') {
      console.log(format('INFO', message, meta));
    }
  },
  warn: (message: string, meta?: unknown) => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn(format('WARN', message, meta));
    }
  },
  error: (message: string, meta?: unknown) => {
    console.error(format('ERROR', message, meta));
  },
};
