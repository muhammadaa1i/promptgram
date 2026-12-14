/** Only what tokens.test.ts needs from Node, so the app does not pull in
 *  all of @types/node. */
declare module "node:fs" {
  export function readFileSync(path: string, encoding: "utf-8"): string;
}
