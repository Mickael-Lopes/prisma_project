export interface RecordData {
  id: number;
  [key: string]: string | number | null;
}
export type Database = Record<string, RecordData[]>;
export type Field = {
  key: string;
  label: string;
  type?: string;
  relation?: string;
  options?: string[];
  optional?: boolean;
};
export type Entity = { label: string; singular: string; fields: Field[] };
