export type Member = {
    part: string;
    name: string;
    account: string;
};
export type LinkRow = {type:string; label:string; url:string};
declare const core: {
    Links: {
        field: string; limit: number; legacy: string[];
        templates: {type:string;label:string}[];
        domainMismatch(type:string, value:string): boolean;
        read(band:Record<string,unknown>): LinkRow[];
        normalize(rows:LinkRow[]): LinkRow[];
        display(row:LinkRow): {label:string;url:string};
    };
    fields: string[];
    required: string[];
    multiple: string[];
    otherAllowed: string[];
    defaults: Record<string, string[]>;
    blank(): Record<string, string>;
    parseImport(text: string): Record<string, string>[];
    output(bands: Record<string, string>[], options?: {
        admin: boolean;
    }): string;
    validateOptions(value: unknown): Record<string, string[]>;
    tagItems(value: string, key: string): string[];
    tagText(values: string[]): string;
    memberRows(value: string): Member[];
    memberText(members: Member[]): string;
    videoId(value: string): string;
};
export default core;
