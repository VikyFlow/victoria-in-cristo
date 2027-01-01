import type { BibleBook, BibleVerse } from "../types/content";
export function searchBible(
  dataset: { books: BibleBook[]; verses: BibleVerse[] },
  query: string,
) {
  const q = query.trim().toLocaleLowerCase("it");
  if (q.length < 2) return [];
  return dataset.verses
    .filter((v) => v.text.toLocaleLowerCase("it").includes(q))
    .slice(0, 12)
    .map((v) => {
      const book = dataset.books.find((b) => b.id === v.bookId);
      return {
        id: v.id,
        reference: `${book?.name} ${v.chapterNumber}:${v.verseNumber}`,
        text: v.text,
        url: `/bibbia/${book?.slug}/${v.chapterNumber}/${v.verseNumber}`,
      };
    });
}
