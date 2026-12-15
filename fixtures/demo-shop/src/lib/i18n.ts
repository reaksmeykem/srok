import en from "../../locales/en.json";

type Dict = { [key: string]: string | Dict };

export function t(key: string): string {
  let node: string | Dict = en as Dict;
  for (const part of key.split(".")) {
    if (typeof node !== "object") return key;
    node = node[part];
    if (node === undefined) return key;
  }
  return typeof node === "string" ? node : key;
}
