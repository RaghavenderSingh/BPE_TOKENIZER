declare var process: any;
declare var console: any;

declare module "fs" {
  function readFileSync(path: string, encoding: string): string;
  function writeFileSync(path: string, data: string, encoding: string): void;
  function existsSync(path: string): boolean;
  namespace fs {
    interface MkdirOptions {
      recursive?: boolean;
    }
  }
  function mkdirSync(path: string, options?: any): void;
}

declare module "path" {
  function dirname(path: string): string;
}
