export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
}

export function createConsoleLogger(service: string): Logger {
  function write(level: string, message: string, fields: Record<string, unknown> = {}): void {
    console.log(
      JSON.stringify({ level, service, message, ...fields, timestamp: new Date().toISOString() }),
    );
  }

  return {
    debug: (message, fields) => write("debug", message, fields),
    error: (message, fields) => write("error", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
  };
}
