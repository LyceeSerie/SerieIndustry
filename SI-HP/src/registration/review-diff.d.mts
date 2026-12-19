type DiffSpan = {text: string; changed: boolean}
export function reviewDiff(before:string,after:string): {removed:DiffSpan[];added:DiffSpan[]}
