// Single source of truth for the site menu and chapter categories.
// A chapter's category id is stored in the existing "subject" column.
// Items with "children" only open a menu; chapters go into the leaf items.

export const categories = [
  { id: "excel", label: "एक्सेल सीखें" },
  {
    id: "cs",
    label: "कंप्यूटर साइंस",
    children: [
      { id: "cs-hardware", label: "हार्डवेयर" },
      { id: "cs-software", label: "सॉफ़्टवेयर" },
      { id: "cs-network", label: "नेटवर्क और सुरक्षा" },
    ],
  },
  { id: "number-system", label: "कंप्यूटर में नंबर सिस्टम" },
  { id: "database", label: "डेटाबेस" },
  {
    id: "lang",
    label: "कंप्यूटर भाषाएं",
    children: [
      { id: "lang-c", label: "सी" },
      { id: "lang-python", label: "पायथन" },
      { id: "lang-js", label: "जावास्क्रिप्ट" },
      { id: "lang-go", label: "गो" },
    ],
  },
  { id: "dsa", label: "डीएसए", note: "डीएसए यहाँ सी भाषा में पढ़ाया जाएगा।" },
  {
    id: "math",
    label: "गणित",
    children: [
      { id: "math-6-8", label: "क्लास 6-8" },
      { id: "math-9-10", label: "क्लास 9-10" },
    ],
  },
  { id: "misc", label: "विविध" },
];

// Walks the tree and returns a flat list with the path of parents
function flatten(items, parents) {
  let result = [];
  items.forEach((item) => {
    const path = parents.concat([item]);
    result.push({ item: item, path: path });
    if (item.children) {
      result = result.concat(flatten(item.children, path));
    }
  });
  return result;
}

const flat = flatten(categories, []);

export function findCategory(id) {
  const found = flat.find((entry) => entry.item.id === id);
  return found ? found.item : null;
}

// Parents from the top level down to the category itself
export function getCategoryPath(id) {
  const found = flat.find((entry) => entry.item.id === id);
  return found ? found.path : [];
}

// Leaf ids under a category; a leaf returns just itself
export function getLeafIds(id) {
  const category = findCategory(id);
  if (!category) {
    return [];
  }
  if (!category.children) {
    return [category.id];
  }
  let ids = [];
  category.children.forEach((child) => {
    ids = ids.concat(getLeafIds(child.id));
  });
  return ids;
}

// Options for the dashboard dropdown: only categories that can hold chapters
export function getChapterOptions() {
  return flat
    .filter((entry) => !entry.item.children)
    .map((entry) => ({
      id: entry.item.id,
      label: entry.path.map((p) => p.label).join(" › "),
    }));
}
