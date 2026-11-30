/** Determine the next journal-wide number from both public and database records. */
export function nextArticleId(dois: string[], year: number) {
  const numbers = dois.flatMap(doi => {
    const match = /^MNJ-\d{4}-(\d+)$/.exec(doi);
    return match ? [Number(match[1])] : [];
  });
  const nextNum = Math.max(0, ...numbers) + 1;
  return { doi: `MNJ-${year}-${String(nextNum).padStart(3, "0")}`, nextNum };
}