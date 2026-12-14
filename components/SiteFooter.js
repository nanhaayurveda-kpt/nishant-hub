import ViewCounter from "./ViewCounter";

export default function SiteFooter() {
  return (
    <footer className="mt-16 bg-gray-900 text-gray-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-3">
        <div>
          <h3 className="mb-3 text-lg font-bold text-white">
            निशांत सॉफ्टवेयर्स
          </h3>
          <p className="text-sm leading-7">
            हिंदी में गणित, कंप्यूटर और एक्सेल सीखें।
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-lg font-bold text-white">संपर्क</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <a href="tel:+919996865069" className="hover:text-white">
                9996865069
              </a>
            </li>
            <li>
              <a
                href="https://wa.me/919996865069"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href="mailto:prasad.kamta@gmail.com"
                className="hover:text-white"
              >
                prasad.kamta@gmail.com
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-lg font-bold text-white">पता</h3>
          <address className="text-sm not-italic leading-7">
            तिवारी भवन, ग्रामः गहरपुर,
            <br />
            पोस्टः पुआरीकलां-221202,
            <br />
            वाराणसी, उत्तर प्रदेश, भारत
          </address>
        </div>
      </div>

      <div className="border-t border-gray-700 px-6 py-6 text-center text-sm">
        <ViewCounter />
        <p>© 2026 निशांत सॉफ्टवेयर्स। सर्वाधिकार सुरक्षित।</p>
      </div>
    </footer>
  );
}
