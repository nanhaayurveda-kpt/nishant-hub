import LiveList from "../components/LiveList";
import { categories, getLeafIds } from "../lib/categories";
import { listChapters } from "../lib/chapters";

export default function Home() {
  const chapters = listChapters();

  return (
    <main className="mx-auto max-w-4xl px-6 py-10 text-gray-800">
      <h1 className="mb-6 text-3xl font-bold text-gray-900">नवीनतम</h1>

      <LiveList initial={chapters} limit={6} showCategory emptyText="चैप्टर जल्द आ रहे हैं।" />

      {categories.map((cat) => {
        const leafIds = getLeafIds(cat.id);
        return (
          <LiveList
            key={cat.id}
            initial={chapters.filter((c) => leafIds.includes(c.subject))}
            leafIds={leafIds}
            limit={4}
            showCategory
            heading={{ id: cat.id, label: cat.label }}
          />
        );
      })}
    </main>
  );
}
