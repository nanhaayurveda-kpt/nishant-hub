// Topic data lives here so the markup below stays small
const mathSections = [
  {
    title: "कक्षा 6–8 की नींव (Class 6–8 Foundation)",
    topics: [
      "संख्या पद्धति (Number System)",
      "भिन्न और दशमलव (Fractions and Decimals)",
      "अनुपात और समानुपात (Ratio and Proportion)",
      "प्रतिशत (Percentage)",
    ],
  },
  {
    title: "कक्षा 9–10 (Class 9–10)",
    topics: [
      "बीजगणित (Algebra)",
      "निर्देशांक ज्यामिति: फ़ंक्शन और ग्राफ़ (Coordinate Geometry: Functions and Graphs)",
      "त्रिकोणमिति (Trigonometry)",
      "सांख्यिकी (Statistics)",
      "प्रायिकता (Probability)",
    ],
  },
  {
    title: "DSA और डेटा साइंस का गणित",
    topics: [
      "लॉजिक और सेट्स",
      "परम्यूटेशन और कॉम्बिनेशन",
      "मॉड्यूलो अरिथमेटिक",
      "लॉगैरिथम",
      "मैट्रिक्स और वेक्टर",
      "कैलकुलस की शुरुआत",
    ],
  },
];

const excelSections = [
  {
    title: "शुरुआत",
    topics: ["सेल, रो और कॉलम", "फ़ॉर्मूला की बुनियाद"],
  },
  {
    title: "ज़रूरी फ़ंक्शंस",
    topics: ["SUM और AVERAGE", "IF", "VLOOKUP और XLOOKUP", "COUNTIF"],
  },
  {
    title: "चार्ट और डेटा",
    topics: ["चार्ट बनाना", "पिवट टेबल", "डेटा क्लीनिंग"],
  },
  {
    title: "गणित वाले एक्सेल उदाहरण",
    topics: [
      "प्रतिशत (Percentage) और अनुपात (Ratio)",
      "सांख्यिकी (Statistics)",
      "प्रायिकता (Probability) का अभ्यास",
    ],
  },
];

const practiceItems = [
  "हर पाठ के बाद अभ्यास प्रश्न",
  "छोटे क्विज़",
  "डाउनलोड करने लायक एक्सेल फ़ाइलें",
];

const comingSoon = ["JavaScript", "C", "Python"];

function TopicCard({ title, topics }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6">
      <h3 className="mb-3 text-lg font-bold text-blue-700">{title}</h3>
      <ul className="space-y-1 text-gray-700">
        {topics.map((t) => (
          <li key={t}>• {t}</li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-gray-800">
      {/* NAV */}
      <nav className="sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
        <a href="#" className="shrink-0 text-lg font-bold text-blue-700">
          निशांत सॉफ्टवेयर्स
        </a>
        <div className="flex gap-4 overflow-x-auto text-sm font-semibold">
          <a href="#ganit" className="text-gray-600 hover:text-blue-700">
            गणित
          </a>
          <a href="#excel" className="text-gray-600 hover:text-blue-700">
            एक्सेल
          </a>
          <a href="#abhyas" className="text-gray-600 hover:text-blue-700">
            अभ्यास
          </a>
          <a href="#blog" className="text-gray-600 hover:text-blue-700">
            ब्लॉग
          </a>
          <a href="#jald" className="text-gray-600 hover:text-blue-700">
            जल्द आ रहा है
          </a>
          <a href="#contact" className="text-gray-600 hover:text-blue-700">
            संपर्क
          </a>
        </div>
      </nav>

      {/* HERO */}
      <section className="bg-gradient-to-b from-blue-50 to-white px-6 py-20 text-center">
        <h1 className="mx-auto mb-5 max-w-3xl text-3xl font-bold leading-tight text-gray-900 md:text-5xl">
          हिंदी में गणित और एक्सेल
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-gray-600">
          कक्षा 10 तक का गणित, DSA और डेटा साइंस में काम आने वाला गणित, और
          एक्सेल, सब कुछ आसान हिंदी में।
        </p>
      </section>

      {/* MATH */}
      <section id="ganit" className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="mb-2 text-center text-2xl font-bold text-gray-900">
          गणित
        </h2>
        <p className="mb-10 text-center text-sm text-gray-500">
          पाठ तैयार हो रहे हैं
        </p>
        <div className="grid gap-6 md:grid-cols-3">
          {mathSections.map((s) => (
            <TopicCard key={s.title} title={s.title} topics={s.topics} />
          ))}
        </div>
      </section>

      {/* EXCEL */}
      <section id="excel" className="bg-gray-50 px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-gray-900">
            एक्सेल
          </h2>
          <p className="mb-10 text-center text-sm text-gray-500">
            पाठ तैयार हो रहे हैं
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {excelSections.map((s) => (
              <TopicCard key={s.title} title={s.title} topics={s.topics} />
            ))}
          </div>
        </div>
      </section>

      {/* PRACTICE */}
      <section id="abhyas" className="mx-auto max-w-3xl px-6 py-16">
        <h2 className="mb-6 text-center text-2xl font-bold text-gray-900">
          अभ्यास
        </h2>
        <ul className="space-y-2 text-center text-gray-700">
          {practiceItems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      {/* BLOG */}
      <section id="blog" className="bg-gray-50 px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="mb-4 text-2xl font-bold text-gray-900">ब्लॉग</h2>
          <p className="text-gray-700">
            गणित और एक्सेल की छोटी-छोटी युक्तियाँ यहाँ आएँगी।
          </p>
        </div>
      </section>

      {/* COMING SOON */}
      <section id="jald" className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h2 className="mb-4 text-2xl font-bold text-gray-900">जल्द आ रहा है</h2>
        <p className="mb-6 text-gray-700">आगे हिंदी में ये भी सिखाएँगे:</p>
        <div className="flex flex-wrap justify-center gap-3">
          {comingSoon.map((c) => (
            <span
              key={c}
              className="rounded-full bg-blue-100 px-4 py-2 font-semibold text-blue-700"
            >
              {c}
            </span>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section
        id="contact"
        className="mx-auto max-w-3xl px-6 py-16 text-center"
      >
        <h2 className="mb-6 text-2xl font-bold">संपर्क करें</h2>
        <p className="mb-8 text-gray-700">
          <a href="tel:+919996865069" className="hover:text-blue-600">
            9996865069
          </a>
          &nbsp;|&nbsp;
          <a
            href="https://wa.me/919996865069"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-green-600"
          >
            WhatsApp
          </a>
          &nbsp;|&nbsp;
          <a
            href="mailto:prasad.kamta@gmail.com"
            className="hover:text-blue-600"
          >
            prasad.kamta@gmail.com
          </a>
        </p>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-400">
        <p className="mb-1">वाराणसी, उत्तर प्रदेश — भारत</p>
        <p>© 2026 निशांत सॉफ्टवेयर्स। सर्वाधिकार सुरक्षित।</p>
      </footer>
    </main>
  );
}
