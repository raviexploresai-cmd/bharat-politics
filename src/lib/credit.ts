const unnamed = /^(unknown|author unknown|na|n\/a|\[unknown\]|see below)/i;
/** A photographer or issuing body as recorded on Commons, cleaned of upload notes. Empty when nobody is named. */
export function maker(artist?: string): string {
  const a = (artist ?? '').replace(/(Unknown author\s*)+/gi, '').replace(/\(\s*(talk|contribs|·|\||\s)+\s*\)/gi, '').replace(/^(en:)?User:/i, '').replace(/;\s*\S+@\S+/, '').replace(/This image was produced by me,\s*|\(\s*user:[^)]*\)?|This Image was created by User:|\.\s*If you are using t.*$/gi, '').replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').replace(/[\s.,]+$/, '').trim();
  return !a || unnamed.test(a) ? '' : a;
}
