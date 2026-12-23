import { categories, findCategory, getLeafIds } from "../lib/categories";
import { listChapters } from "../lib/chapters";

function ChapterCard({ chapter }) {
  const category = findCategory(chapter.subject);
  return (
    <li className="rounded border border-gray-200 px-4 py-3">
      <a
        href={`/chapter/${chapter.slug}.html`}
        className="text-lg font-semibold text-blue-700 hover:underline"
      >
        {chapter.title}
      </a>
      {category && <p className="text-sm text-gray-500">{category.label}</p>}
    </li>
  );
}

export default function Home() {
  const chapters = listChapters();
  const latest = chapters.slice(0, 6);

  return (
    <main className="mx-auto max-w-4xl px-6 py-10 text-gray-800">
      <h1 className="mb-6 text-3xl font-bold text-gray-900">नवीनतम</h1>

      {chapters.length === 0 && (
        <p className="text-gray-600">चैप्टर जल्द आ रहे हैं।</p>
      )}

      <ul className="space-y-3">
        {latest.map((c) => (
          <ChapterCard key={c.slug} chapter={c} />
        ))}
      </ul>

      {categories.map((cat) => {
        const leafIds = getLeafIds(cat.id);
        const items = chapters
          .filter((c) => leafIds.includes(c.subject))
          .slice(0, 4);
        if (items.length === 0) {
          return null;
        }
        return (
          <section key={cat.id} className="mt-12">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{cat.label}</h2>
              <a
                href={`/category/${cat.id}.html`}
                className="text-sm text-blue-700 underline"
              >
                सभी देखें
              </a>
            </div>
            <ul className="space-y-3">
              {items.map((c) => (
                <ChapterCard key={c.slug} chapter={c} />
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
