import {
  categories,
  findCategory,
  getCategoryPath,
  getLeafIds,
} from "../../../lib/categories";
import LiveList from "../../../components/LiveList";
import { listChapters } from "../../../lib/chapters";

export const dynamicParams = false;

function allIds(items) {
  return items.flatMap((item) => [item.id, ...allIds(item.children || [])]);
}

export function generateStaticParams() {
  return allIds(categories).map((c) => ({ c }));
}

export async function generateMetadata({ params }) {
  const { c } = await params;
  return { title: `${findCategory(c).label} — निशांत सॉफ्टवेयर्स` };
}

export default async function Page({ params }) {
  const { c } = await params;
  const category = findCategory(c);
  const leafIds = getLeafIds(c);
  const items = listChapters().filter((ch) => leafIds.includes(ch.subject));

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="mb-2 text-sm text-gray-500">
        <a href="/" className="text-blue-700 underline">
          होम
        </a>
        {getCategoryPath(c).map((p) => (
          <span key={p.id}> › {p.label}</span>
        ))}
      </p>
      <h1 className="mb-2 text-3xl font-bold text-gray-900">
        {category.label}
      </h1>
      {category.note && <p className="mb-4 text-gray-600">{category.note}</p>}

      {category.children && (
        <div className="mb-6 flex flex-wrap gap-2">
          {category.children.map((child) => (
            <a
              key={child.id}
              href={`/category/${child.id}.html`}
              className="rounded-full bg-blue-100 px-4 py-1 text-sm font-semibold text-blue-700"
            >
              {child.label}
            </a>
          ))}
        </div>
      )}

      <LiveList
        initial={items}
        leafIds={leafIds}
        showCategory={Boolean(category.children)}
        emptyText="इस श्रेणी में चैप्टर जल्द आ रहे हैं।"
      />
    </main>
  );
}
